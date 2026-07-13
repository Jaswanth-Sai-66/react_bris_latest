/**
 * Binary Comparison Tool - Compares .NET .fdb files with JS-generated packets
 * Focus: Binary structure differences (not data combination types)
 * 
 * Usage: node scripts/binaryCompare.js
 */

import { generateRoutePacket, PACKET_CONSTANTS, encodeTextToAscii, encodeTextToBitmap, computeChecksum, defaultFontNames, setFontDefaultsForLanguage, resolveFontConfigByLanguage, getFontInfo } from '../src/utils/packetGenerator.js';
import { buildRouteLanguageArray, fetchStationMap, fetchBoardSettings } from '../src/utils/routePacketBuilder.js';
import { applySrcDesViaType } from '../src/utils/srcDesVia.js';
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const NET_DIR = 'C:/Users/csmsm/OneDrive/Desktop/original bris';

function hexDump(buffer, label, maxLines = 80) {
  const lines = [];
  const totalLines = Math.ceil(buffer.length / 16);
  lines.push(`\n=== ${label} (${buffer.length} bytes, ${totalLines} hex lines) ===`);
  const endLine = Math.min(totalLines, maxLines);
  for (let line = 0; line < endLine; line++) {
    const offset = line * 16;
    const chunk = buffer.slice(offset, offset + 16);
    const hex = Array.from(chunk).map(b => b.toString(16).padStart(2, '0')).join(' ');
    const ascii = Array.from(chunk).map(b => (b >= 32 && b < 127) ? String.fromCharCode(b) : '.').join('');
    lines.push(`${offset.toString(16).padStart(4, '0')}: ${hex.padEnd(48)}  ${ascii}`);
  }
  if (totalLines > maxLines) lines.push(`  ... (${totalLines - maxLines} more lines) ...`);
  return lines.join('\n');
}

function compareBuffers(netBuf, jsBuf, label) {
  const results = [];
  results.push(`\n>>> ${label}`);
  results.push(`  .NET size: ${netBuf.length} bytes (0x${netBuf.length.toString(16).padStart(4, '0')})`);
  results.push(`  JS  size:  ${jsBuf.length} bytes (0x${jsBuf.length.toString(16).padStart(4, '0')})`);
  
  const maxLen = Math.max(netBuf.length, jsBuf.length);
  const minLen = Math.min(netBuf.length, jsBuf.length);
  let matchCount = 0;
  let mismatches = [];
  
  for (let i = 0; i < minLen; i++) {
    if (netBuf[i] === jsBuf[i]) {
      matchCount++;
    } else {
      mismatches.push({ offset: i, net: netBuf[i], js: jsBuf[i] });
    }
  }
  
  const matchPct = ((matchCount / maxLen) * 100).toFixed(1);
  const structMatchPct = ((matchCount / minLen) * 100).toFixed(1);
  
  if (mismatches.length === 0 && netBuf.length === jsBuf.length) {
    results.push(`  ✅ BYTE-IDENTICAL (${matchCount} bytes, ${matchPct}%)`);
  } else {
    results.push(`  ❌ ${mismatches.length} bytes differ, size_diff=${maxLen - minLen}`);
    results.push(`  Match: ${matchCount}/${maxLen} bytes (${matchPct}%)`);
    results.push(`  Match (within overlap): ${matchCount}/${minLen} bytes (${structMatchPct}%)`);
    
    if (netBuf.length !== jsBuf.length) {
      results.push(`  Size difference: JS is ${jsBuf.length - netBuf.length > 0 ? '+' : ''}${jsBuf.length - netBuf.length} bytes`);
    }
    
    results.push(`\n  First ${Math.min(mismatches.length, 30)} mismatches:`);
    for (const m of mismatches.slice(0, 30)) {
      const asciiNet = (m.net >= 32 && m.net < 127) ? String.fromCharCode(m.net) : '.';
      const asciiJs = (m.js >= 32 && m.js < 127) ? String.fromCharCode(m.js) : '.';
      results.push(`    offset ${m.offset}: NET=0x${m.net.toString(16).padStart(2, '0')} '${asciiNet}' | JS=0x${m.js.toString(16).padStart(2, '0')} '${asciiJs}'`);
    }
    
    const headerMismatches = mismatches.filter(m => m.offset < 10);
    results.push(`\n  Mismatch categories: header(0-9)=${headerMismatches.length}, data(10+)=${mismatches.length - headerMismatches.length}`);
    
    const netCrc = (netBuf[netBuf.length - 2] << 8) | netBuf[netBuf.length - 1];
    const jsCrc = (jsBuf[jsBuf.length - 2] << 8) | jsBuf[jsBuf.length - 1];
    results.push(`  CRC: .NET=0x${netCrc.toString(16).padStart(4, '0')} | JS=0x${jsCrc.toString(16).padStart(4, '0')} ${netCrc === jsCrc ? '(match)' : '(DIFFER)'}`);
  }
  
  return { results, matchPct, mismatches };
}

function parseFdbPacket(buf) {
  const pktLen = (buf[2] << 8) | buf[3];
  const dataSave = buf[7] === 1;
  const dataBitmap = buf[8] !== 0;
  const langCount = buf[9];
  
  console.log(`  .NET FDB: pktLen=${pktLen}, dataSave=${dataSave}, dataBitmap=${dataBitmap}, langCount=${langCount}`);
  
  let offset = 10;
  const langs = [];
  for (let li = 0; li < langCount; li++) {
    const typeByte = buf[offset++];
    console.log(`  Language ${li}: type=0x${typeByte.toString(16).padStart(2, '0')}`);
    
    const parseSection = (name) => {
      const len = (buf[offset] << 8) | buf[offset + 1];
      offset += 2;
      let text = '', font = 0, pos = 0, speed = 0;
      if (len > 0) {
        font = buf[offset]; pos = buf[offset + 1]; speed = buf[offset + 2];
        offset += 3;
        if (typeByte === 0x00) {
          for (let i = 0; i < len; i++) text += String.fromCharCode(buf[offset + i]);
        }
        offset += len;
      }
      console.log(`    ${name}: len=${len} font=${font} pos=${pos} speed=${speed} text="${text}"`);
      return { len, text, font, pos, speed };
    };
    
    const route = parseSection('route');
    const src = parseSection('source');
    const des = parseSection('dest');
    const via = parseSection('via');
    
    langs.push({ typeByte, route, src, des, via });
  }
  
  while (offset < pktLen - 2 && buf[offset] === 0 && buf[offset + 1] === 0) offset += 2;
  const netCrcHi = buf[pktLen - 2], netCrcLo = buf[pktLen - 1];
  console.log(`  Padding ends at offset ${offset}, CRC=${netCrcHi.toString(16).padStart(2,'0')}${netCrcLo.toString(16).padStart(2,'0')}`);
  console.log(`  Actual file size: ${buf.length}, pktLen+2: ${pktLen + 2}`);
  
  return { langs, dataSave, dataBitmap, pktLen };
}

async function main() {
  console.log('='.repeat(80));
  console.log('BRIS Binary Comparison - .NET vs JS (Structure Focus)');
  console.log('='.repeat(80));
  
  const prisma = new PrismaClient();
  
  try {
    const route = await prisma.routeDetail.findUnique({ where: { RouteName: '281' } });
    if (!route) { console.error('Route 281 not found'); process.exit(1); }
    
    const stationMap = await fetchStationMap(prisma);
    const { frontSettings } = await fetchBoardSettings(prisma, '1');
    
    console.log('\n=== DATABASE ROUTE ===');
    console.log(`  SrcName: "${route.SrcName}", DesName: "${route.DesName}", ViaName: "${route.ViaName}"`);
    console.log(`  SrcDesViaType: "${route.SrcDesViaType}"`);
    
    const srcDesViaType = route.SrcDesViaType || 'src';
    const enFields = applySrcDesViaType(route.SrcName || '', route.DesName || '', route.ViaName || '', srcDesViaType);
    
    setFontDefaultsForLanguage(1, 'hindi');
    setFontDefaultsForLanguage(2, 'telugu');
    
    const languages = buildRouteLanguageArray(route, stationMap, frontSettings);
    
    console.log('\n=== LANGUAGE BLOCKS ===');
    languages.forEach((l, i) => {
      console.log(`  Lang ${i} (${l.code}): routeNo="${l.routeNo}" src="${l.sourceStn}" des="${l.destStn}" via="${l.viaStn}"`);
    });
    
    // Generate JS FDB
    const dataBitmap = false;
    const dataSave = route.DataSave || frontSettings?.DataSave || true;
    
    const jsFdb = generateRoutePacket({
      routeNo: route.RouteNo || route.RouteName,
      sourceStn: enFields.sourceStn,
      destStn: enFields.destStn,
      viaStn: enFields.viaStn,
      boardType: PACKET_CONSTANTS.FRONT_DB,
      dataSave, dataBitmap,
      routeFont: frontSettings?.RouteFont || PACKET_CONSTANTS.FONT_16_BOLD,
      routePos: frontSettings?.RoutePos || PACKET_CONSTANTS.ROUTE_LFT_FULL,
      routeSpeed: frontSettings?.RouteSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      srcFont: frontSettings?.SrcFont || PACKET_CONSTANTS.FONT_16_BOLD,
      srcPos: frontSettings?.SrcPos || PACKET_CONSTANTS.SCR_FULL,
      srcSpeed: frontSettings?.SrcSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      desFont: frontSettings?.DesFont || PACKET_CONSTANTS.FONT_8_REGULAR,
      desPos: frontSettings?.DesPos || PACKET_CONSTANTS.SCR_FULL,
      desSpeed: frontSettings?.DesSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      viaFont: frontSettings?.ViaFont || PACKET_CONSTANTS.FONT_16_BOLD,
      viaPos: frontSettings?.ViaPos || PACKET_CONSTANTS.VIA_FULL,
      viaSpeed: frontSettings?.ViaSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      languages,
    });
    
    console.log(`\nJS FDB: ${jsFdb.length} bytes`);
    
    // Save
    const outDir = 'debug_packets';
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, '281_db_compare.fdb'), jsFdb);
    
    // Read .NET reference
    const netFdb = fs.readFileSync(path.join(NET_DIR, '281.fdb'));
    console.log(`.NET FDB: ${netFdb.length} bytes`);
    
    // Parse .NET
    console.log('\n=== .NET FDB STRUCTURE ===');
    const parsed = parseFdbPacket(netFdb);
    
    // Compare
    console.log('\n' + '='.repeat(80));
    console.log('STRUCTURAL COMPARISON');
    console.log('='.repeat(80));
    const cmp = compareBuffers(netFdb, jsFdb, 'FDB');
    console.log(cmp.results.join('\n'));
    
    // Header analysis
    console.log('\n=== HEADER ANALYSIS ===');
    for (let i = 0; i <= 9; i++) {
      const match = netFdb[i] === jsFdb[i];
      console.log(`  [${i}]: NET=0x${netFdb[i].toString(16).padStart(2,'0')} | JS=0x${jsFdb[i].toString(16).padStart(2,'0')} ${match ? '✓' : '✗'}`);
    }
    
    // Check pktLen in header
    const netPktLen = (netFdb[2] << 8) | netFdb[3];
    const jsPktLen = (jsFdb[2] << 8) | jsFdb[3];
    console.log(`\n  pktLen: NET=${netPktLen} | JS=${jsPktLen}`);
    console.log(`  file size: NET=${netFdb.length} | JS=${jsFdb.length}`);
    console.log(`  NET pktLen includes header? ${netFdb.length - netPktLen === 2 ? 'YES (pktLen excludes CRC)' : 'NO'}`);
    console.log(`  JS pktLen includes header? ${jsFdb.length - jsPktLen === 2 ? 'YES' : 'NO'}`);
    
    // Section-by-section comparison
    console.log('\n=== SECTION COMPARISON ===');
    let netOff = 10, jsOff = 10;
    
    const checkSection = (name) => {
      const netLen = (netFdb[netOff] << 8) | netFdb[netOff + 1];
      const jsLen = (jsFdb[jsOff] << 8) | jsFdb[jsOff + 1];
      const match = netLen === jsLen;
      console.log(`  ${name}: NET_len=${netLen} | JS_len=${jsLen} ${match ? '✓' : '✗'}`);
      if (netLen > 0 && jsLen > 0) {
        const netFont = netFdb[netOff + 2], jsFont = jsFdb[jsOff + 2];
        const netPos = netFdb[netOff + 3], jsPos = jsFdb[jsOff + 3];
        const netSpeed = netFdb[netOff + 4], jsSpeed = jsFdb[jsOff + 4];
        console.log(`          font: NET=${netFont} JS=${jsFont} ${netFont===jsFont?'✓':'✗'} | pos: NET=${netPos} JS=${jsPos} ${netPos===jsPos?'✓':'✗'} | speed: NET=${netSpeed} JS=${jsSpeed} ${netSpeed===jsSpeed?'✓':'✗'}`);
      }
      netOff += 2; jsOff += 2;
      if (netLen > 0) netOff += 3 + netLen;
      if (jsLen > 0) jsOff += 3 + jsLen;
    };
    
    console.log('\nEnglish block:');
    const enTypeMatch = netFdb[netOff] === jsFdb[jsOff];
    console.log(`  type: NET=0x${netFdb[netOff].toString(16).padStart(2,'0')} | JS=0x${jsFdb[jsOff].toString(16).padStart(2,'0')} ${enTypeMatch ? '✓' : '✗'}`);
    netOff++; jsOff++;
    checkSection('route');
    checkSection('source');
    checkSection('dest');
    checkSection('via');
    
    console.log('\nReg1 block:');
    const reg1TypeMatch = netFdb[netOff] === jsFdb[jsOff];
    console.log(`  type: NET=0x${netFdb[netOff].toString(16).padStart(2,'0')} | JS=0x${jsFdb[jsOff] !== undefined ? jsFdb[jsOff].toString(16).padStart(2,'0') : 'N/A'} ${reg1TypeMatch ? '✓' : '✗'}`);
    
    if (jsOff < jsFdb.length) {
      netOff++; jsOff++;
      checkSection('reg1_route');
      checkSection('reg1_source');
      checkSection('reg1_dest');
      checkSection('reg1_via');
      
      console.log('\nReg2 block:');
      if (netOff < netFdb.length && jsOff < jsFdb.length) {
        const reg2TypeMatch = netFdb[netOff] === jsFdb[jsOff];
        console.log(`  type: NET=0x${netFdb[netOff].toString(16).padStart(2,'0')} | JS=0x${jsFdb[jsOff].toString(16).padStart(2,'0')} ${reg2TypeMatch ? '✓' : '✗'}`);
      }
    }
    
    // Hex dumps
    if (cmp.mismatches.length > 0) {
      console.log('\n=== HEX DUMPS ===');
      console.log(hexDump(netFdb, 'NET .fdb', 70));
      console.log(hexDump(jsFdb, 'JS .fdb', 70));
    }
    
    // Summary
    console.log('\n' + '='.repeat(80));
    console.log('SUMMARY');
    console.log('='.repeat(80));
    const englishMatch = cmp.mismatches.filter(m => m.offset < 85).length;
    console.log(`English section bytes (${englishMatch === 0 ? 'PERFECT' : englishMatch + ' mismatches'})`);
    console.log(`Regional section: NET=${netFdb.length} JS=${jsFdb.length} (diff=${jsFdb.length - netFdb.length})`);
    console.log(`Overall match: ${cmp.matchPct}%`);
    
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(err => { console.error(err); process.exit(1); });