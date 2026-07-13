import { generateRoutePacket, PACKET_CONSTANTS } from '../src/utils/packetGenerator.js';
import fs from 'fs';
import path from 'path';

const NET_ROUTE_DIR = 'C:/Users/csmsm/Desktop/original bris';

// Route 281 data from routemas.txt
const routeData = {
  routeNo: '281',
  sourceStn: 'ECIL',
  destStn: 'Ghatkesar',
  viaStn: '',
};

function hexDump(buffer, label) {
  const chunks = [];
  for (let i = 0; i < buffer.length; i += 16) {
    const chunk = buffer.slice(i, i + 16);
    const hex = Array.from(chunk).map(b => b.toString(16).padStart(2, '0')).join(' ');
    const ascii = Array.from(chunk).map(b => (b >= 32 && b < 127) ? String.fromCharCode(b) : '.').join('');
    chunks.push(`${i.toString(16).padStart(4, '0')}: ${hex.padEnd(48)}  ${ascii}`);
  }
  return `\n=== ${label} (${buffer.length} bytes) ===\n${chunks.join('\n')}`;
}

function compareBytes(netBuffer, jsBuffer, label) {
  console.log(`\n>>> Comparing ${label}`);
  console.log(`  .NET size: ${netBuffer.length}`);
  console.log(`  JS  size:  ${jsBuffer.length}`);

  if (netBuffer.length !== jsBuffer.length) {
    console.log(`  ❌ SIZE MISMATCH: difference of ${Math.abs(netBuffer.length - jsBuffer.length)} bytes`);
  }

  const minLen = Math.min(netBuffer.length, jsBuffer.length);
  let mismatches = 0;
  let firstMismatch = -1;
  let lastMismatch = -1;

  for (let i = 0; i < minLen; i++) {
    if (netBuffer[i] !== jsBuffer[i]) {
      mismatches++;
      if (firstMismatch === -1) firstMismatch = i;
      lastMismatch = i;
    }
  }

  if (mismatches === 0 && netBuffer.length === jsBuffer.length) {
    console.log(`  ✅ BYTE-IDENTICAL (${minLen} bytes match)`);
    return true;
  } else {
    console.log(`  ❌ ${mismatches} bytes differ (positions ${firstMismatch} to ${lastMismatch})`);
    
    // Show diff window around first mismatch
    const start = Math.max(0, firstMismatch - 4);
    const end = Math.min(minLen, lastMismatch + 4);
    console.log(`\n  Diff around byte ${firstMismatch}:`);
    for (let i = start; i < end; i++) {
      const match = netBuffer[i] === jsBuffer[i] ? ' ' : '!';
      console.log(`    ${i}: NET=0x${netBuffer[i].toString(16).padStart(2, '0')} JS=0x${jsBuffer[i].toString(16).padStart(2, '0')} ${match}`);
    }
    return false;
  }
}

// Test Front Display (FDB)
// Parameters extracted from .NET FDB hex dump:
// data_save=1, data_bitmap=0, language_count=3
// RouteNo: "281" (font=0x01, pos=0x00, speed=0x08)
// SourceStation: "ECIL-Ghatkesar" (font=0x01, pos=0x00, speed=0x08)
// DestinationStation: empty
// ViaStation: "hjfbjsbdkv, ugjhbvb, fewjvuycbv" (font=0x01, pos=0x00, speed=0x08)
// Language 2,3: RouteNo "281" only, no source/via
// Padding to 126 bytes + 2 byte CRC = 128 bytes

const fdbJS = generateRoutePacket({
  routeNo: '281',
  sourceStn: 'ECIL-Ghatkesar',
  destStn: '',
  viaStn: 'hjfbjsbdkv, ugjhbvb, fewjvuycbv',
  boardType: PACKET_CONSTANTS.FRONT_DB,
  dataSave: true,
  dataBitmap: false,
  routeFont: PACKET_CONSTANTS.FONT_16_BOLD,
  routePos: 0,
  routeSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  srcFont: PACKET_CONSTANTS.FONT_16_BOLD,
  srcPos: 0,
  srcSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  desFont: PACKET_CONSTANTS.FONT_8_REGULAR,
  desPos: 0,
  desSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  viaFont: PACKET_CONSTANTS.FONT_16_BOLD,
  viaPos: 0,
  viaSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  languages: [
    { code: 'en', routeNo: '281', sourceStn: 'ECIL-Ghatkesar', destStn: '', viaStn: 'hjfbjsbdkv, ugjhbvb, fewjvuycbv' },
    { code: 'te', routeNo: '281', sourceStn: '', destStn: '', viaStn: '' },
    { code: 'kn', routeNo: '281', sourceStn: '', destStn: '', viaStn: '' },
  ],
});

const fdbNET = fs.readFileSync(path.join(NET_ROUTE_DIR, '281.fdb'));
compareBytes(fdbNET, fdbJS, 'FDB (Front Display)');
console.log(hexDump(fdbNET, 'NET FDB'));
console.log(hexDump(fdbJS, 'JS  FDB'));

// Rear Display
const rdbJS = generateRoutePacket({
  routeNo: '281',
  sourceStn: 'ECIL-Ghatkesar',
  destStn: '',
  viaStn: 'hjfbjsbdkv, ugjhbvb, fewjvuycbv',
  boardType: PACKET_CONSTANTS.REAR_DB,
  dataSave: true,
  dataBitmap: false,
  routeFont: PACKET_CONSTANTS.FONT_16_BOLD,
  routePos: 0,
  routeSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  srcFont: PACKET_CONSTANTS.FONT_16_BOLD,
  srcPos: 0,
  srcSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  desFont: PACKET_CONSTANTS.FONT_8_REGULAR,
  desPos: 0,
  desSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  viaFont: PACKET_CONSTANTS.FONT_16_BOLD,
  viaPos: 0,
  viaSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  languages: [
    { code: 'en', routeNo: '281', sourceStn: 'ECIL-Ghatkesar', destStn: '', viaStn: 'hjfbjsbdkv, ugjhbvb, fewjvuycbv' },
    { code: 'te', routeNo: '281', sourceStn: '', destStn: '', viaStn: '' },
    { code: 'kn', routeNo: '281', sourceStn: '', destStn: '', viaStn: '' },
  ],
});

const rdbNET = fs.readFileSync(path.join(NET_ROUTE_DIR, '281.rdb'));
compareBytes(rdbNET, rdbJS, 'RDB (Rear Display)');
console.log(hexDump(rdbNET, 'NET RDB'));
console.log(hexDump(rdbJS, 'JS  RDB'));

// Side Display
const sdbJS = generateRoutePacket({
  routeNo: '281',
  sourceStn: 'ECIL-Ghatkesar',
  destStn: '',
  viaStn: 'hjfbjsbdkv, ugjhbvb, fewjvuycbv',
  boardType: PACKET_CONSTANTS.SIDE_DB,
  dataSave: true,
  dataBitmap: false,
  routeFont: PACKET_CONSTANTS.FONT_16_BOLD,
  routePos: 0,
  routeSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  srcFont: PACKET_CONSTANTS.FONT_16_BOLD,
  srcPos: 0,
  srcSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  desFont: PACKET_CONSTANTS.FONT_8_REGULAR,
  desPos: 0,
  desSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  viaFont: PACKET_CONSTANTS.FONT_16_BOLD,
  viaPos: 0,
  viaSpeed: PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  languages: [
    { code: 'en', routeNo: '281', sourceStn: 'ECIL-Ghatkesar', destStn: '', viaStn: 'hjfbjsbdkv, ugjhbvb, fewjvuycbv' },
    { code: 'te', routeNo: '281', sourceStn: '', destStn: '', viaStn: '' },
    { code: 'kn', routeNo: '281', sourceStn: '', destStn: '', viaStn: '' },
  ],
});

const sdbNET = fs.readFileSync(path.join(NET_ROUTE_DIR, '281.sdb'));
compareBytes(sdbNET, sdbJS, 'SDB (Side Display)');
console.log(hexDump(sdbNET, 'NET SDB'));
console.log(hexDump(sdbJS, 'JS  SDB'));

console.log('\n' + '='.repeat(80));
console.log('VERIFICATION COMPLETE');
console.log('='.repeat(80));
