/**
 * Packet Parser Service
 * Parses incoming data from LED display board
 * Implements packet boundary detection, length extraction, and CRC verification
 */

import { logger } from '../utils/logger.js';

const HEADER1 = 0xAA;
const HEADER2 = 0xCC;

class PacketParser {
  constructor() {
    this.buffer = Buffer.alloc(0);
    this._packets = [];
  }

  /**
   * Feed incoming data into the parser
   * @param {Buffer} data - Raw data from serial port
   * @returns {Buffer[]} Array of complete packets found
   */
  feed(data) {
    if (!data || data.length === 0) return [];

    this.buffer = Buffer.concat([this.buffer, data]);
    const packets = [];

    while (this.hasCompletePacket()) {
      const pkt = this.extractPacket();
      if (pkt) {
        packets.push(pkt);
      } else {
        break;
      }
    }

    if (packets.length > 0) {
      this._packets = this._packets.concat(packets);
    }

    return packets;
  }

  /**
   * Check if a complete packet exists in the buffer
   * @returns {boolean}
   */
  hasCompletePacket() {
    // Minimum packet: 2 headers + 2 length + 2 src/des + 1 FC + 2 CRC = 9 bytes
    if (this.buffer.length < 9) return false;

    // Find header
    const headerIndex = this.findHeader();
    if (headerIndex === -1) {
      // No header found, discard all data
      this.buffer = Buffer.alloc(0);
      return false;
    }

    // Remove data before header
    if (headerIndex > 0) {
      this.buffer = this.buffer.slice(headerIndex);
    }

    // Extract length from bytes 2-3 (big-endian)
    const pktLength = (this.buffer[2] << 8) | this.buffer[3];
    return this.buffer.length >= pktLength;
  }

  /**
   * Extract a complete packet from the buffer
   * @returns {Buffer|null} Complete packet or null if invalid
   */
  extractPacket() {
    try {
      const pktLength = (this.buffer[2] << 8) | this.buffer[3];

      // Validate length
      if (pktLength < 9 || pktLength > 40000) {
        logger.warn('Invalid packet length', { pktLength });
        this.buffer = this.buffer.slice(1); // Discard first byte and retry
        return null;
      }

      const packet = this.buffer.slice(0, pktLength);
      this.buffer = this.buffer.slice(pktLength);

      // Verify CRC
      const checksum = this.computeChecksum(packet);
      const expectedCrcH = packet[pktLength - 2];
      const expectedCrcL = packet[pktLength - 1];
      const crcValid = (checksum >>> 8) & 0xFF === expectedCrcH && checksum & 0xFF === expectedCrcL;

      if (!crcValid) {
        logger.warn('CRC mismatch', {
          expected: `0x${expectedCrcH.toString(16).toUpperCase()}0x${expectedCrcL.toString(16).toUpperCase()}`,
          actual: `0x${((checksum >>> 8) & 0xFF).toString(16).toUpperCase()}0x${(checksum & 0xFF).toString(16).toUpperCase()}`
        });
        // Still return packet but mark as invalid CRC
        packet.crcValid = false;
      } else {
        packet.crcValid = true;
      }

      // Parse packet metadata
      const metadata = {
        header1: packet[0],
        header2: packet[1],
        length: pktLength,
        sourceAddr: packet[4],
        destAddr: packet[5],
        functionCode: packet[6],
        crcValid: packet.crcValid,
        hexDump: packet.toString('hex')
      };

      packet.metadata = metadata;
      logger.info('Parsed packet', metadata);
      return packet;
    } catch (error) {
      logger.error('Error extracting packet', error);
      this.buffer = this.buffer.slice(1);
      return null;
    }
  }

  /**
   * Find packet header (0xAA 0xCC) in buffer
   * @returns {number} Index of header or -1
   */
  findHeader() {
    for (let i = 0; i < this.buffer.length - 1; i++) {
      if (this.buffer[i] === HEADER1 && this.buffer[i + 1] === HEADER2) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Compute CRC-ITT checksum (same as .NET ComputeChecksum)
   * @param {Buffer} packet - Packet data
   * @returns {number} 16-bit CRC value
   */
  computeChecksum(packet) {
    let crcSum = 0xFFFF;
    for (let i = 2; i < packet.length - 2; i++) {
      let byteValue = packet[i] << 8;
      for (let j = 0; j < 8; j++) {
        if (((crcSum ^ byteValue) & 0x8000) !== 0) {
          crcSum = (crcSum << 1) ^ 0x1021;
        } else {
          crcSum <<= 1;
        }
        byteValue <<= 1;
      }
    }
    return crcSum & 0xFFFF;
  }

  /**
   * Clear buffer
   */
  clear() {
    this.buffer = Buffer.alloc(0);
  }

  /**
   * Get buffer size
   * @returns {number}
   */
  getBufferSize() {
    return this.buffer.length;
  }

  /**
   * Get and clear stored packets
   * @returns {Buffer[]} Array of parsed packets
   */
  getPackets() {
    const packets = [...this._packets];
    this._packets = [];
    return packets;
  }
}

export default new PacketParser();