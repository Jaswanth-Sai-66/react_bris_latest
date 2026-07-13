/**
 * Hardware Controller
 * Handles LED display board communication requests
 */

import serialService from '../hardware/serialService.js';
import packetEngineClient from '../services/packetEngineClient.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { buildRouteLanguageArray } from '../utils/routePacketBuilder.js';
import prisma from '../config/database.js';

/**
 * @desc    Get hardware connection status
 * @route   GET /api/v1/hardware/status
 * @access  Private
 */
export const getStatus = asyncHandler(async (req, res) => {
  logger.debug('Getting hardware status');

  const status = serialService.getStatus();

  res.status(200).json({
    success: true,
    message: 'Hardware status retrieved successfully',
    data: status
  });
});

/**
 * @desc    Connect to hardware (serial port)
 * @route   POST /api/v1/hardware/connect
 * @access  Private/Admin or Operator
 */
export const connect = asyncHandler(async (req, res) => {
  const { port, baudRate, dataBits, stopBits, parity } = req.body;

  logger.info('Connecting to hardware', { 
    port, 
    baudRate,
    dataBits,
    stopBits,
    parity
  });

  const result = await serialService.connect({
    port,
    baudRate,
    dataBits,
    stopBits,
    parity,
  });

  res.status(200).json({
    success: true,
    message: 'Hardware connected successfully',
    data: result
  });
});

/**
 * @desc    Disconnect from hardware
 * @route   POST /api/v1/hardware/disconnect
 * @access  Private/Admin or Operator
 */
export const disconnect = asyncHandler(async (req, res) => {
  logger.info('Disconnecting from hardware');

  const result = await serialService.disconnect();

  res.status(200).json({
    success: true,
    message: 'Hardware disconnected successfully',
    data: result
  });
});

/**
 * @desc    Send route file to hardware
 * @route   POST /api/v1/hardware/send-route-file
 * @access  Private/Admin or Operator
 */
export const sendRouteFile = asyncHandler(async (req, res) => {
  const routeData = req.body;

  logger.info('Sending route file to hardware', { 
    routeName: routeData.RouteName 
  });

  const result = await serialService.sendRouteFile(routeData);

  res.status(200).json({
    success: true,
    message: 'Route file sent successfully',
    data: result
  });
});

/**
 * @desc    Sync data to hardware
 * @route   POST /api/v1/hardware/sync-data
 * @access  Private/Admin or Operator
 */
export const syncData = asyncHandler(async (req, res) => {
  const syncData = req.body;

  logger.info('Syncing data to hardware');

  const result = await serialService.syncData(syncData);

  res.status(200).json({
    success: true,
    message: 'Data synchronized successfully',
    data: result
  });
});

/**
 * @desc    Test hardware connection
 * @route   POST /api/v1/hardware/test
 * @access  Private/Admin or Operator
 */
export const testConnection = asyncHandler(async (req, res) => {
  logger.info('Testing hardware connection');

  const result = await serialService.testConnection();

  if (result.success) {
    res.status(200).json({
      success: true,
      message: 'Connection test successful',
      data: result
    });
  } else {
    res.status(200).json({
      success: false,
      message: 'Connection test failed',
      data: result
    });
  }
});

/**
 * @desc    Send custom data to hardware
 * @route   POST /api/v1/hardware/send-data
 * @access  Private/Admin or Operator
 */
export const sendData = asyncHandler(async (req, res) => {
  const { data } = req.body;

  logger.info('Sending data to hardware', { 
    dataLength: data?.length 
  });

  const result = await serialService.sendData(data);

  res.status(200).json({
    success: true,
    message: 'Data sent successfully',
    data: result
  });
});

export const sendRoutePacket = asyncHandler(async (req, res) => {
  const routeData = req.body;
  logger.info('Sending route packet to hardware', { routeNo: routeData.RouteNo, boardType: routeData.BoardType });

  if (!serialService.isConnected) {
    return res.status(200).json({ success: false, message: 'Hardware not connected', data: { connected: false } });
  }

  // Build regional language data if not already provided
  if (!routeData.Languages || !routeData.Languages.length) {
    const route = await prisma.routeDetail.findUnique({
      where: { RouteName: routeData.RouteName },
    });
    if (route) {
      const stationMap = await prisma.stopDetail.findMany({
        select: { StopName: true, Reg1StopName: true, Reg2StopName: true },
      });
      const stationMapLookup = stationMap.map(s => ({
        StationName: s.StopName,
        Reg1StationName: s.Reg1StopName || '',
        Reg2StationName: s.Reg2StopName || '',
      }));

      const groupId = routeData.GroupId || routeData.groupId;
      const boardType = routeData.BoardType ?? 0;
      let boardSettings = null;
      if (groupId) {
        const settingsMap = { 0: 'frontDisplayBoard', 1: 'sideDisplayBoard', 2: 'rearDisplayBoard' };
        const modelName = settingsMap[boardType] || 'frontDisplayBoard';
        boardSettings = await prisma[modelName].findFirst({ where: { GroupId: String(groupId) } });
      }

      routeData.Languages = buildRouteLanguageArray(route, stationMapLookup, boardSettings);
    }
  }

  const packet = await packetEngineClient.generateRoutePacket(routeData);
  const result = await serialService.sendData(packet);
  res.status(200).json({ success: true, message: 'Route packet sent', data: result });
});

export const sendSloganPacket = asyncHandler(async (req, res) => {
  const sloganData = req.body;
  logger.info('Sending slogan packet to hardware');
  if (!serialService.isConnected) {
    return res.status(200).json({ success: false, message: 'Hardware not connected', data: { connected: false } });
  }
  const packet = await packetEngineClient.generateSloganPacket(sloganData);
  const result = await serialService.sendData(packet);
  res.status(200).json({ success: true, message: 'Slogan packet sent', data: result });
});

export const sendCurrentPacket = asyncHandler(async (req, res) => {
  const curData = req.body;
  logger.info('Sending current stop packet to hardware');
  if (!serialService.isConnected) {
    return res.status(200).json({ success: false, message: 'Hardware not connected', data: { connected: false } });
  }
  const packet = await packetEngineClient.generateCurPacket(curData);
  const result = await serialService.sendData(packet);
  res.status(200).json({ success: true, message: 'Current packet sent', data: result });
});

/**
 * @desc    Read packets from hardware
 * @route   POST /api/v1/hardware/read-packets
 * @access  Private/Admin or Operator
 */
export const readPackets = asyncHandler(async (req, res) => {
  const { timeoutMs } = req.body || {};
  logger.info('Reading packets from hardware');
  if (!serialService.isConnected) {
    return res.status(200).json({ success: false, message: 'Hardware not connected', data: { connected: false } });
  }
  const packets = await serialService.readPackets(timeoutMs || 5000);
  res.status(200).json({ success: true, message: 'Packets read successfully', data: packets });
});

/**
 * @desc    Send packet with ACK
 * @route   POST /api/v1/hardware/send-with-ack
 * @access  Private/Admin or Operator
 */
export const sendWithAck = asyncHandler(async (req, res) => {
  const { packetHex, timeoutMs } = req.body;
  logger.info('Sending packet with ACK request');
  if (!serialService.isConnected) {
    return res.status(200).json({ success: false, message: 'Hardware not connected', data: { connected: false } });
  }
  const packet = Buffer.from(packetHex, 'hex');
  const result = await serialService.sendWithAck(packet, timeoutMs || 5000);
  res.status(200).json({ success: true, message: 'Packet sent with ACK', data: result });
});

export const sendGroupToDisplay = asyncHandler(async (req, res) => {
  const { groupId } = req.body;

  if (!groupId) {
    return res.status(400).json({
      success: false,
      message: 'Group ID is required',
    });
  }

  logger.info('Sending group routes to display boards', { groupId });

  if (!serialService.isConnected) {
    return res.status(200).json({
      success: false,
      message: 'Hardware not connected. Connect to serial port first.',
      data: { connected: false },
    });
  }

  try {
    // Fetch all routes in the group
    const group = await prisma.groupDetail.findUnique({
      where: { id: groupId },
      include: { routeDetails: true },
    });

    if (!group || !group.routeDetails.length) {
      return res.status(200).json({
        success: false,
        message: 'No routes found in this group',
        data: { sentCount: 0, failedCount: 0 },
      });
    }

    const sentCount = { success: 0, failed: 0 };
    const results = [];

    for (const route of group.routeDetails) {
      try {
        logger.info(`Sending route ${route.RouteName} to display boards`);
        const result = await serialService.sendRouteFile({
          RouteName: route.RouteName,
          GroupId: groupId,
        });

        if (result.success) {
          sentCount.success++;
        } else {
          sentCount.failed++;
        }
        results.push({ routeName: route.RouteName, ...result });
      } catch (err) {
        logger.error(`Failed to send route ${route.RouteName}`, err);
        sentCount.failed++;
        results.push({ routeName: route.RouteName, success: false, error: err.message });
      }
    }

    res.status(200).json({
      success: true,
      message: `Group routes sent to display boards`,
      data: {
        sentCount,
        results,
      },
    });
  } catch (error) {
    logger.error('Failed to send group to display', error);
    res.status(200).json({
      success: false,
      message: error.message,
      data: { sentCount: { success: 0, failed: 0 } },
    });
  }
});

export default {
  getStatus,
  connect,
  disconnect,
  sendRouteFile,
  syncData,
  testConnection,
  sendData,
  sendRoutePacket,
  sendSloganPacket,
  sendCurrentPacket,
  readPackets,
  sendWithAck,
  sendGroupToDisplay,
};