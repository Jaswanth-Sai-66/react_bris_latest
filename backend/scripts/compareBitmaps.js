/**
 * Bitmap Block Comparison Script
 * 
 * Compares ONLY bitmap blocks between:
 * - Reference: Original .NET output (old engine)
 * - Test: BrisPacketEngine (.NET core) output
 * 
 * Usage: node scripts/compareBitmaps.js [route_name]
 * 
 * If bitmap bytes match -> bitmap generation is correct
 * If they differ -> need to fix FontBitmapService.cs
 */

import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');
const REF_DIR = 'C:/Users/csmsm/OneDrive/Desktop/original bris';
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'debug_packets');
const PACKET_ENGINE_URL = process.env.PACKET_ENGINE_URL || 'http://localhost:5155';

/**
 * Parse an FDB/SDB/RDB file and extract all sections with their bitmap data.
 */
function parsePacket(buf) {
  const sections = [];
  let off = 10;
  const pktLen = (buf[2] << 8) | buf[3];
  let langIdx = 0;

  while (off < pktLen && off < buf.length) {
    const typeByte = buf[off];
    off++;
    const langBlock = { langIdx, typeByte, sections: [] };

    for (let sec = 0; sec < 4; sec++) {
      const secNames = ['route', 'source', 'destination', 'via'];
      const len = (buf[off] << 8) | buf[off + 1];
      off += 2;

      if (len > 0) {
        const font = buf[off], pos = buf[off + 1], speed = buf[off + 2];
        off += 3;
        const payload = buf.slice(off, off + len);
        off += len;
        const isBitmap = !payload.every(b => b < 128);
        langBlock.sections.push({ name: secNames[sec], len, font, pos, speed, isBitmap, payload });
      }
    }
    sections.push(langBlock);
    langIdx++;
  }
  return sections;
}

/**
 * Extract bitmap blocks from a parsed packet.
 */
function extractBitmapBlocks(parsed) {
  const bitmaps = [];
  for (const lang of parsed) {
    for (const sec of lang.sections) {
      if (sec.isBitmap) {
        bitmaps.push({
          langType: '0x' + lang.typeByte.toString(16).padStart(2, '0'),
          section: sec.name, langIdx: lang.langIdx,
          len: sec.len, font: sec.font, pos: sec.pos, speed: sec.speed,
          payload: sec.payload,
        });
      }
    }
  }
  return bitmaps;
}

/**
 * Generate fresh packets from BrisPacketEngine.
 */
async function generateTestPackets(prisma, routeName) {
  const route = await prisma.routeDetail.findUnique({ where: { RouteName: routeName } });
  if (!route) throw new Error(`Route ${routeName} not found`);

  // Find group that contains this route
  const groups = await prisma.groupDetail.findMany();
  const group = groups.find(g => g.RouteNames && g.RouteNames.split(',').map(s => s.trim()).includes(routeName));
  if (!group) throw new Error(`No group found for route ${routeName}`);
  const groupId = group.GroupName;

  const frontSettings = await prisma.frontDisplayBoard.findFirst({ where: { GroupId: groupId } });
  const sideSettings = await prisma.sideDisplayBoard.findFirst({ where: { GroupId: groupId } });
  const rearSettings = await prisma.rearDisplayBoard.findFirst({ where: { GroupId: groupId } });
  const stops = (await prisma.stopDetail.findMany({})).map(s => ({
    StopName: s.StopName, Reg1StopName: s.Reg1StopName || '',
    Reg2StopName: s.Reg2StopName || '', FileName: '',
  }));

  const boardSettings = {
    Front: frontSettings ? {
      DataSave: frontSettings.DataSave || false,
      ChkEnglish: frontSettings.chkEnglish !== false,
      ChkReg1: frontSettings.chkReg1 === true,
      ChkReg2: frontSettings.chkReg2 === true,
      RouteFont: frontSettings.RouteFont ?? 1, RoutePos: frontSettings.RoutePos ?? 8, RouteSpeed: frontSettings.RouteSpeed ?? 8,
      SrcFont: frontSettings.SrcFont ?? 1, SrcPos: frontSettings.SrcPos ?? 0, SrcSpeed: frontSettings.SrcSpeed ?? 8,
      DesFont: frontSettings.DesFont ?? 1, DesPos: frontSettings.DesPos ?? 0, DesSpeed: frontSettings.DesSpeed ?? 8,
      ViaFont: frontSettings.ViaFont ?? 1, ViaPos: frontSettings.ViaPos ?? 9, ViaSpeed: frontSettings.ViaSpeed ?? 8,
    } : null,
    Side: sideSettings ? {
      ChkEnglish: sideSettings.chkEnglish !== false, ChkReg1: sideSettings.chkReg1 === true, ChkReg2: sideSettings.chkReg2 === true,
      RouteFont: sideSettings.RouteFont ?? 1, RoutePos: sideSettings.RoutePos ?? 8, RouteSpeed: sideSettings.RouteSpeed ?? 8,
      SrcFont: sideSettings.SrcFont ?? 1, SrcPos: sideSettings.SrcPos ?? 0, SrcSpeed: sideSettings.SrcSpeed ?? 8,
      DesFont: sideSettings.DesFont ?? 1, DesPos: sideSettings.DesPos ?? 0, DesSpeed: sideSettings.DesSpeed ?? 8,
      ViaFont: sideSettings.ViaFont ?? 1, ViaPos: sideSettings.ViaPos ?? 9, ViaSpeed: sideSettings.ViaSpeed ?? 8,
    } : null,
    Rear: rearSettings ? {
      ChkEnglish: rearSettings.chkEnglish !== false, ChkReg1: rearSettings.chkReg1 === true, ChkReg2: rearSettings.chkReg2 === true,
      RouteFont: rearSettings.RouteFont ?? 1, RoutePos: rearSettings.RoutePos ?? 8, RouteSpeed: rearSettings.RouteSpeed ?? 8,
      SrcFont: rearSettings.SrcFont ?? 1, SrcPos: rearSettings.SrcPos ?? 0, SrcSpeed: rearSettings.SrcSpeed ?? 8,
      DesFont: rearSettings.DesFont ?? 1, DesPos: rearSettings.DesPos ?? 0, DesSpeed: rearSettings.DesSpeed ?? 8,
      ViaFont: rearSettings.ViaFont ?? 1, ViaPos: rearSettings.ViaPos ?? 9, ViaSpeed: rearSettings.ViaSpeed ?? 8,
    } : null,
    Internal: null,
  };

  const bulkReq = {
    Routes: [{
      RouteName: route.RouteName, RouteNo: route.RouteNo || route.RouteName,
      SrcName: route.SrcName || '', DesName: route.DesName || '', ViaName: route.ViaName || '',
      Reg1SrcName: route.Reg1SrcName || '', Reg1DesName: route.Reg1DesName || '', Reg1ViaName: route.Reg1ViaName || '',
      Reg2SrcName: route.Reg2SrcName || '', Reg2DesName: route.Reg2DesName || '', Reg2ViaName: route.Reg2ViaName || '',
      DataSave: route.DataSave || false,
      SrcDesViaType: typeof route.SrcDesViaType === 'number' ? route.SrcDesViaType : 0,
    }],
    Stops: stops, BoardSettings: boardSettings,
  };

  console.log('[INFO] Sending to BrisPacketEngine...');
  const res = await axios.post(`${PACKET_ENGINE_URL}/api/packet/export`, bulkReq, { timeout: 60000 });
  const files = res.data.files || res.data.Files || [];
  const result = {};
  for (const f of files) {
    const name = f.Name || f.name;
    if (['.fdb', '.sdb', '.rdb'].includes(path.extname(name))) {
      result[path.extname(name)] = Buffer.from(f.Base64Data || f.base64Data, 'base64');
    }
  }
  for (const [ext, data] of Object.entries(result)) {
    fs.writeFileSync(path.join(OUTPUT_DIR, `${routeName}_test${ext}`), data);
    console.log(`[INFO] Saved ${routeName}_test${ext}: ${data.length} bytes`);
  }
  return result;
}

function hexDump(buf, maxBytes = 64) {
  const lines = [];
  const limit = Math.min(buf.length, maxBytes);
  for (let i = 0; i < limit; i += 16) {
    const chunk = buf.slice(i, i + 16);
    lines.push(`  ${i.toString(16).padStart(4, '0')}: ${Array.from(chunk).map(b => b.toString(16).padStart(2, '0')).join(' ')}`);
  }
  if (buf.length > maxBytes) lines.push(`  ... (${buf.length - maxBytes} more bytes)`);
  return lines.join('\n');
}

function compareBitmaps(ref, test) {
  const label = `Lang(${ref.langType})/${ref.section}`;
  if (ref.len !== test.len) return { label, match: false, reason: `Length: ref=${ref.len} vs test=${test.len}` };
  if (ref.font !== test.font) return { label, match: false, reason: `Font: ref=${ref.font} vs test=${test.font}` };
  const mismatches = [];
  const minLen = Math.min(ref.payload.length, test.payload.length);
  for (let i = 0; i < minLen; i++) {
    if (ref.payload[i] !== test.payload[i])
      mismatches.push({ offset: i, ref: ref.payload[i], test: test.payload[i] });
  }
  if (mismatches.length > 0) return {
    label, match: false, reason: `${mismatches.length} byte mismatch(es) in ${minLen} bytes`,
    mismatches: mismatches.slice(0, 10), refPayload: ref.payload, testPayload: test.payload,
  };
  return { label, match: true, reason: `All ${minLen} bytes match` };
}

async function main() {
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  const routeName = process.argv[2] || '281';

  console.log('='.repeat(70));
  console.log('BITMAP BLOCK COMPARISON: Original .NET vs BrisPacketEngine');
  console.log('='.repeat(70));
  console.log(`Route: ${routeName}\n`);

  let testFiles;
  try { testFiles = await generateTestPackets(prisma, routeName); }
  catch (err) {
    console.error('[ERROR] Failed:', err.message);
    if (err.response?.data) console.error(err.response.data);
    process.exit(1);
  }

  const refFiles = {};
  for (const ext of ['.fdb', '.sdb', '.rdb']) {
    const p = path.join(REF_DIR, `${routeName}${ext}`);
    if (fs.existsSync(p)) refFiles[ext] = fs.readFileSync(p);
  }

  let total = 0, matched = 0, mismatched = [];

  for (const ext of ['.fdb', '.sdb', '.rdb']) {
    const refBuf = refFiles[ext], testBuf = testFiles[ext];
    if (!refBuf || !testBuf) { console.log(`\n[SKIP] ${ext}: ${!refBuf ? 'No reference' : 'No test'}`); continue; }

    console.log(`\n--- ${ext.toUpperCase()} ---`);
    console.log(`  Reference: ${refBuf.length} bytes`);
    console.log(`  Test:      ${testBuf.length} bytes`);

    const refBitmaps = extractBitmapBlocks(parsePacket(refBuf));
    const testBitmaps = extractBitmapBlocks(parsePacket(testBuf));
    console.log(`  Ref bitmaps: ${refBitmaps.length} | Test bitmaps: ${testBitmaps.length}`);

    for (let i = 0; i < Math.max(refBitmaps.length, testBitmaps.length); i++) {
      total++;
      if (i >= refBitmaps.length) { mismatched.push({ label: `Extra test ${i}`, reason: `test=${testBitmaps[i]?.len}B` }); continue; }
      if (i >= testBitmaps.length) { mismatched.push({ label: `Missing test ${i}`, reason: `ref=${refBitmaps[i]?.len}B` }); continue; }

      const res = compareBitmaps(refBitmaps[i], testBitmaps[i]);
      if (res.match) {
        matched++;
        console.log(`  [${i}] ${res.label}: ${res.reason} ✓`);
      } else {
        mismatched.push(res);
        console.log(`  [${i}] ${res.label}: ${res.reason} ✗`);
        if (res.mismatches) {
          console.log(`    Mismatches:`);
          for (const m of res.mismatches.slice(0, 5))
            console.log(`      offset ${m.offset}: ref=0x${m.ref.toString(16).padStart(2,'0')} test=0x${m.test.toString(16).padStart(2,'0')}`);
        }
        if (res.refPayload) {
          console.log(`    Ref (${res.refPayload.length}B):`);
          console.log(hexDump(res.refPayload, 80));
          console.log(`    Test (${res.testPayload.length}B):`);
          console.log(hexDump(res.testPayload, 80));
        }
      }
    }
  }

  console.log('\n' + '='.repeat(70));
  console.log('SUMMARY');
  console.log('='.repeat(70));
  console.log(`Total: ${total} | Matched: ${matched} ✓ | Mismatched: ${mismatched.length} ✗`);

  if (mismatched.length === 0) {
    console.log('\n>>> BITMAP GENERATION IS CORRECT <<<');
    console.log('All bitmap blocks match. Leave bitmap generation alone.');
  } else {
    console.log('\n>>> BITMAP GENERATION HAS ISSUES <<<');
    for (const m of mismatched) console.log(`  - ${m.label}: ${m.reason}`);
  }

  await prisma.$disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });