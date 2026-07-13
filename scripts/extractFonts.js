/**
 * Extracts font bitmap data from clsDisplayFont.cs and generates fontBitmaps.js
 * Usage: node scripts/extractFonts.js
 */

const fs = require('fs');
const path = require('path');

const srcFile = path.resolve(__dirname, '../../Nividh_sw/clsDisplayFont.cs');
const outFiles = [
  path.resolve(__dirname, '../frontend/src/utils/fontBitmaps.js'),
  path.resolve(__dirname, '../backend/src/utils/fontBitmaps.js'),
];

const content = fs.readFileSync(srcFile, 'utf8');
const lines = content.split('\n');

// Map of font type constants to their C# array names
// isFull: true = 2 bytes per column (top+bottom), false = 1 byte per column
const FONT_MAP = [
  { type: 0,  name: 'FONT_16_REGULAR',           width: 'Font_16Bit_Reg_Full_width',     data: 'Font_16Bit_Reg_Full',     isFull: true },
  { type: 1,  name: 'FONT_16_BOLD',              width: 'Font_16Bit_Bold_Full_width',    data: 'Font_16Bit_Bold_Full',    isFull: true },
  { type: 2,  name: 'FONT_8_REGULAR',            width: 'Font_8Bit_Reg_Half_width',      data: 'Font_8Bit_Reg_Half',      isFull: false },
  { type: 3,  name: 'FONT_8_BOLD',               width: 'Font_8Bit_Bold_Half_width',     data: 'Font_8Bit_Bold_Half',     isFull: false },
  { type: 4,  name: 'FONT_8_REGULAR_FULL',       width: 'Font_8Bit_Reg_Full_width',      data: 'Font_8Bit_Reg_Full',      isFull: true },
  { type: 5,  name: 'FONT_8_BOLD_FULL',          width: 'Font_8Bit_Bold_Full_width',     data: 'Font_8Bit_Bold_Full',     isFull: true },
  { type: 6,  name: 'FONT_9_REGULAR_FULL',       width: 'Font_9Bit_Reg_Full_width',      data: 'Font_9Bit_Reg_Full',      isFull: true },
  { type: 7,  name: 'FONT_9_BOLD_FULL',          width: 'Font_9Bit_Bold_Full_width',     data: 'Font_9Bit_Bold_Full',     isFull: true },
  { type: 8,  name: 'FONT_10_REGULAR_FULL',      width: 'Font_10Bit_Reg_Full_width',     data: 'Font_10Bit_Reg_Full',     isFull: true },
  { type: 9,  name: 'FONT_10_BOLD_FULL',         width: 'Font_10Bit_Bold_Full_width',    data: 'Font_10Bit_Bold_Full',    isFull: true },
  { type: 10, name: 'FONT_11_REGULAR_FULL',      width: 'Font_11Bit_Reg_Full_width',     data: 'Font_11Bit_Reg_Full',     isFull: true },
  { type: 11, name: 'FONT_11_BOLD_FULL',         width: 'Font_11Bit_Bold_Full_width',    data: 'Font_11Bit_Bold_Full',    isFull: true },
  { type: 12, name: 'FONT_12_REGULAR_FULL',      width: 'Font_12Bit_Reg_Full_width',     data: 'Font_12Bit_Reg_Full',     isFull: true },
  { type: 13, name: 'FONT_12_BOLD_FULL',         width: 'Font_12Bit_Bold_Full_width',    data: 'Font_12Bit_Bold_Full',    isFull: true },
  { type: 14, name: 'FONT_13_REGULAR_FULL',      width: 'Font_13Bit_Reg_Full_width',     data: 'Font_13Bit_Reg_Full',     isFull: true },
  { type: 15, name: 'FONT_13_BOLD_FULL',         width: 'Font_13Bit_Bold_Full_width',    data: 'Font_13Bit_Bold_Full',    isFull: true },
  { type: 16, name: 'FONT_14_REGULAR_FULL',      width: 'Font_14Bit_Reg_Full_width',     data: 'Font_14Bit_Reg_Full',     isFull: true },
  { type: 17, name: 'FONT_14_BOLD_FULL',         width: 'Font_14Bit_Bold_Full_width',    data: 'Font_14Bit_Bold_Full',    isFull: true },
];

/**
 * Extract a byte array by scanning lines.
 * Finds the exact array declaration: "byte[] ArrayName = {"
 * Collects hex bytes until "};", skipping comment-only lines.
 */
function extractArray(lines, arrayName) {
  const bytes = [];
  let found = false;
  let startLine = -1;

  for (let i = 0; i < lines.length; i++) {
    if (!found) {
      // Match exact array declaration: "byte[] ArrayName = {"
      const trimmed = lines[i].trim();
      const pattern = `byte\\[\\]\\s+${arrayName}\\s*=\\s*\\{`;
      if (new RegExp(pattern).test(trimmed)) {
        found = true;
        startLine = i + 1;
        const hexMatches = trimmed.matchAll(/0x([0-9A-Fa-f]{2})/g);
        for (const m of hexMatches) {
          bytes.push(parseInt(m[1], 16));
        }
      }
      continue;
    }

    // End of array
    const trimmed = lines[i].trim();
    if (trimmed === '};') {
      if (bytes.length > 200) {
        console.log(`  DEBUG: Found ${arrayName} at line ${startLine}, ending at line ${i + 1}, ${bytes.length} bytes`);
      }
      break;
    }

    const lineContent = trimmed.replace(/\s*\/\/.*$/, '');
    const hexMatches = lineContent.matchAll(/0x([0-9A-Fa-f]{2})/g);
    for (const m of hexMatches) {
      bytes.push(parseInt(m[1], 16));
    }
  }

  return found ? bytes : null;
}

console.log('Extracting font data from clsDisplayFont.cs...\n');

// First, extract all arrays
const extracted = {};
for (const font of FONT_MAP) {
  console.log(`Extracting ${font.name}...`);
  const widthArr = extractArray(lines, font.width);
  const dataArr = extractArray(lines, font.data);
  if (widthArr && dataArr) {
    extracted[font.type] = {
      name: font.name,
      width: widthArr,
      data: dataArr,
      widthLen: widthArr.length,
      dataLen: dataArr.length,
      isFull: font.isFull,
    };
    console.log(`  Width: ${widthArr.length} entries, Data: ${dataArr.length} bytes`);
  } else {
    console.error(`  FAILED! width: ${widthArr ? widthArr.length : 'null'}, data: ${dataArr ? dataArr.length : 'null'}`);
  }
}

// Now generate the JS output
let jsLines = [];
jsLines.push('/**');
jsLines.push(' * Font Bitmap Data - Auto-extracted from clsDisplayFont.cs');
jsLines.push(' * DO NOT EDIT MANUALLY - run: node scripts/extractFonts.js');
jsLines.push(' */');
jsLines.push('');

for (const font of FONT_MAP) {
  const info = extracted[font.type];
  if (!info) {
    console.error(`Skipping ${font.name} - data not extracted`);
    continue;
  }

  // Validate: width arrays should have 96 entries (ASCII 32-127)
  if (info.width.length !== 96) {
    console.error(`  WARNING: ${font.name} has ${info.width.length} width entries (expected 96) - TRUNCATING`);
    // This shouldn't happen with correct extraction, but handle gracefully
    info.width = info.width.slice(0, 96);
  }

  // Build precomputed offsets
  // For "Full" fonts, each column = 2 bytes (top+bottom). For "Half" fonts, 1 byte per column.
  // This matches .NET behavior: width * 2 for Full, width for Half
  const bytesPerColumn = font.isFull ? 2 : 1;
  const offsets = [];
  let cumulative = 0;
  for (let i = 0; i < info.width.length; i++) {
    offsets.push(cumulative);
    cumulative += info.width[i] * bytesPerColumn;
  }

  const formatBytes = (arr) => {
    const chunkSize = 16;
    const lines = [];
    for (let i = 0; i < arr.length; i += chunkSize) {
      const chunk = arr.slice(i, i + chunkSize);
      lines.push('    ' + chunk.map(b => '0x' + b.toString(16).padStart(2, '0')).join(', '));
    }
    return '[' + lines.join(',\n') + ']';
  };

  jsLines.push(`// ${font.name} (type ${font.type})`);
  jsLines.push(`const ${font.name}_width = ${formatBytes(info.width)};`);
  jsLines.push(`const ${font.name}_offsets = ${formatBytes(offsets)};`);
  jsLines.push(`const ${font.name}_data = ${formatBytes(info.data)};`);
  jsLines.push('');
}

// Module exports
jsLines.push('/**');
jsLines.push(' * Font lookup tables organized by font type.');
jsLines.push(' */');
jsLines.push('export const FONT_TABLES = {');

for (const font of FONT_MAP) {
  if (extracted[font.type]) {
    const info = extracted[font.type];
    const bytesPerColumn = info.isFull ? 2 : 1;
    jsLines.push(`  ${font.type}: {`);
    jsLines.push(`    name: '${font.name}',`);
    jsLines.push(`    width: ${font.name}_width,`);
    jsLines.push(`    offsets: ${font.name}_offsets,`);
    jsLines.push(`    data: ${font.name}_data,`);
    jsLines.push(`    bytesPerColumn: ${bytesPerColumn},`);
    jsLines.push('  },');
  }
}

jsLines.push('};');
jsLines.push('');
jsLines.push('/**');
jsLines.push(' * Get bitmap data for a single ASCII character using font table lookup.');
jsLines.push(' * Matches .NET get_bit_eng_bit_array behavior.');
jsLines.push(' * @param {number} charCode - ASCII character code (32-127)');
jsLines.push(' * @param {number} fontType - Font type constant (0-17)');
jsLines.push(' * @returns {Uint8Array|null} Bitmap bytes for the character');
jsLines.push(' */');
jsLines.push('export function getCharBitmap(charCode, fontType) {');
jsLines.push('  if (charCode < 32 || charCode > 127) return null;');
jsLines.push('  const table = FONT_TABLES[fontType];');
jsLines.push('  if (!table) return null;');
jsLines.push('  const idx = charCode - 32;');
jsLines.push('  const width = table.width[idx];');
jsLines.push('  const offset = table.offsets[idx];');
jsLines.push('  const bpc = table.bytesPerColumn || 1;');
jsLines.push('  const result = new Uint8Array(width * bpc);');
jsLines.push('  const src = table.data;');
jsLines.push('  for (let i = 0; i < width * bpc; i++) {');
jsLines.push('    result[i] = src[offset + i];');
jsLines.push('  }');
jsLines.push('  return result;');
jsLines.push('}');
jsLines.push('');
jsLines.push('/**');
jsLines.push(' * Get the width (in bytes) of a character for a given font.');
jsLines.push(' * @param {number} charCode - ASCII character code');
jsLines.push(' * @param {number} fontType - Font type constant');
jsLines.push(' * @returns {number} Width in bytes');
jsLines.push(' */');
jsLines.push('export function getCharWidth(charCode, fontType) {');
jsLines.push('  if (charCode < 32 || charCode > 127) return 0;');
jsLines.push('  const table = FONT_TABLES[fontType];');
jsLines.push('  if (!table) return 0;');
jsLines.push('  return table.width[charCode - 32];');
jsLines.push('}');

const output = jsLines.join('\n') + '\n';
for (const out of outFiles) {
  fs.writeFileSync(out, output, 'utf8');
  console.log(`\nGenerated: ${out}`);
}
console.log(`File size: ${(output.length / 1024).toFixed(1)} KB`);
console.log(`Fonts extracted: ${Object.keys(extracted).length}/${FONT_MAP.length}`);