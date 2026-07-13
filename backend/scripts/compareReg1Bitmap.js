// Extract and compare Reg1 bitmaps from .NET vs React .fdb files
import { readFileSync } from 'fs';

const REACT_FDB = 'C:\\Users\\csmsm\\OneDrive\\Desktop\\compare\\281.fdb';
const NET_FDB   = 'C:\\Users\\csmsm\\OneDrive\\Desktop\\compare\\.net\\281.fdb';

function extractReg1Bitmap(buf, label) {
  console.log(`\nParsing ${label}...`);
  let pos = 0;
  
  // Skip header
  const hdr1 = buf[pos++], hdr2 = buf[pos++];
  const lenHi = buf[pos++], lenLo = buf[pos++];
  const srcAddr = buf[pos++], desAddr = buf[pos++], fc = buf[pos++];
  const dataSave = buf[pos++], dataBitmap = buf[pos++];
  const langCount = buf[pos];
  console.log(`  Header: AA=0x${hdr1.toString(16)} CC=0x${hdr2.toString(16)} len=0x${((lenHi<<8)|lenLo).toString(16)} langs=${langCount} pos=${pos+1}`);
  pos++;
  
  const result = {};
  
  // Parse each language block
  for (let lang = 0; lang < langCount; lang++) {
    const type = buf[pos++];
    console.log(`  Lang ${lang}: type=0x${type.toString(16)} pos=${pos}`);
    
    // Route block
    const rtLenHi = buf[pos++], rtLenLo = buf[pos++];
    const rtLen = (rtLenHi << 8) | rtLenLo;
    if (rtLen > 0) {
      const rFont = buf[pos], rPos = buf[pos+1], rSpeed = buf[pos+2];
      const rData = buf.slice(pos+3, pos+3+rtLen);
      const rStr = [...rData].map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('');
      console.log(`    Route: len=${rtLen} font=${rFont} pos=${rPos} spd=${rSpeed} data="${rStr}"`);
      pos += 3 + rtLen;
    } else {
      console.log(`    Route: len=0`);
    }
    
    // Source block
    const srcLenHi = buf[pos++], srcLenLo = buf[pos++];
    const srcLen = (srcLenHi << 8) | srcLenLo;
    if (srcLen > 0) {
      const sFont = buf[pos], sPos = buf[pos+1], sSpeed = buf[pos+2];
      const sData = buf.slice(pos+3, pos+3+srcLen);
      const sStr = lang === 0 ? [...sData].map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('') : `(bitmap ${srcLen} bytes)`;
      console.log(`    Source: len=${srcLen} font=${sFont} pos=${sPos} spd=${sSpeed} data="${sStr}"`);
      if (lang === 1) result.source = { bitmap: sData, length: srcLen, font: sFont, pos: sPos, speed: sSpeed };
      pos += 3 + srcLen;
    } else {
      console.log(`    Source: len=0`);
    }
    
    // Dest block
    const desLenHi = buf[pos++], desLenLo = buf[pos++];
    const desLen = (desLenHi << 8) | desLenLo;
    if (desLen > 0) {
      const dFont = buf[pos], dPos = buf[pos+1], dSpeed = buf[pos+2];
      const dData = buf.slice(pos+3, pos+3+desLen);
      const dStr = lang === 0 ? [...dData].map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('') : `(bitmap ${desLen} bytes)`;
      console.log(`    Dest: len=${desLen} font=${dFont} pos=${dPos} spd=${dSpeed} data="${dStr}"`);
      if (lang === 1) result.dest = { bitmap: dData, length: desLen, font: dFont, pos: dPos, speed: dSpeed };
      pos += 3 + desLen;
    } else {
      console.log(`    Dest: len=0`);
    }
    
    // Via block
    const viaLenHi = buf[pos++], viaLenLo = buf[pos++];
    const viaLen = (viaLenHi << 8) | viaLenLo;
    if (viaLen > 0) {
      const vFont = buf[pos], vPos = buf[pos+1], vSpeed = buf[pos+2];
      const vData = buf.slice(pos+3, pos+3+viaLen);
      const vStr = lang === 0 ? [...vData].map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('') : `(bitmap ${viaLen} bytes)`;
      console.log(`    Via: len=${viaLen} font=${vFont} pos=${vPos} spd=${vSpeed} data="${vStr}"`);
      if (lang === 1) result.via = { bitmap: vData, length: viaLen, font: vFont, pos: vPos, speed: vSpeed };
      pos += 3 + viaLen;
    } else {
      console.log(`    Via: len=0`);
    }
  }
  return result;
}

function compareBitmap(net, react, fieldName) {
  if (!net && !react) { console.log(`  ${fieldName}: both empty`); return; }
  if (!net) { console.log(`  ${fieldName}: .NET=empty React=${react.length} bytes`); return; }
  if (!react) { console.log(`  ${fieldName}: .NET=${net.length} bytes React=empty`); return; }
  
  console.log(`  ${fieldName}: .NET=${net.length} React=${react.length} diff=${react.length - net.length}`);
  const total = Math.min(net.length, react.length);
  let mismatches = 0;
  for (let i = 0; i < total; i++) {
    if (net.bitmap[i] !== react.bitmap[i]) mismatches++;
  }
  console.log(`    Byte mismatches: ${mismatches}/${total} (${((1 - mismatches / total) * 100).toFixed(1)}% match)`);
}

// Parse both files
const reactData = readFileSync(REACT_FDB);
const netData   = readFileSync(NET_FDB);

const netBitmap = extractReg1Bitmap(netData, '.NET 281.fdb');
const reactBitmap = extractReg1Bitmap(reactData, 'React 281.fdb');

console.log('\n===== Reg1 Bitmap Comparison =====');
compareBitmap(netBitmap.source, reactBitmap.source, 'Source');
compareBitmap(netBitmap.dest, reactBitmap.dest, 'Dest');
compareBitmap(netBitmap.via, reactBitmap.via, 'Via');

// Detailed via comparison if it exists
if (netBitmap.via && reactBitmap.via) {
  const n = netBitmap.via.bitmap, r = reactBitmap.via.bitmap;
  const total = Math.min(n.length, r.length);
  let firstDiff = -1;
  for (let i = 0; i < total; i++) {
    if (n[i] !== r[i]) { firstDiff = i; break; }
  }
  console.log(`\nVia first byte diff at index ${firstDiff}`);
  if (firstDiff >= 0) {
    console.log('  First 10 diff bytes:');
    let count = 0;
    for (let i = 0; i < total && count < 10; i++) {
      if (n[i] !== r[i]) {
        console.log(`    [${i.toString().padStart(4,'0')}] .NET=0x${n[i].toString(16).padStart(2,'0')} React=0x${r[i].toString(16).padStart(2,'0')}`);
        count++;
      }
    }
  }
}

