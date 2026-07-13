/**
 * Comprehensive FDB comparison: Original .NET vs PacketEngine Generated
 * Parses both hex dumps, identifies all structural differences.
 */

// Original .NET FDB (from user)
const originalHex = `AA CC 04 3F 01 02 80 01 00 03 00 00 03 01 00 08 32 38 31 00 0F 01 00 08 45 43 49 4C 20 2D 20 52 61 6D 70 61 6C 6C 79 00 00 00 25 01 00 08 56 69 61 20 4B 75 73 68 61 69 67 75 64 61 2C 20 43 68 61 6B 72 69 70 75 72 61 6D 2C 20 4E 61 67 61 61 72 61 6D 0E 00 03 01 00 08 32 38 31 00 00 00 00 01 E2 00 00 08 00 00 00 00 00 00 27 00 44 00 48 00 48 00 48 00 33 00 1C 00 20 00 40 00 40 00 63 00 3C 00 00 00 00 00 00 00 30 00 48 00 48 00 30 00 20 00 40 00 40 00 61 00 3E 00 60 00 47 00 04 00 07 00 00 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 60 00 40 00 41 00 3E 00 30 00 40 00 41 00 63 00 3C 00 00 00 00 00 00 00 7E 00 01 00 00 00 00 00 41 00 3E 00 20 00 40 00 40 00 63 00 3C 00 00 00 03 00 04 00 04 00 03 00 00 00 00 00 3C 00 63 00 41 00 40 00 20 00 20 00 40 00 5D 00 57 00 3C 00 00 00 80 00 40 00 00 00 00 00 00 00 00 00 00 00 00 00 02 00 3A 00 46 00 40 00 40 00 20 00 20 00 40 00 41 00 62 00 3C 00 00 00 00 00 00 00 FF 00 00 01 00 03 00 02 63 02 44 02 44 00 48 00 39 00 00 00 00 00 30 00 48 00 48 00 30 00 20 01 40 02 40 02 63 02 3D 02 86 01 F8 00 00 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 00 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 00 00 00 00 80 00 40 00 00 00 00 00 00 00 00 00 00 00 00 00 38 00 44 00 04 00 08 00 30 00 40 00 41 00 62 00 3C 00 00 00 03 00 04 00 04 00 03 00 00 00 7E 00 01 00 00 00 00 00 41 00 3E 00 00 00 03 00 04 00 04 00 03 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 00 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 30 00 48 00 48 00 30 00 20 00 40 00 41 00 62 00 3C 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 60 00 40 00 41 00 3E 00 30 00 40 00 41 00 63 00 3C 00 00 00 03 00 04 00 04 00 03 00 0E 00 03 01 00 08 32 38 31 00 00 00 00 01 D2 00 00 08 00 00 00 00 00 00 00 00 00 00 02 00 72 04 8A 08 8A 10 8A 14 FE 17 12 14 8A 0C CA 00 72 00 02 00 02 00 4E 00 52 00 D2 00 E6 01 1E 03 02 00 02 00 FE 03 02 00 02 00 FE 03 02 00 02 00 3A 01 4A 03 4A 02 4F 06 C2 09 02 00 02 00 62 00 7E 04 02 08 02 10 02 14 FE 17 02 14 02 0C 02 00 C2 00 1A 01 2A 02 2A 02 2A 02 2E 03 C2 01 02 00 FE 03 02 00 00 00 00 00 00 04 00 02 00 00 00 00 00 00 00 00 00 00 00 00 00 00 02 00 12 00 72 00 92 00 92 00 92 00 42 00 FE 03 02 00 02 00 72 02 8A 01 8A 01 8A 00 FE 03 12 00 8A 00 8B 00 72 00 02 00 02 00 FF 03 02 00 02 00 7E 04 82 08 82 10 82 14 C2 14 FE 17 02 0C 02 00 32 00 62 00 A2 01 3E 01 02 02 02 00 C2 00 FE 00 42 00 42 00 42 00 42 00 FE 03 02 00 00 00 00 00 00 04 00 02 00 00 00 00 00 00 00 00 00 00 00 00 00 00 02 00 32 00 72 00 12 00 12 00 12 00 FE 03 02 00 02 00 FE 03 02 00 02 00 62 00 7E 00 02 00 02 00 02 00 FE 03 02 00 02 00 FE 03 02 00 02 00 32 00 62 00 A2 01 3E 01 02 02 02 00 FE 03 02 00 02 00 C2 00 FE 00 42 00 42 00 42 00 42 00 FE 03 02 00 00 00 00 00 00 00 00 00 00 00 00 00 02 00 72 00 8A 00 8A 00 8A 00 FF 03 12 00 8A 00 CA 00 72 00 02 00 00 00 00 00 00 00 00 00 02 00 C2 00 FE 00 42 00 42 00 42 00 42 00 FE 03 02 00 02 00 FE 03 02 00 00 00 0C 00 D2 00 32 01 1E 01 62 01 D6 00 8A 00 82 00 82 00 42 00 FE 03 02 00 02 00 C2 00 FE 00 42 00 42 00 42 00 42 00 FE 03 02 00 00 00 00 00 00 00 00 00 02 00 02 00 62 00 E2 00 3E 01 22 02 22 00 22 00 FF 03 02 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 AE C8`;

// PacketEngine Generated FDB (from user)
const generatedHex = `AA CC 04 9D 01 02 80 01 00 03 00 00 03 01 00 08 32 38 31 00 0F 00 00 08 45 43 49 4C 20 2D 20 52 61 6D 70 61 6C 6C 79 00 00 00 25 00 00 08 56 69 61 20 4B 75 73 68 61 69 67 75 64 61 2C 20 43 68 61 6B 72 69 70 75 72 61 6D 2C 20 4E 61 67 61 61 72 61 6D 0E 00 03 01 00 08 32 38 31 00 00 00 00 02 30 00 00 08 00 00 00 00 00 00 00 00 08 00 88 07 C8 18 48 10 48 10 88 98 F8 FF 88 81 48 00 48 30 48 18 88 0F 08 00 08 00 08 00 08 04 78 0E 88 0C 88 0C 08 1E 18 13 F8 21 08 40 08 00 F8 7F 08 00 08 00 08 00 08 00 F8 7F 08 00 08 00 C8 01 48 72 48 62 48 C2 4B E2 7C 3C 08 00 08 00 08 00 08 01 08 07 F8 07 08 00 08 00 08 00 08 80 F8 FF 08 80 08 00 08 0C 08 18 C8 31 48 62 48 42 48 42 48 42 78 62 08 3C 08 00 08 00 08 00 F8 7F 08 00 08 00 00 00 00 00 00 C0 00 00 00 00 00 00 00 00 00 00 00 00 88 00 88 00 88 0F 88 11 88 10 88 10 08 10 08 08 F8 7F 08 00 08 00 08 00 88 07 C8 6C 48 38 48 18 88 0C F8 7F 88 00 48 00 48 10 4B 1C 8C 07 08 00 08 00 08 00 09 00 FE 7F 08 00 08 00 F8 07 08 0C 08 08 08 08 08 08 08 08 8C F8 FF 08 80 08 00 08 00 08 01 08 07 08 0E 18 1B F8 21 08 40 08 00 08 00 08 02 08 0E F8 0F 08 02 08 02 08 02 08 02 F8 7F 08 00 08 00 00 00 00 00 00 C0 00 00 00 00 00 00 00 00 00 00 00 00 00 00 08 00 08 03 08 07 08 01 08 01 08 01 08 01 F8 7F 08 00 08 00 08 00 08 00 F8 7F 08 00 08 00 08 01 08 07 F8 07 08 00 08 00 08 00 08 00 F8 7F 08 00 08 00 08 00 F8 7F 08 00 08 00 08 01 08 07 08 0E 18 1B F8 21 08 40 08 00 08 00 08 00 F8 7F 08 00 08 00 08 02 08 0E F8 0F 08 02 08 02 08 02 08 02 F8 7F 08 00 08 00 00 00 00 00 00 00 00 00 00 00 08 00 88 07 C8 18 48 10 48 10 8B 18 FC 7F 88 01 48 00 48 30 48 18 88 0F 08 00 08 00 00 00 00 00 00 00 00 00 00 08 00 08 02 08 0E F8 0F 08 02 08 02 08 02 08 02 F8 7F 08 00 08 00 08 00 08 00 F8 7F 08 00 08 00 70 00 88 0E 88 11 B8 11 00 10 08 18 08 0F B8 0D 68 08 08 08 08 08 08 04 F8 7F 08 00 00 00 08 00 08 02 08 0E F8 0F 08 02 08 02 02 08 02 08 02 F8 7F 08 00 08 00 00 00 00 00 00 00 00 00 08 00 88 03 08 06 18 0E F8 33 08 22 08 42 08 02 0B 02 FC 7F 08 00 08 00 0E 00 03 01 00 08 32 38 31 00 00 00 00 01 E2 00 00 08 00 00 00 00 00 00 27 00 44 00 48 00 48 00 48 00 33 00 1C 00 20 00 40 00 40 00 63 00 3C 00 00 00 00 00 00 00 30 00 48 00 48 00 30 00 20 00 40 00 40 00 61 00 3E 00 60 00 47 00 04 00 07 00 00 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 60 00 40 00 41 00 3E 00 30 00 40 00 41 00 63 00 3C 00 00 00 00 00 00 00 7E 00 01 00 00 00 00 00 41 00 3E 00 20 00 40 00 40 00 63 00 3C 00 00 00 03 00 04 00 04 00 03 00 00 00 00 00 3C 00 63 00 41 00 40 00 20 00 20 00 40 00 5D 00 57 00 3C 00 00 00 80 00 40 00 00 00 00 00 00 00 00 00 00 00 00 00 02 00 3A 00 46 00 40 00 40 00 20 00 20 00 40 00 41 00 62 00 3C 00 00 00 00 00 00 00 FF 00 00 01 00 03 00 02 63 02 44 02 44 00 48 00 39 00 00 00 00 00 30 00 48 00 48 00 30 00 20 01 40 02 40 02 63 02 3D 02 86 01 F8 00 00 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 00 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 00 00 00 00 80 00 40 00 00 00 00 00 00 00 00 00 00 00 00 00 38 00 44 00 04 00 08 00 30 00 40 00 41 00 62 00 3C 00 00 00 03 00 04 00 04 00 03 00 00 00 7E 00 01 00 00 00 00 00 41 00 3E 00 00 00 03 00 04 00 04 00 03 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 00 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 30 00 48 00 48 00 30 00 20 00 40 00 41 00 62 00 3C 00 00 00 1E 00 21 00 40 00 40 00 40 00 40 00 21 00 1E 00 60 00 40 00 41 00 3E 00 30 00 40 00 41 00 63 00 3C 00 00 00 03 00 04 00 04 00 03 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 C0 9A`;

function hexToBuffer(hexStr) {
  const bytes = hexStr.trim().split(/\s+/).map(b => parseInt(b, 16));
  return Buffer.from(bytes);
}

const original = hexToBuffer(originalHex);
const generated = hexToBuffer(generatedHex);

console.log('='.repeat(70));
console.log('FDB BYTE-BY-BYTE COMPARISON');
console.log('='.repeat(70));
console.log(`Original length:  ${original.length} bytes`);
console.log(`Generated length: ${generated.length} bytes`);
console.log(`Length difference: ${generated.length - original.length} bytes`);
console.log('');

// Parse and compare headers
console.log('--- HEADER COMPARISON ---');
const headerFields = [
  [0, 'Header Byte 1', 'hex'],
  [1, 'Header Byte 2', 'hex'],
  [2, 'Packet Length (LSB)', 'hex'],
  [3, 'Packet Length (MSB)', 'hex'],
  [4, 'Source Address', 'hex'],
  [5, 'Destination Address', 'hex'],
  [6, 'FC (Function Code)', 'hex'],
  [7, 'data_save', 'dec'],
  [8, 'data_bitmap', 'dec'],
  [9, 'language_count', 'dec'],
];

for (const [offset, name, fmt] of headerFields) {
  const orig = original[offset];
  const gen = generated[offset];
  const match = orig === gen ? '✓' : '✗ DIFF';
  const display = fmt === 'hex' ? (v => '0x' + v.toString(16).padStart(2, '0')) : (v => v.toString());
  console.log(`  [${offset.toString().padStart(2)}] ${name.padEnd(22)}: orig=${display(orig)}  gen=${display(gen)}  ${match}`);
}
console.log('');

// Parse language blocks
function parseLangBlock(buffer, startOffset, langIndex, langName) {
  let offset = startOffset;
  const type = buffer[offset++];
  console.log(`  Language ${langIndex} (${langName}): type=0x${type.toString(16).padStart(2, '0')}`);
  
  const sections = ['Route Number', 'Source Station', 'Destination', 'Via Stations'];
  const blocks = [];
  
  for (const section of sections) {
    const lenOffset = offset;
    const len = (buffer[offset] << 8) | buffer[offset + 1];
    
    if (len > 0) {
      const font = buffer[offset + 2];
      const pos = buffer[offset + 3];
      const speed = buffer[offset + 4];
      const data = buffer.slice(offset + 5, offset + 5 + len);
      const isAscii = [...data].every(b => b === 0 || (b >= 0x20 && b <= 0x7E));
      const preview = isAscii ? data.toString('ascii').substring(0, 35) : `(bitmap, ${len} bytes)`;
      blocks.push({ section, len, font, pos, speed, isAscii, preview, lenOffset });
      console.log(`    ${section.padEnd(18)}: len=${len.toString().padStart(4)} font=${font} pos=${pos} speed=${speed} ${preview.substring(0, 40)}`);
      offset += 5 + len;
    } else {
      blocks.push({ section, len: 0, font: null, pos: null, speed: null, isAscii: true, preview: '(empty)', lenOffset });
      console.log(`    ${section.padEnd(18)}: EMPTY`);
      offset += 2;
    }
  }
  
  return { type, blocks, endOffset: offset, blockStart: startOffset };
}

console.log('--- ORIGINAL PACKET STRUCTURE ---');
{
  let offset = 10;
  const langNames = ['English', 'Reg1', 'Reg2'];
  const langCount = original[9];
  for (let i = 0; i < langCount; i++) {
    const block = parseLangBlock(original, offset, i, langNames[i]);
    offset = block.endOffset;
  }
  console.log(`  After all lang blocks: offset=${offset}`);
  console.log(`  Remaining bytes to end: ${original.length - offset}`);
  console.log(`  Last 2 bytes (checksum): 0x${original[original.length-2].toString(16).padStart(2,'0')} 0x${original[original.length-1].toString(16).padStart(2,'0')}`);
}

console.log('');
console.log('--- GENERATED PACKET STRUCTURE ---');
{
  let offset = 10;
  const langNames = ['English', 'Reg1', 'Reg2'];
  const langCount = generated[9];
  for (let i = 0; i < langCount; i++) {
    const block = parseLangBlock(generated, offset, i, langNames[i]);
    offset = block.endOffset;
  }
  console.log(`  After all lang blocks: offset=${offset}`);
  console.log(`  Remaining bytes to end: ${generated.length - offset}`);
  console.log(`  Last 2 bytes (checksum): 0x${generated[generated.length-2].toString(16).padStart(2,'0')} 0x${generated[generated.length-1].toString(16).padStart(2,'0')}`);
}

console.log('');
console.log('--- BYTE-BY-BYTE DIFFERENCES ---');
const minLen = Math.min(original.length, generated.length);
const diffs = [];
for (let i = 0; i < minLen; i++) {
  if (original[i] !== generated[i]) {
    diffs.push({ offset: i, orig: original[i], gen: generated[i] });
  }
}
console.log(`Total differences in first ${minLen} bytes: ${diffs.length}`);

// Group consecutive differences
let groups2 = [];
if (diffs.length > 0) {
  let g = { start: diffs[0].offset, end: diffs[0].offset, count: 1, diffs: [diffs[0]] };
  for (let i = 1; i < diffs.length; i++) {
    if (diffs[i].offset <= g.end + 1) {
      g.end = diffs[i].offset;
      g.count++;
      g.diffs.push(diffs[i]);
    } else {
      groups2.push(g);
      g = { start: diffs[i].offset, end: diffs[i].offset, count: 1, diffs: [diffs[i]] };
    }
  }
  groups2.push(g);
}

console.log(`\nDifference groups: ${groups2.length}`);
for (const g of groups2) {
  const isSingle = g.count === 1;
  if (isSingle) {
    const d = g.diffs[0];
    console.log(`  Offset 0x${d.offset.toString(16).padStart(4)} (${d.offset}): orig=0x${d.orig.toString(16).padStart(2,'0')} gen=0x${d.gen.toString(16).padStart(2,'0')}`);
  } else {
    console.log(`  Offset 0x${g.start.toString(16).padStart(4)}-${g.end.toString(16).padStart(4)} (${g.start}-${g.end}): ${g.count} byte diff`);
    if (g.count <= 10) {
      for (const d of g.diffs) {
        console.log(`    [${d.offset}]: 0x${d.orig.toString(16).padStart(2,'0')} -> 0x${d.gen.toString(16).padStart(2,'0')}`);
      }
    }
  }
}

console.log('');
console.log('--- REG1 BITMAP DATA COMPARISON ---');
console.log('Original Reg1 route bitmap (first 20 bytes):');
console.log('  ' + original.slice(95, 115).toString('hex').match(/.{1,40}/g).join('\n  '));
console.log('Generated Reg1 route bitmap (first 20 bytes):');
console.log('  ' + generated.slice(95, 115).toString('hex').match(/.{1,40}/g).join('\n  '));

console.log('');
console.log('=== SUMMARY ===');
console.log(`File sizes: original=${original.length} gen=${generated.length}`);
console.log(`Total byte differences: ${diffs.length}`);
console.log(`Difference groups: ${groups2.length}`);
console.log(`Checksum: original=0x${original[original.length-2].toString(16).padStart(2,'0')}${original[original.length-1].toString(16).padStart(2,'0')} gen=0x${generated[generated.length-2].toString(16).padStart(2,'0')}${generated[generated.length-1].toString(16).padStart(2,'0')}`);