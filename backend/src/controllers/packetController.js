import packetEngineClient from '../services/packetEngineClient.js';

function bufferToBase64(data) {
  return Buffer.isBuffer(data) ? data.toString('base64') : data;
}

export async function generateRoutePacket(req, res) {
  const packet = await packetEngineClient.generateRoutePacket(req.body);
  res.json({ success: true, packet: bufferToBase64(packet), length: packet.length });
}
export async function generateSloganPacket(req, res) {
  const packet = await packetEngineClient.generateSloganPacket(req.body);
  res.json({ success: true, packet: bufferToBase64(packet), length: packet.length });
}
export async function generateCurPacket(req, res) {
  const packet = await packetEngineClient.generateCurPacket(req.body);
  res.json({ success: true, packet: bufferToBase64(packet), length: packet.length });
}
export async function validatePacket(req, res) {
  const result = await packetEngineClient.validatePackets(req.body);
  res.json(result);
}

