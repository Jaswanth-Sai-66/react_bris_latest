import fs from 'fs';

const content = fs.readFileSync('src/utils/fontBitmaps.js', 'utf8');
const lines = content.split('\n');
const arrays = [];
let current = null;

for (const line of lines) {
  const trimmed = line.trim();
  if (!current && trimmed.match(/^const\s+\w+\s*=\s*\[/)) {
    const match = trimmed.match(/^const\s+(\w+)/);
    current = { name: match[1], values: [] };
    const hexMatches = trimmed.match(/0x[0-9a-fA-F]+/g);
    if (hexMatches) current.values.push(...hexMatches.map(v => parseInt(v, 16)));
  } else if (current) {
    const hexMatches = trimmed.match(/0x[0-9a-fA-F]+/g);
    if (hexMatches) current.values.push(...hexMatches.map(v => parseInt(v, 16)));
    if (/\];?\s*$/.test(trimmed)) {
      arrays.push(current);
      current = null;
    }
  }
}

let output = '// Auto-generated from fontBitmaps.js\n\nnamespace BrisPacketEngine.Data\n{\n    public static class FontBitmaps\n    {\n';
for (const arr of arrays) {
  const isOffsets = arr.name.includes('_offsets');
  const hasLarge = arr.values.some(v => v > 255);
  const csType = (isOffsets || hasLarge) ? 'ushort[]' : 'byte[]';
  output += '\n        public static readonly ' + csType + ' ' + arr.name + ' = {\n';
  const chunks = [];
  for (let i = 0; i < arr.values.length; i += 16) {
    const chunk = arr.values.slice(i, i + 16);
    const formatted = chunk.map(v => {
      if (v > 255) return '0x' + v.toString(16).toUpperCase().padStart(4, '0');
      return '0x' + v.toString(16).toUpperCase().padStart(2, '0');
    });
    chunks.push('            ' + formatted.join(', '));
  }
  output += chunks.join(',\n') + '\n        };\n';
}
output += '\n    }\n}\n';

fs.writeFileSync('BrisPacketEngine/Data/FontBitmaps.cs', output);
console.log('Found ' + arrays.length + ' arrays, generated ' + output.length + ' bytes');