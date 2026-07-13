/**
 * Byte-by-byte FDB comparison: Original .NET vs .NET PacketEngine
 */
const fs = require('fs');
const path = require('path');

// Original .NET FDB hex data (from user's clipboard - the one that WORKS with display boards)
const originalHex = `aa cc 04 91 01 02 80 01 00 03 00 00 03 01 00 0a 32 38 31 00 0f 00 00 14 45 43 49 4c 20 2d 20 52 61 6d 70 61 6c 6c 79 00 00 00 25 00 00 12 56 69 61 20 4b 75 73 68 61 69 67 75 64 61 2c 20 43 68 61 6b 72 69 70 75 72 61 6d 2c 20 4e 61 67 61 61 72 61 6d 00 00 0e 00 03 01 00 0a 32 38 31 00 00 00 00 02 30 00 00 12 00 00 00 00 00 00 00 00 00 04 00 c4 83 64 0c 24 08 24 08 44 4c fc 7f c4 40 24 80 24 18 24 0c c4 07 04 00 04 00 04 00 04 02 3c 07 44 06 44 06 04 0f 8c 09 fc 10 04 20 04 00 fc 3f 04 00 04 00 04 00 04 00 fc 3f 04 00 04 00 e4 00 24 39 24 31 24 61 25 f1 3e 9e 04 00 04 00 04 00 84 00 84 03 fc 83 04 00 04 00 04 00 04 40 fc 7f 04 40 04 80 04 06 04 0c e4 18 24 31 24 21 24 21 24 21 3c 31 04 1e 04 00 04 00 04 00 fc 3f 04 00 04 00 00 00 00 20 00 e0 00 00 00 00 00 00 00 00 00 44 00 44 00 c4 07 c4 08 44 08 44 08 04 08 04 04 fc 3f 04 00 04 00 04 00 c4 03 64 36 24 1c 24 0c 44 06 fc 3f 44 00 24 00 24 08 25 0e c6 03 04 00 04 00 04 00 04 00 ff 3f 04 00 04 00 fc 03 04 86 04 04 04 04 04 04 04 46 fc 7f 04 40 04 80 04 00 84 00 84 03 04 07 8c 0d fc 10 04 20 04 00 04 00 04 01 04 07 fc 07 04 01 04 01 04 01 04 01 fc 3f 04 00 04 00 00 00 00 20 00 e0 00 00 00 00 00 00 00 00 00 00 00 00 04 00 84 01 84 03 84 00 84 00 84 00 84 00 fc 3f 04 00 04 00 04 00 04 00 fc 3f 04 00 04 00 84 00 84 03 fc 03 04 00 04 00 04 00 04 00 fc 3f 04 00 04 00 fc 3f 04 00 04 00 84 00 84 03 04 07 8c 0d fc 10 04 20 04 00 04 00 04 00 fc 3f 04 00 04 00 04 01 04 07 fc 07 04 01 04 01 04 01 04 01 fc 3f 04 00 04 00 00 00 00 00 00 00 00 00 00 00 04 00 c4 03 64 0c 24 08 24 08 45 0c fe 3f c4 00 24 00 24 18 24 0c c4 07 04 00 04 00 00 00 00 00 00 00 00 00 04 00 04 01 04 07 fc 07 04 01 04 01 04 01 04 01 fc 3f 04 00 04 00 04 00 04 00 fc 3f 04 00 04 00 38 00 44 07 c4 08 dc 08 00 08 04 0c 84 07 dc 06 34 04 04 04 04 04 04 02 fc 3f 04 00 00 00 04 00 04 01 04 07 fc 07 04 01 04 01 04 01 04 01 fc 3f 04 00 04 00 00 00 00 00 00 00 00 00 04 00 c4 01 04 03 0c 07 fc 19 04 11 04 21 04 01 05 01 fe 3f 04 00 04 00 0e 00 03 01 00 0a 32 38 31 00 00 00 00 01 e2 00 00 14 00 00 00 00 00 00 27 00 44 00 48 00 48 00 48 00 33 00 1c 00 20 00 40 00 40 00 63 00 3c 00 00 00 00 00 00 00 30 00 48 00 48 00 30 00 20 00 40 00 40 00 61 00 3e 00 60 00 47 00 04 00 07 00 00 00 00 00 1e 00 21 00 40 00 40 00 40 00 40 00 21 00 1e 00 60 00 40 00 41 00 3e 00 30 00 40 00 41 00 63 00 3c 00 00 00 00 00 00 00 7e 00 01 00 00 00 00 00 41 00 3e 00 20 00 40 00 40 00 63 00 3c 00 00 00 03 00 04 00 04 00 03 00 00 00 00 00 3c 00 63 00 41 00 40 00 20 00 20 00 40 00 5d 00 57 00 3c 00 00 00 80 00 40 00 00 00 00 00 00 00 00 00 00 00 00 02 00 3a 00 46 00 40 00 40 00 20 00 20 00 40 00 41 00 62 00 3c 00 00 00 00 00 00 00 ff 00 00 01 00 03 00 02 63 02 44 02 44 00 48 00 39 00 00 00 00 00 30 00 48 00 48 00 30 00 20 01 40 02 40 02 63 02 3d 02 86 01 f8 00 00 00 00 00 1e 00 21 00 40 00 40 00 40 00 40 00 21 00 1e 00 00 00 00 00 1e 00 21 00 40 00 40 00 40 00 40 00 21 00 1e 00 00 00 00 00 80 00 40 00 00 00 00 00 00 00 00 00 00 00 00 00 00 38 00 44 00 04 00 08 00 30 00 40 00 41 00 62 00 3c 00 00 00 03 00 04 00 04 00 03 00 00 00 7e 00 01 00 00 00 00 00 41 00 3e 00 00 00 03 00 04 00 04 00 03 00 00 00 1e 00 21 00 40 00 40 00 40 00 40 00 21 00 1e 00 00 00 00 00 1e 00 21 00 40 00 40 00 40 00 40 00 21 00 1e 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 30 00 48 00 48 00 30 00 20 00 40 00 41 00 62 00 3c 00 00 00 1e 00 21 00 40 00 40 00 40 00 40 00 21 00 1e 00 60 00 40 00 41 00 3e 00 30 00 40 00 41 00 63 00 3c 00 00 00 03 00 04 00 04 00 03 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 14 7a`;

const generatedFilePath = path.join(__dirname, '..', 'debug_packets', '281_test.fdb');

function hexToBuffer(hexStr) {
  const bytes = hexStr.trim().split(/\s+/).map(b => parseInt(b, 16));
  return Buffer.from(bytes);
}

function parsePacket(buffer, label) {
  const pktLen = (buffer[2] << 8) | buffer[3];
  console.log(`${label}: len=${pktLen}, src=0x${buffer[4].toString(16)}, des=0x${buffer[5].toString(16)}, fc=0x${buffer[6].toString(16)}, save=${buffer[7]}, bitmap=${buffer[8]}, langs=${buffer[9]}`);
  
  let offset = 10;
  const langNames = ['English', 'Reg1', 'Reg2'];
  for (let lang = 0; lang < buffer[9]; lang++) {
    const type = buffer[offset++];
    console.log(`  ${langNames[lang] || 'Lang' + lang}: type=0x${type.toString(16).padStart(2,'0')}`);
    
    for (const section of ['Route', 'Source', 'Destination', 'Via']) {
      const len = (buffer[offset] << 8) | buffer[offset + 1];
      offset += 2;
      if (len > 0) {
        const font = buffer[offset];
        const pos = buffer[offset + 1];
        const speed = buffer[offset + 2];
        const dataLen = len;
        offset += len;
        const dataPreview = section === 'Route'
          ? buffer.slice(offset - len + 3, offset - Math.max(len - 20, 0)).toString('ascii')
          : buffer.slice(offset - len + 3, offset - Math.max(len - 30, 0)).toString('ascii');
        const isBitmap = !/^[ -~]+$/.test(dataPreview);
        console.log(`    ${section}: len=${len} font=${font} pos=${pos} speed=${speed} ${isBitmap ? '(bitmap)' : `"${dataPreview}"`}`);
      } else {
        console.log(`    ${section}: empty`);
      }
    }
  }
}

const original = hexToBuffer(originalHex);
const generated = fs.readFileSync(generatedFilePath);

console.log(`Original:  ${original.length} bytes`);
console.log(`Generated: ${generated.length} bytes`);
console.log('');
parsePacket(original, 'Original');
console.log('');
parsePacket(generated, 'Generated');
console.log('');

// Byte-by-byte comparison
const minLen = Math.min(original.length, generated.length);
const diffs = [];
for (let i = 0; i < minLen; i++) {
  if (original[i] !== generated[i]) {
    diffs.push({ offset: i, orig: original[i], gen: generated[i] });
  }
}

console.log(`Differences in first ${minLen} bytes: ${diffs.length}`);
if (diffs.length > 0) {
  console.log('First 30 differences:');
  for (const d of diffs.slice(0, 30)) {
    console.log(`  0x${d.offset.toString(16).padStart(4,'0')}: orig=0x${d.orig.toString(16).padStart(2,'0')} gen=0x${d.gen.toString(16).padStart(2,'0')}`);
  }
}
if (original.length !== generated.length) {
  console.log(`Length diff: ${generated.length - original.length} bytes`);
}
