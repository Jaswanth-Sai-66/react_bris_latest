/**
 * Packet Binary Comparison & Debug Tool
 * Compares .NET-generated .fdb files with React-generated packets byte-by-byte.
 * 
 * Usage:
 *   node scripts/packetCompare.js --route-name 281 --board-type front
 *   node scripts/packetCompare.js --net-file C:/path/to/281.fdb --react-file C:/path/to/react_281.fdb
 *   node scripts/packetCompare.js --generate --route-name 281
 */

import { generateRoutePacket, PACKET_CONSTANTS } from '../src/utils/packetGenerator.js';
import { buildRouteLanguageArray } from '../src/utils/routePacketBuilder.js';
import { applySrcDesViaType } from '../src/utils/srcDesVia.js';
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

// ============================================
// CLI ARGUMENT PARSING
// ============================================

const args = process.argv.slice(2);
const getArg = (key) => {
  const idx = args.indexOf(key);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
};

const hasArg = (key) => args.includes(key);

// ============================================
// HEX DUMP & DIFF FUNCTIONS
// ============================================

function hexDump(buffer, label, maxLines = 50) {
  const lines = [];
  const totalLines = Math.ceil(buffer.length / 16);
  const showAll = totalLines <= maxLines || hasArg('--full');
  
  lines.push(`\n=== ${label} (${buffer.length} bytes, ${totalLines} hex lines) ===`);
  
  const endLine = showAll ? totalLines : maxLines;
  for (let line = 0; line < endLine; line++) {
    const offset = line * 16;
    const chunk = buffer.slice(offset, offset + 16);
    const hex = Array.from(chunk).map(b => b.toString(16).padStart(2, '0')).join(' ');
    const ascii = Array.from(chunk).map(b => (b >= 32 && b < 127) ? String.fromCharCode(b) : '.').join('');
    lines.push(`${offset.toString(16).padStart(4, '0')}: ${hex.padEnd(48)}  ${ascii}`);
  }
  
  if (!showAll) {
    lines.push(`  ... (${totalLines - maxLines} more lines) ...`);
  }
  
  return lines.join('\n');
}

function byteDiff(netBuffer, jsBuffer, label) {
  const results = [];
  results.push(`\n>>> ${label}`);
  results.push(`  .NET size: ${netBuffer.length} bytes (0x${netBuffer.length.toString(16).padStart(4, '0')})`);
  results.push(`  JS  size:  ${jsBuffer.length} bytes (0x${jsBuffer.length.toString(16).padStart(4, '0')})`);
  
  if (netBuffer.length !== jsBuffer.length) {
    const diff = Math.abs(netBuffer.length - jsBuffer.length);
    const pct = ((diff / netBuffer.length) * 100).toFixed(1);
    results.push(`  ❌ SIZE MISMATCH: ${jsBuffer.length > netBuffer.length ? '+' : '-'}${diff} bytes (${pct}%)`);
  }
  
  const minLen = Math.min(netBuffer.length, jsBuffer.length);
  let mismatches = 0;
  let firstMismatch = -1;
  let lastMismatch = -1;
  const mismatchOffsets = [];
  
  for (let i = 0; i < minLen; i++) {
    if (netBuffer[i] !== jsBuffer[i]) {
      mismatches++;
      if (firstMismatch === -1) firstMismatch = i;
      lastMismatch = i;
      mismatchOffsets.push(i);
      if (mismatchOffsets.length > 50) break;
    }
  }
  
  if (mismatches === 0 && netBuffer.length === jsBuffer.length) {
    results.push(`  ✅ BYTE-IDENTICAL (${minLen} bytes)`);
    return { match: true, mismatches: 0, firstMismatch: -1, results };
  } else {
    results.push(`  ❌ ${mismatches} bytes differ (offsets ${firstMismatch} to ${lastMismatch})`);
    
    const start = Math.max(0, firstMismatch - 4);
    const end = Math.min(minLen, firstMismatch + 20);
    results.push(`\n  Byte diff around offset ${firstMismatch}:`);
    for (let i = start; i < end; i++) {
      const match = netBuffer[i] === jsBuffer[i] ? ' ' : '!';
      const asciiNet = (netBuffer[i] >= 32 && netBuffer[i] < 127) ? String.fromCharCode(netBuffer[i]) : '.';
      const asciiJs = (jsBuffer[i] >= 32 && jsBuffer[i] < 127) ? String.fromCharCode(jsBuffer[i]) : '.';
      results.push(`    ${i}: NET=0x${netBuffer[i].toString(16).padStart(2, '0')} '${asciiNet}' | JS=0x${jsBuffer[i].toString(16).padStart(2, '0')} '${asciiJs}' ${match}`);
    }
    
    results.push('\n  Header analysis:');
    results.push(`    NET: AA CC 0x${(netBuffer[2] << 8 | netBuffer[3]).toString(16)} | src=0x${netBuffer[4]} des=0x${netBuffer[5]} fc=0x${netBuffer[6].toString(16)}`);
    results.push(`    JS:  AA CC 0x${(jsBuffer[2] << 8 | jsBuffer[3]).toString(16)} | src=0x${jsBuffer[4]} des=0x${jsBuffer[5]} fc=0x${jsBuffer[6].toString(16)}`);
    results.push(`    NET data_save=${netBuffer[7]} data_bitmap=${netBuffer[8]} lang_count=${netBuffer[9]}`);
    results.push(`    JS  data_save=${jsBuffer[7]} data_bitmap=${jsBuffer[8]} lang_count=${jsBuffer[9]}`);
    
    return { match: false, mismatches, firstMismatch, results };
  }
}

// ============================================
// PACKET GENERATION (from database)
// ============================================

async function generatePacketFromDatabase(routeName, boardType, groupId) {
  const prisma = new PrismaClient();
  
  try {
    const route = await prisma.routeDetail.findUnique({
      where: { RouteName: routeName },
    });
    if (!route) throw new Error(`Route '${routeName}' not found`);
    
    const stationMap = await prisma.stationDetail.findMany({
      where: { IsActive: true },
    });
    const stationMapLookup = stationMap.map(s => ({
      StationName: s.StationName,
      Reg1StationName: s.Reg1StationName || '',
      Reg2StationName: s.Reg2StationName || '',
    }));
    
    const settingsMap = {
      front: 'frontDisplayBoard',
      side: 'sideDisplayBoard',
      rear: 'rearDisplayBoard',
    };
    const modelName = settingsMap[boardType] || 'frontDisplayBoard';
    const boardSettings = groupId
      ? await prisma[modelName].findFirst({ where: { GroupId: String(groupId) } })
      : await prisma[modelName].findFirst({});
    
    const srcDesViaType = route.SrcDesViaType || 'src';
    const fields = applySrcDesViaType(route.SrcName || '', route.DesName || '', route.ViaName || '', srcDesViaType);
    
    const languages = buildRouteLanguageArray(route, stationMapLookup, boardSettings);
    
    console.log('\n=== LANGUAGE DATA (from database) ===');
    languages.forEach((lang, idx) => {
      console.log(`  Lang ${idx} (${lang.code}):`);
      console.log(`    routeNo: "${lang.routeNo}"`);
      console.log(`    sourceStn: "${lang.sourceStn}"`);
      console.log(`    destStn: "${lang.destStn}"`);
      console.log(`    viaStn: "${lang.viaStn}"`);
    });
    
    const boardTypeMap = { front: 0, side: 1, rear: 2 };
    const bt = boardTypeMap[boardType] ?? 0;
    
    const dataBitmap = false;
    const dataSave = route.DataSave || boardSettings?.DataSave || true;
    
    const packet = generateRoutePacket({
      routeNo: route.RouteNo || route.RouteName,
      sourceStn: fields.sourceStn,
      destStn: fields.destStn,
      viaStn: fields.viaStn,
      boardType: bt,
      dataSave,
      dataBitmap,
      routeFont: boardSettings?.RouteFont || PACKET_CONSTANTS.FONT_16_BOLD,
      routePos: boardSettings?.RoutePos || PACKET_CONSTANTS.ROUTE_LFT_FULL,
      routeSpeed: boardSettings?.RouteSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      srcFont: boardSettings?.SrcFont || PACKET_CONSTANTS.FONT_16_BOLD,
      srcPos: boardSettings?.SrcPos || PACKET_CONSTANTS.SCR_FULL,
      srcSpeed: boardSettings?.SrcSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      desFont: boardSettings?.DesFont || PACKET_CONSTANTS.FONT_8_REGULAR,
      desPos: boardSettings?.DesPos || PACKET_CONSTANTS.SCR_FULL,
      desSpeed: boardSettings?.DesSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      viaFont: boardSettings?.ViaFont || PACKET_CONSTANTS.FONT_16_BOLD,
      viaPos: boardSettings?.ViaPos || PACKET_CONSTANTS.VIA_FULL,
      viaSpeed: boardSettings?.ViaSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      languages,
    });
    
    console.log(`\nPacket generated: ${packet.length} bytes (0x${packet.length.toString(16)})`);
    console.log(`  data_save=${dataSave}, data_bitmap=${dataBitmap}, lang_count=${languages.length}`);
    
    return packet;
  } finally {
    await prisma.$disconnect();
  }
}

// ============================================
// MAIN COMPARISON FLOW
// ============================================

async function main() {
  console.log('='.repeat(80));
  console.log('BRIS Packet Comparison Tool');
  console.log('='.repeat(80));
  
  // Mode: Compare two files
  if (hasArg('--net-file') && hasArg('--react-file')) {
    const netPath = getArg('--net-file');
    const jsPath = getArg('--react-file');
    
    if (!fs.existsSync(netPath)) {
      console.error(`❌ .NET file not found: ${netPath}`);
      process.exit(1);
    }
    if (!fs.existsSync(jsPath)) {
      console.error(`❌ React file not found: ${jsPath}`);
      process.exit(1);
    }
    
    const netBuf = fs.readFileSync(netPath);
    const jsBuf = fs.readFileSync(jsPath);
    
    const result = byteDiff(netBuf, jsBuf, 'File Comparison');
    console.log(result.results.join('\n'));
    
    if (hasArg('--hex')) {
      console.log(hexDump(netBuf, '.NET File'));
      console.log(hexDump(jsBuf, 'React File'));
    }
    
    return;
  }
  
  // Mode: Compare with database-generated packet
  const routeName = getArg('--route-name');
  const boardType = getArg('--board-type') || 'front';
  const netFile = getArg('--net-file');
  const groupId = getArg('--group-id');
  
  if (routeName) {
    const jsPacket = await generatePacketFromDatabase(routeName, boardType, groupId);
    
    const extMap = { front: 'fdb', side: 'sdb', rear: 'rdb' };
    const ext = extMap[boardType] || 'fdb';
    const outPath = path.join('debug_packets', `${routeName}_react.${ext}`);
    
    if (!fs.existsSync('debug_packets')) {
      fs.mkdirSync('debug_packets', { recursive: true });
    }
    fs.writeFileSync(outPath, jsPacket);
    console.log(`\nSaved React packet to: ${outPath}`);
    
    if (netFile && fs.existsSync(netFile)) {
      const netBuf = fs.readFileSync(netFile);
      const result = byteDiff(netBuf, jsPacket, 'Database Comparison');
      console.log(result.results.join('\n'));
      
      if (hasArg('--hex')) {
        console.log(hexDump(netBuf, '.NET File'));
        console.log(hexDump(jsPacket, 'React Packet'));
      }
    }
    
    return;
  }
  
  // Mode: Generate packet only
  if (hasArg('--generate')) {
    if (!routeName) {
      console.error('❌ --route-name is required for --generate');
      process.exit(1);
    }
    
    const jsPacket = await generatePacketFromDatabase(routeName, boardType, groupId);
    
    const extMap = { front: 'fdb', side: 'sdb', rear: 'rdb' };
    const ext = extMap[boardType] || 'fdb';
    const outPath = path.join('debug_packets', `${routeName}.${ext}`);
    
    if (!fs.existsSync('debug_packets')) {
      fs.mkdirSync('debug_packets', { recursive: true });
    }
    fs.writeFileSync(outPath, jsPacket);
    console.log(`\nSaved packet to: ${outPath}`);
    console.log(`Packet size: ${jsPacket.length} bytes`);
    
    if (hasArg('--hex')) {
      console.log(hexDump(jsPacket, 'Generated Packet'));
    }
    
    return;
  }
  
  // Mode: Compare all .NET files in a directory
  const netDir = getArg('--net-dir');
  if (netDir && fs.existsSync(netDir)) {
    const files = fs.readdirSync(netDir).filter(f => f.match(/\.(fdb|sdb|rdb)$/i));
    console.log(`\nFound ${files.length} .NET files in ${netDir}`);
    
    for (const file of files) {
      const netBuf = fs.readFileSync(path.join(netDir, file));
      const ext = path.extname(file).toLowerCase().slice(1);
      const extToType = { fdb: 'front', sdb: 'side', rdb: 'rear' };
      const bt = extToType[ext] || 'front';
      const route = path.basename(file, '.' + ext);
      
      try {
        const jsPacket = await generatePacketFromDatabase(route, bt, groupId);
        const result = byteDiff(netBuf, jsPacket, file);
        console.log(result.results.join('\n'));
      } catch (err) {
        console.log(`\n❌ ${file}: Could not generate JS packet - ${err.message}`);
      }
    }
    
    return;
  }
  
  // Default: Show help
  console.log('\nUsage:');
  console.log('  Compare two files:');
  console.log('    node packetCompare.js --net-file <path> --react-file <path>');
  console.log('');
  console.log('  Generate and compare with .NET file:');
  console.log('    node packetCompare.js --route-name <name> --net-file <path> --board-type front');
  console.log('');
  console.log('  Generate and compare all files in directory:');
  console.log('    node packetCompare.js --net-dir <path> --route-name <name>');
  console.log('');
  console.log('  Generate packet only:');
  console.log('    node packetCompare.js --generate --route-name <name> --board-type front');
  console.log('');
  console.log('Options:');
  console.log('  --route-name <name>  Route name');
  console.log('  --board-type <type>  Board type: front, side, rear (default: front)');
  console.log('  --net-file <path>    Path to .NET .fdb/.sdb/.rdb file');
  console.log('  --react-file <path>  Path to React-generated file');
  console.log('  --net-dir <path>     Directory with .NET files');
  console.log('  --group-id <id>      Group ID for board settings');
  console.log('  --hex                Show hex dumps');
  console.log('  --full               Show full hex dump (no truncation)');
}

main().catch(err => {
  console.error('Error:', err.message);
  console.error(err.stack);
  process.exit(1);
});