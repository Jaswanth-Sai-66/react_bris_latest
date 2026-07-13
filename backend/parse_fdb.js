// Comprehensive FDB packet structure parser
// Compare React output vs .NET output byte by byte
import { readFileSync } from 'fs';

const REACT_FDB = 'C:\\Users\\csmsm\\OneDrive\\Desktop\\compare\\281.fdb';
const NET_FDB = 'C:\\Users\\csmsm\\OneDrive\\Desktop\\compare\\.net\\281.fdb';

function parseFdb(buf, label) {
  console.log(`\n===== ${label} ======`);
  console.log(`Total bytes: ${buf.length}`);
  
  let pos = 0;
  
  // Header
  const hdr1 = buf[pos++]; // 0xAA
  const hdr2 = buf[pos++]; // 0xCC
  const lenMsb = buf[pos++];
  const lenLsb = buf[pos++];
  const pktLen = (lenMsb << 8) | lenLsb;
  const srcAddr = buf[pos++];
  const desAddr = buf[pos++];
  const fc = buf[pos++];
  
  console.log(`Header: 0x${hdr1.toString(16).padStart(2,'0')} 0x${hdr2.toString(16).padStart(2,'0')}`);
  console.log(`Pkt Len (bytes 2-3): ${pktLen} (0x${pktLen.toString(16)})`);
  console.log(`Src: ${srcAddr}, Des: ${desAddr}, FC: 0x${fc.toString(16)}`);
  
  // Data bytes
  const dataSave = buf[pos++];
  const dataBitmap = buf[pos++];
  const langCount = buf[pos++];
  
  console.log(`dataSave: ${dataSave}, dataBitmap: ${dataBitmap}, langCount: ${langCount}`);
  
  for (let lang = 0; lang < langCount; lang++) {
    const type = buf[pos++];
    console.log(`\n-- Language Block ${lang}: type=0x${type.toString(16).padStart(2,'0')} --`);
    
    // Route block
    const routeLenHi = buf[pos++];
    const routeLenLo = buf[pos++];
    const routeLen = (routeLenHi << 8) | routeLenLo;
    console.log(`  Route len: ${routeLen}`);
    if (routeLen > 0) {
      const routeFont = buf[pos++];
      const routePos = buf[pos++];
      const routeSpd = buf[pos++];
      const routeData = buf.slice(pos, pos + routeLen);
      pos += routeLen;
      const routeStr = [...routeData].map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('');
      console.log(`  Route font:${routeFont} pos:${routePos} spd:${routeSpd}`);
      console.log(`  Route data (${routeLen} bytes): "${routeStr}"`);
      console.log(`  Route hex: ${[...routeData].map(b=>b.toString(16).padStart(2,'0')).join(' ')}`);
    }
    
    // Source block
    const srcLenHi = buf[pos++];
    const srcLenLo = buf[pos++];
    const srcLen = (srcLenHi << 8) | srcLenLo;
    console.log(`  Src len: ${srcLen}`);
    if (srcLen > 0) {
      const srcFont = buf[pos++];
      const srcPos = buf[pos++];
      const srcSpd = buf[pos++];
      const srcData = buf.slice(pos, pos + srcLen);
      pos += srcLen;
      const srcStr = [...srcData].map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('');
      console.log(`  Src font:${srcFont} pos:${srcPos} spd:${srcSpd}`);
      console.log(`  Src data (${srcLen} bytes): "${srcStr}"`);
    }
    
    // Dest block
    const desLenHi = buf[pos++];
    const desLenLo = buf[pos++];
    const desLen = (desLenHi << 8) | desLenLo;
    console.log(`  Des len: ${desLen}`);
    if (desLen > 0) {
      const desFont = buf[pos++];
      const desPos = buf[pos++];
      const desSpd = buf[pos++];
      const desData = buf.slice(pos, pos + desLen);
      pos += desLen;
      const desStr = [...desData].map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('');
      console.log(`  Des font:${desFont} pos:${desPos} spd:${desSpd}`);
      console.log(`  Des data (${desLen} bytes): "${desStr}"`);
    }
    
    // Via block
    const viaLenHi = buf[pos++];
    const viaLenLo = buf[pos++];
    const viaLen = (viaLenHi << 8) | viaLenLo;
    console.log(`  Via len: ${viaLen}`);
    if (viaLen > 0) {
      const viaFont = buf[pos++];
      const viaPos = buf[pos++];
      const viaSpd = buf[pos++];
      const viaData = buf.slice(pos, pos + viaLen);
      pos += viaLen;
      const viaStr = [...viaData].map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('');
      console.log(`  Via font:${viaFont} pos:${viaPos} spd:${viaSpd}`);
      console.log(`  Via data (${viaLen} bytes): "${viaStr}"`);
    }
  }
  
  // Zero pairs
  console.log(`\n  Remaining bytes: ${buf.length - pos} (at pos ${pos})`);
  const remaining = buf.slice(pos);
  console.log(`  Remaining hex: ${[...remaining].map(b=>b.toString(16).padStart(2,'0')).join(' ')}`);
}

const reactBuf = readFileSync(REACT_FDB);
const netBuf = readFileSync(NET_FDB);

parseFdb(reactBuf, 'REACT 281.fdb');
parseFdb(netBuf, '.NET 281.fdb');

// Side-by-side diff
console.log('\n===== BYTE DIFF =====');
const maxLen = Math.max(reactBuf.length, netBuf.length);
let mismatches = 0;
for (let i = 0; i < maxLen; i++) {
  const r = reactBuf[i] ?? -1;
  const n = netBuf[i] ?? -1;
  if (r !== n) {
    mismatches++;
    if (mismatches <= 50) {
      console.log(`  [${i.toString().padStart(4,'0')}] React=0x${(r>=0?r.toString(16).padStart(2,'0'):'??')} .NET=0x${(n>=0?n.toString(16).padStart(2,'0'):'?? ')}`);
    }
  }
}
console.log(`Total mismatches: ${mismatches} out of ${maxLen} bytes`);
