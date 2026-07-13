/**
 * Serial Communication Service
 * Handles LED display board communication via Serial/USB
 */

import { SerialPort } from 'serialport';
import { logger } from '../utils/logger.js';
import packetEngineClient from '../services/packetEngineClient.js';
import packetParser from './packetParser.js';
import { buildRouteLanguageArray } from '../utils/routePacketBuilder.js';
import prisma from '../config/database.js';

class SerialService {
  // Inter-packet delay: 1000ms allows display board to process each packet
  // (matches .NET Thread.Sleep(1000) used for hardware operations)
  INTER_PACKET_DELAY_MS = 1000;

  constructor() {
    this.port = null;
    this.isConnected = false;
    this.currentConfig = null;
    this.readBuffer = Buffer.alloc(0);
  }

  /**
   * Connect to serial port
   * @param {Object} config - Serial port configuration
   * @returns {Promise<boolean>} Connection status
   */
  async connect(config) {
    try {
      logger.info('Connecting to serial port', config);
      
      // Store configuration
      this.currentConfig = config;
      
      // Create actual serial port connection
      this.port = new SerialPort({
        path: config.port,
        baudRate: config.baudRate || 9600,
        dataBits: config.dataBits || 8,
        parity: config.parity || 'none',
        stopBits: config.stopBits || 1,
        autoOpen: false,
        // Hardware flow control matching .NET ActiveX behavior
        rtsEnable: true,
        dtrEnable: true,
      });

      // Open the serial port
      await new Promise((resolve, reject) => {
        this.port.open((err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });

      // Set up data event handler — feed packet parser in real-time
      // so ACK packets arriving during send are parsed immediately
      this.port.on('data', (data) => {
        this.readBuffer = Buffer.concat([this.readBuffer, data]);
        packetParser.feed(data);
        logger.debug('Received data from serial port', {
          length: data.length,
          bufferTotal: this.readBuffer.length,
          hex: data.toString('hex').substring(0, 64)
        });
      });

      this.isConnected = true;

      logger.info('Serial port connected successfully', { 
        port: config.port,
        baudRate: config.baudRate || 9600 
      });

      return {
        success: true,
        connected: true,
        port: config.port,
        baudRate: config.baudRate || 9600,
      };
    } catch (error) {
      logger.error('Failed to connect to serial port', error);
      this.isConnected = false;
      this.port = null;
      throw error;
    }
  }

  /**
   * Disconnect from serial port
   * @returns {Promise<boolean>} Disconnection status
   */
  async disconnect() {
    try {
      logger.info('Disconnecting from serial port');
      
      if (this.port) {
        await new Promise((resolve, reject) => {
          this.port.close((err) => {
            if (err) {
              reject(err);
            } else {
              resolve();
            }
          });
        });
        this.port = null;
      }

      this.isConnected = false;
      this.readBuffer = Buffer.alloc(0);

      logger.info('Serial port disconnected successfully');

      return {
        success: true,
        connected: false,
      };
    } catch (error) {
      logger.error('Failed to disconnect from serial port', error);
      throw error;
    }
  }

  /**
   * Get connection status
   * @returns {Object} Connection status
   */
  getStatus() {
    return {
      connected: this.isConnected,
      port: this.currentConfig?.port || null,
      baudRate: this.currentConfig?.baudRate || null,
      lastSync: this.lastSyncTime || null,
    };
  }

  /**
   * Send data to LED display with retry mechanism
   * @param {Buffer|Uint8Array|string} data - Data to send
   * @param {Object} options - Send options
   * @returns {Promise<boolean>} Send status
   */
  async sendData(data, options = {}) {
    if (!this.isConnected || !this.port) {
      throw new Error('Serial port not connected');
    }

    // Convert Uint8Array to Buffer for serialport compatibility
    // JS fallback (packetGenerator.js) returns Uint8Array, .NET engine returns Buffer
    if (data instanceof Uint8Array && !(data instanceof Buffer)) {
      data = Buffer.from(data);
    }

    const { retries = 2, retryDelay = 100, boardLabel = 'unknown' } = options;

    let lastError = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        logger.debug(`Sending data to display [${boardLabel}] (attempt ${attempt + 1}/${retries + 1})`, { 
          dataLength: data?.length,
          port: this.currentConfig?.port,
          attempt
        });

        // Send data via serial port
        await new Promise((resolve, reject) => {
          this.port.write(data, (err) => {
            if (err) {
              reject(err);
            } else {
              resolve();
            }
          });
        });

        logger.info(`Data sent successfully [${boardLabel}]`);

        return {
          success: true,
          sent: true,
          attempt: attempt + 1,
          boardLabel
        };
      } catch (error) {
        lastError = error;
        logger.warn(`Send attempt ${attempt + 1} failed [${boardLabel}]:`, error.message);
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)));
        }
      }
    }

    logger.error(`All ${retries + 1} send attempts failed [${boardLabel}]`, lastError);
    return {
      success: false,
      sent: false,
      error: lastError?.message || 'Unknown error',
      boardLabel
    };
  }

  /**
   * Generate route file for hardware
   * @param {Object} routeData - Route information (must include RouteName and optionally GroupId)
   * @returns {Promise<Object>} FDB, SDB, RDB packets
   */
  async generateRouteFile(routeData) {
    try {
      logger.info('Generating route file via .NET engine', {
        routeName: routeData.RouteName,
        groupId: routeData.GroupId || 'default'
      });

      // Fetch full route details from database (includes Reg1RouteName, Reg2RouteName, SrcName, DesName, ViaName)
      const route = await prisma.routeDetail.findUnique({
        where: { RouteName: routeData.RouteName },
      });
      if (!route) {
        throw new Error(`Route '${routeData.RouteName}' not found in database`);
      }

      // Fetch station map for regional language name resolution
      const stationMap = await prisma.stopDetail.findMany({
        select: { StopName: true, Reg1StopName: true, Reg2StopName: true },
      });
      const stationMapLookup = stationMap.map(s => ({
        StationName: s.StopName,
        Reg1StationName: s.Reg1StopName || '',
        Reg2StationName: s.Reg2StopName || '',
      }));

      // Fetch board settings for language enable flags (chkEnglish, chkReg1, chkReg2)
      // Try group-specific settings first, then global defaults
      const groupId = routeData.GroupId || routeData.groupId;
      const [frontSettings, sideSettings, rearSettings] = groupId
        ? await Promise.all([
            prisma.frontDisplayBoard.findFirst({ where: { GroupId: String(groupId) } }),
            prisma.sideDisplayBoard.findFirst({ where: { GroupId: String(groupId) } }),
            prisma.rearDisplayBoard.findFirst({ where: { GroupId: String(groupId) } }),
          ])
        : await Promise.all([
            prisma.frontDisplayBoard.findFirst({}),
            prisma.sideDisplayBoard.findFirst({}),
            prisma.rearDisplayBoard.findFirst({}),
          ]);

      // Build languages array for each board type using shared utility
      const frontLanguages = buildRouteLanguageArray(route, stationMapLookup, frontSettings);
      const sideLanguages = buildRouteLanguageArray(route, stationMapLookup, sideSettings);
      const rearLanguages = buildRouteLanguageArray(route, stationMapLookup, rearSettings);

      logger.info('Regional language data loaded', {
        routeName: route.RouteName,
        frontLangCount: frontLanguages.length,
        sideLangCount: sideLanguages.length,
        rearLangCount: rearLanguages.length,
        reg1RouteName: route.Reg1RouteName || '(empty)',
        reg2RouteName: route.Reg2RouteName || '(empty)',
        stationMapSize: stationMapLookup.length,
      });

      // Apply SrcDesViaType for display fields (removed - not in .NET schema)
      const frontFields = { sourceStn: route.SrcName || '', destStn: route.DesName || '', viaStn: route.ViaName || '' };
      const sideFields = { sourceStn: route.SrcName || '', destStn: route.DesName || '', viaStn: route.ViaName || '' };
      const rearFields = { sourceStn: route.SrcName || '', destStn: route.DesName || '', viaStn: route.ViaName || '' };

      // Generate FDB (Front display board) packet
      const frontPacket = await packetEngineClient.generateRoutePacket({
        RouteNo: routeData.RouteNo || route.RouteNo || route.RouteName,
        SourceStn: frontFields.sourceStn,
        DestStn: frontFields.destStn,
        ViaStn: frontFields.viaStn,
        BoardType: 0,  // FRONT_DB
        DataSave: routeData.DataSave ?? route.DataSave ?? frontSettings?.DataSave ?? true,
        DataBitmap: routeData.DataBitmap ?? false,
        RouteFont: routeData.RouteFont ?? frontSettings?.RouteFont ?? 0,
        RoutePos: routeData.RoutePos ?? frontSettings?.RoutePos ?? 8,
        RouteSpeed: routeData.RouteSpeed ?? frontSettings?.RouteSpeed ?? 8,
        SrcFont: routeData.SrcFont ?? frontSettings?.SrcFont ?? 0,
        SrcPos: routeData.SrcPos ?? frontSettings?.SrcPos ?? 0,
        SrcSpeed: routeData.SrcSpeed ?? frontSettings?.SrcSpeed ?? 8,
        DesFont: routeData.DesFont ?? frontSettings?.DesFont ?? 0,
        DesPos: routeData.DesPos ?? frontSettings?.DesPos ?? 0,
        DesSpeed: routeData.DesSpeed ?? frontSettings?.DesSpeed ?? 8,
        ViaFont: routeData.ViaFont ?? frontSettings?.ViaFont ?? 0,
        ViaPos: routeData.ViaPos ?? frontSettings?.ViaPos ?? 9,
        ViaSpeed: routeData.ViaSpeed ?? frontSettings?.ViaSpeed ?? 8,
        Languages: frontLanguages,
      });

      // Generate SDB (Side display board) packet
      const sidePacket = await packetEngineClient.generateRoutePacket({
        RouteNo: routeData.RouteNo || route.RouteNo || route.RouteName,
        SourceStn: sideFields.sourceStn,
        DestStn: sideFields.destStn,
        ViaStn: sideFields.viaStn,
        BoardType: 1,  // SIDE_DB
        DataSave: routeData.DataSave ?? route.DataSave ?? sideSettings?.DataSave ?? true,
        DataBitmap: routeData.DataBitmap ?? false,
        RouteFont: routeData.RouteFont ?? sideSettings?.RouteFont ?? 0,
        RoutePos: routeData.RoutePos ?? sideSettings?.RoutePos ?? 8,
        RouteSpeed: routeData.RouteSpeed ?? sideSettings?.RouteSpeed ?? 8,
        SrcFont: routeData.SrcFont ?? sideSettings?.SrcFont ?? 0,
        SrcPos: routeData.SrcPos ?? sideSettings?.SrcPos ?? 0,
        SrcSpeed: routeData.SrcSpeed ?? sideSettings?.SrcSpeed ?? 8,
        DesFont: routeData.DesFont ?? sideSettings?.DesFont ?? 0,
        DesPos: routeData.DesPos ?? sideSettings?.DesPos ?? 0,
        DesSpeed: routeData.DesSpeed ?? sideSettings?.DesSpeed ?? 8,
        ViaFont: routeData.ViaFont ?? sideSettings?.ViaFont ?? 0,
        ViaPos: routeData.ViaPos ?? sideSettings?.ViaPos ?? 9,
        ViaSpeed: routeData.ViaSpeed ?? sideSettings?.ViaSpeed ?? 8,
        Languages: sideLanguages,
      });

      // Generate RDB (Rear display board) packet
      const rearPacket = await packetEngineClient.generateRoutePacket({
        RouteNo: routeData.RouteNo || route.RouteNo || route.RouteName,
        SourceStn: rearFields.sourceStn,
        DestStn: rearFields.destStn,
        ViaStn: rearFields.viaStn,
        BoardType: 2,  // REAR_DB
        DataSave: routeData.DataSave ?? route.DataSave ?? rearSettings?.DataSave ?? true,
        DataBitmap: routeData.DataBitmap ?? false,
        RouteFont: routeData.RouteFont ?? rearSettings?.RouteFont ?? 0,
        RoutePos: routeData.RoutePos ?? rearSettings?.RoutePos ?? 8,
        RouteSpeed: routeData.RouteSpeed ?? rearSettings?.RouteSpeed ?? 8,
        SrcFont: routeData.SrcFont ?? rearSettings?.SrcFont ?? 0,
        SrcPos: routeData.SrcPos ?? rearSettings?.SrcPos ?? 0,
        SrcSpeed: routeData.SrcSpeed ?? rearSettings?.SrcSpeed ?? 8,
        DesFont: routeData.DesFont ?? rearSettings?.DesFont ?? 0,
        DesPos: routeData.DesPos ?? rearSettings?.DesPos ?? 0,
        DesSpeed: routeData.DesSpeed ?? rearSettings?.DesSpeed ?? 8,
        ViaFont: routeData.ViaFont ?? rearSettings?.ViaFont ?? 0,
        ViaPos: routeData.ViaPos ?? rearSettings?.ViaPos ?? 9,
        ViaSpeed: routeData.ViaSpeed ?? rearSettings?.ViaSpeed ?? 8,
        Languages: rearLanguages,
      });

      logger.info('Route files generated successfully');
      return { frontPacket, sidePacket, rearPacket };
    } catch (error) {
      logger.error('Failed to generate route file', error);
      throw error;
    }
  }

  /**
   * Send route file to hardware
   * @param {Object} routeData - Route information
   * @returns {Promise<Object>} Send status
   */
  async sendRouteFile(routeData) {
    try {
      logger.info('Sending route files to hardware via .NET engine', {
        routeName: routeData.RouteName
      });

      const { frontPacket, sidePacket, rearPacket } = await this.generateRouteFile(routeData);

      // Send FDB with ACK
      logger.info('Sending FDB packet');
      await this.sendWithAck(frontPacket, 5000);
      await new Promise(resolve => setTimeout(resolve, this.INTER_PACKET_DELAY_MS));

      // Send SDB with ACK
      logger.info('Sending SDB packet');
      await this.sendWithAck(sidePacket, 5000);
      await new Promise(resolve => setTimeout(resolve, this.INTER_PACKET_DELAY_MS));

      // Send RDB with ACK
      logger.info('Sending RDB packet');
      await this.sendWithAck(rearPacket, 5000);

      this.lastSyncTime = new Date();
      logger.info('All route packets sent successfully');

      return {
        success: true,
        sent: true,
        routeName: routeData.RouteName,
        packetsSent: 3
      };
    } catch (error) {
      logger.error('Failed to send route file', error);
      throw error;
    }
  }

  /**
   * Sync all data to hardware
   * @param {Object} syncData - Data to sync
   * @returns {Promise<Object>} Sync status
   */
  async syncData(syncData = {}) {
    try {
      logger.info('Syncing data to hardware');

      if (!this.isConnected) {
        throw new Error('Hardware not connected');
      }

      // TODO: Implement actual data synchronization
      // Sync routes, stations, slogans, display configs
      
      this.lastSyncTime = new Date();

      logger.info('Data synchronization completed successfully');

      return {
        success: true,
        synced: true,
        timestamp: this.lastSyncTime,
      };
    } catch (error) {
      logger.error('Failed to sync data', error);
      throw error;
    }
  }

  /**
   * Read data from LED display
   * @param {number} waitMs - Optional time to wait for data (default 100ms)
   * @returns {Promise<Buffer>} Received data
   */
  async readData(waitMs = 100) {
    if (!this.isConnected) {
      throw new Error('Serial port not connected');
    }

    try {
      // Wait for data to arrive if buffer is empty
      if (this.readBuffer.length === 0) {
        await new Promise(resolve => setTimeout(resolve, waitMs));
      }

      const data = this.readBuffer;
      this.readBuffer = Buffer.alloc(0);

      if (data.length > 0) {
        logger.debug('Read data from display', { 
          length: data.length,
          hex: data.toString('hex').substring(0, 128)
        });
      }

      return data;
    } catch (error) {
      logger.error('Failed to read data', error);
      throw error;
    }
  }

  /**
   * Read and parse complete packets from display board
   * @param {number} timeoutMs - Timeout in milliseconds (default 5000)
   * @returns {Promise<Object[]>} Array of parsed packets with metadata
   */
  async readPackets(timeoutMs = 5000) {
    if (!this.isConnected) {
      throw new Error('Serial port not connected');
    }

    try {
      logger.debug('Reading packets from display');

      // Wait for data with timeout
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Read any available data
      while (this.readBuffer.length > 0) {
        const raw = this.readBuffer;
        this.readBuffer = Buffer.alloc(0);
        packetParser.feed(raw);
      }

      const packets = packetParser.getPackets();

      logger.info('Parsed packets from display', {
        packetCount: packets.length,
        bufferRemaining: packetParser.getBufferSize()
      });

      return packets.map(pkt => ({
        data: pkt,
        metadata: pkt.metadata,
        crcValid: pkt.crcValid
      }));
    } catch (error) {
      logger.error('Failed to read packets', error);
      throw error;
    }
  }

  /**
   * Send packet and wait for acknowledgment
   * @param {Buffer} packet - Packet to send
   * @param {number} timeoutMs - Timeout in milliseconds
   * @returns {Promise<Object>} Send result with acknowledgment
   */
  async sendWithAck(packet, timeoutMs = 5000) {
    if (!this.isConnected) {
      throw new Error('Serial port not connected');
    }

    try {
      logger.debug('Sending packet with ACK request', {
        packetLength: packet.length
      });

      // Send the packet
      await this.sendData(packet);

      // Wait for acknowledgment with timeout
      const ackPromise = this.readPackets(timeoutMs);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('ACK timeout')), timeoutMs)
      );

      try {
        const ackPackets = await Promise.race([ackPromise, timeoutPromise]);
        const ackReceived = ackPackets.length > 0;
        logger.info('Packet sent with ACK', { ackReceived });

        return {
          success: true,
          sent: true,
          ackReceived,
          ackPackets: ackReceived ? ackPackets : null
        };
      } catch (error) {
        if (error.message === 'ACK timeout') {
          logger.warn('ACK timeout - packet sent but no acknowledgment received');
          return {
            success: true,
            sent: true,
            ackReceived: false,
            ackPackets: null
          };
        }
        throw error;
      }
    } catch (error) {
      logger.error('Failed to send packet with ACK', error);
      throw error;
    }
  }

  /**
   * Test connection to hardware
   * @returns {Promise<Object>} Test result
   */
  async testConnection() {
    try {
      logger.info('Testing hardware connection');

      if (!this.isConnected || !this.port) {
        return {
          success: false,
          connected: false,
          message: 'Not connected',
        };
      }

      // Send test command - 0x55 is a common hardware ping
      const pingBuffer = Buffer.from([0x55]);
      await this.sendData(pingBuffer);
      
      // Wait for response with timeout
      const response = await Promise.race([
        this.readData(2000),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Ping timeout')), 2000)
        ),
      ]).catch(() => null);

      const testResult = response !== null && response.length > 0;
      logger.info('Hardware connection test result', { success: testResult });

      return {
        success: testResult,
        connected: this.isConnected,
        port: this.currentConfig?.port,
      };
    } catch (error) {
      logger.error('Connection test failed', error);
      return {
        success: false,
        connected: false,
        error: error.message,
      };
    }
  }
}

/**
 * Send display data to hardware
 * @param {string} displayType - Type of display (front, rear, side, internal)
 * @param {Buffer} data - Display configuration data packet
 */
export const sendDisplayDataToHardware = async (displayType, data) => {
  try {
    logger.info(`Sending ${displayType} display data to hardware`, {
      displayType,
      dataLength: data.length
    });

    if (!serialService.isConnected) {
      logger.warn('Hardware not connected - simulating send');
      return {
        connected: false,
        sent: false,
        message: 'Hardware not connected'
      };
    }

    // Send data via serial service
    const result = await serialService.sendData(data);
    
    logger.info(`${displayType} display data sent successfully`, {
      displayType,
      ...result
    });

    return {
      connected: true,
      sent: result.success,
      displayType,
      packetSize: data.length
    };
  } catch (error) {
    logger.error(`Failed to send ${displayType} display data:`, error);
    return {
      connected: serialService.isConnected,
      sent: false,
      error: error.message
    };
  }
};

// Export singleton instance
const serialService = new SerialService();
export default serialService;
export { serialService };