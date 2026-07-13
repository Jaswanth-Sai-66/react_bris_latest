/**
 * Export Service
 * Generates route_db files for display board communication
 * Creates binary packet files (.fdb, .sdb, .rdb, .ids, .cur) and text manifests
 * Based on .NET BRIS implementation (frmEditGroup.cs, frmRouteConfig.cs)
 */

import { PrismaClient } from '@prisma/client';
import JSZip from 'jszip';
import {
  generateRoutePacket, 
  generateSloganPacket,
  generateCurPacket,
  PACKET_CONSTANTS,
} from '../utils/packetGenerator.js';
import { naturalSort } from '../utils/naturalSort.js';
import { logger } from '../utils/logger.js';
import { buildRouteLanguageArray } from '../utils/routePacketBuilder.js';
import { getSrcDesViaType, applySrcDesViaType } from '../utils/srcDesVia.js';
import packetEngineClient from './packetEngineClient.js';

const prisma = new PrismaClient();

// ============================== ==============
// MAIN EXPORT FUNCTION
// ============================================

/**
 * Generate complete route_db export as ZIP for a group
 * @param {string} groupId - Group ID
 * @param {object} options - Export options
 * @returns {Promise<{buffer: Buffer, fileName: string, fileCount: number}>}
 */
export async function generateGroupExport(groupId, options = {}) {
  console.log('===== EXPORT START =====');
  console.log('groupId:', groupId);
  console.log('options:', options);

  const { version } = options;
  const zip = new JSZip();
  const root = zip.folder('route_db');
  let fileCount = 0;
  let dotNetUsed = false; // Flag: true if .NET engine handled packet generation

  logger.info('Starting group export', { groupId, version });

  // Fetch group data (GroupDetail uses GroupName as primary key)
  const group = await prisma.groupDetail.findUnique({
    where: { GroupName: groupId },
  });

  if (!group) {
    throw new Error('Group not found');
  }

  // Fetch routes in group
  const routeNames = group.RouteNames
    ? group.RouteNames.split(',').map(r => r.trim()).filter(Boolean)
    : [];

  const routes = naturalSort(
    await prisma.routeDetail.findMany({
      where: {
        RouteName: { in: routeNames },
      },
    }),
    r => r.RouteName
  );

  // Fetch board settings (GroupId stores the group name string)
  const frontSettings = await prisma.frontDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });
  const sideSettings = await prisma.sideDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });
  const rearSettings = await prisma.rearDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });
  const internalSettings = await prisma.internalDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });

  // Create directory structure matching .NET BRIS:
  // route_db/route/ - Route packets (1249.fdb, 1249.sdb, 1249.rdb)
  // route_db/stopname/ - Stop subdirectories per station
  const routeFolder = root.folder('route');
  const stopFolder = root.folder('stopname');

  // Collect route-specific station names from GPS data (needed to filter stops for PacketEngine)
  const allGpsStops = await prisma.gpsDataInfo.findMany({
    where: { RouteName: { in: routeNames } },
    select: { StopName: true },
  });
  const routeStationNames = [
    ...new Set(allGpsStops.map(g => g.StopName.trim()).filter(Boolean)),
  ];
  const routeStationNamesLower = new Set(routeStationNames.map(n => n.toLowerCase()));

  // Build station lookup for regional language names (needed by buildRouteLanguageArray)
  // Fetch all stops then filter to only those in route's GPS data (avoids case-sensitive Prisma issues)
  const allStops = await prisma.stopDetail.findMany({});
  const routeStops = allStops.filter(s =>
    routeStationNamesLower.has(s.StopName.trim().toLowerCase())
  );
  const stationMapLookup = naturalSort(routeStops, s => s.StopName).map(s => ({
    StationName: s.StopName,
    Reg1StationName: s.Reg1StopName || '',
    Reg2StationName: s.Reg2StopName || '',
    fileName: generateStopFileName(s.StopName),
  }));

  // --- Try .NET engine for packet generation (with JS fallback) ---
  let bulkExportRequest = await buildBulkExportRequest(routes, stationMapLookup, group, frontSettings, sideSettings, rearSettings, internalSettings);

  // DIAGNOSTIC: dump the request payload for debugging .NET 400 errors
  console.log('===== BULK EXPORT REQUEST TO .NET ENGINE =====');
  console.log('Routes count:', bulkExportRequest.Routes?.length);
  console.log('BoardSettings.Front:', JSON.stringify(bulkExportRequest.BoardSettings?.Front)?.substring(0, 500));
  console.log('BoardSettings.Side:', JSON.stringify(bulkExportRequest.BoardSettings?.Side)?.substring(0, 500));
  console.log('BoardSettings.Rear:', JSON.stringify(bulkExportRequest.BoardSettings?.Rear)?.substring(0, 500));
  console.log('BoardSettings.Internal:', JSON.stringify(bulkExportRequest.BoardSettings?.Internal)?.substring(0, 500));
  console.log('Stops count:', bulkExportRequest.Stops?.length);
  console.log('Slogans count:', bulkExportRequest.Slogans?.length);
  console.log('==============================================');

  console.log('========================================');
  console.log('[EXPORT] Trying .NET packet engine...');
  console.log('[EXPORT] Routes:', bulkExportRequest.Routes.map(r => r.RouteName));
  console.log('[EXPORT] BoardSettings Front chkReg1:', bulkExportRequest.BoardSettings?.Front?.ChkReg1);
  console.log('[EXPORT] BoardSettings Front chkReg2:', bulkExportRequest.BoardSettings?.Front?.ChkReg2);
  console.log('[EXPORT] BoardSettings Side chkReg1:', bulkExportRequest.BoardSettings?.Side?.ChkReg1);
  console.log('[EXPORT] BoardSettings Side chkReg2:', bulkExportRequest.BoardSettings?.Side?.ChkReg2);
  console.log('========================================');

  let dotNetError = null;
  let jsFrontCount = 0, jsSideCount = 0, jsRearCount = 0;
  let jsStopCount = 0, jsSloganCount = 0;
  try {
    const dotNetResult = await packetEngineClient.generateBulkExport(bulkExportRequest);
    if (dotNetResult && dotNetResult.length > 0) {
      for (const f of dotNetResult) {
        root.file(f.name, Buffer.from(f.data, 'hex'));
        fileCount++;
      }
      dotNetUsed = true;
      logger.info('[Export] .NET engine generated packets', { fileCount: dotNetResult.length });
      console.log('[EXPORT] ✅ .NET PACKET ENGINE USED — generated', dotNetResult.length, 'packet files');
    } else {
      dotNetError = 'dotNetResult was null or empty';
      console.log('[EXPORT] ❌ .NET engine returned null/empty result — falling back to JS');
    }
  } catch (err) {
    dotNetError = err.message || String(err);
    logger.warn('[Export] .NET engine failed, falling back to JS:', dotNetError);
    console.log('[EXPORT] ❌ .NET engine THREW ERROR:', dotNetError, '— falling back to JS');
  }

  if (!dotNetUsed) {
    logger.info('[Export] Using JS fallback for packet generation');
    console.log('⚠️⚠️⚠️ EXPORT USING JS FALLBACK ⚠️⚠️⚠️');
    console.log('[EXPORT] .NET engine was NOT available. Reason:', (dotNetError || 'unknown'));
    console.log('[EXPORT] Check: Is .NET PacketEngine running on port 5155?');
    console.log('[EXPORT] Check .NET engine console for errors');
  } else {
    console.log('✅✅✅ EXPORT USING .NET PACKET ENGINE ✅✅✅');
  }

  // Generate route packets in route/ subdirectory (matches .NET: route_db/route/)
  // .NET: route_db/route/{RouteName}.fdb, route_db/route/{RouteName}.sdb, route_db/route/{RouteName}.rdb
  if (!dotNetUsed) {
  for (const route of routes) {
    const routeName = route.RouteName;

    // Apply SrcDesViaType per-route
    const srcDesViaType = getSrcDesViaType(route);
    const frontFields = applySrcDesViaType(route.SrcName || '', route.DesName || '', route.ViaName || '', srcDesViaType);
    const sideFields = frontFields;
    const rearFields = frontFields;

    // Front board (.fdb)
    const fdbPacket = generateRoutePacket({
      routeNo: route.RouteNo || routeName,
      sourceStn: frontFields.sourceStn,
      destStn: frontFields.destStn,
      viaStn: frontFields.viaStn,
      boardType: PACKET_CONSTANTS.FRONT_DB,
      dataBitmap: frontSettings?.chkReg1 === true || frontSettings?.chkReg2 === true,
      dataSave: route.DataSave ?? frontSettings?.DataSave ?? false,
      routeFont: frontSettings?.RouteFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      routePos: frontSettings?.RoutePos ?? PACKET_CONSTANTS.SCR_FULL,
      routeSpeed: frontSettings?.RouteSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      srcFont: frontSettings?.SrcFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      srcPos: frontSettings?.SrcPos ?? PACKET_CONSTANTS.SCR_FULL,
      srcSpeed: frontSettings?.SrcSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      desFont: frontSettings?.DesFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      desPos: frontSettings?.DesPos ?? PACKET_CONSTANTS.SCR_FULL,
      desSpeed: frontSettings?.DesSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      viaFont: frontSettings?.ViaFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      viaPos: frontSettings?.ViaPos ?? PACKET_CONSTANTS.SCR_FULL,
      viaSpeed: frontSettings?.ViaSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      languages: buildRouteLanguageArray(route, stationMapLookup, frontSettings),
    });
    // Write raw binary data (matches .NET BinaryWriter.Write(pkt_buf, 0, pkt_length))
    routeFolder.file(`${routeName}.fdb`, fdbPacket);
    fileCount++;
    jsFrontCount++;
    console.log(`[JS Export] Writing Front Display: route/${routeName}.fdb (${fdbPacket.length} bytes)`);

    // Side board (.sdb)
    const sdbPacket = generateRoutePacket({
      routeNo: route.RouteNo || routeName,
      sourceStn: sideFields.sourceStn,
      destStn: sideFields.destStn,
      viaStn: sideFields.viaStn,
      boardType: PACKET_CONSTANTS.SIDE_DB,
      dataBitmap: sideSettings?.chkReg1 === true || sideSettings?.chkReg2 === true,
      dataSave: route.DataSave ?? sideSettings?.DataSave ?? false,
      routeFont: sideSettings?.RouteFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      routePos: sideSettings?.RoutePos ?? PACKET_CONSTANTS.SCR_FULL,
      routeSpeed: sideSettings?.RouteSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      srcFont: sideSettings?.SrcFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      srcPos: sideSettings?.SrcPos ?? PACKET_CONSTANTS.SCR_FULL,
      srcSpeed: sideSettings?.SrcSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      desFont: sideSettings?.DesFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      desPos: sideSettings?.DesPos ?? PACKET_CONSTANTS.SCR_FULL,
      desSpeed: sideSettings?.DesSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      viaFont: sideSettings?.ViaFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      viaPos: sideSettings?.ViaPos ?? PACKET_CONSTANTS.SCR_FULL,
      viaSpeed: sideSettings?.ViaSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      languages: buildRouteLanguageArray(route, stationMapLookup, sideSettings),
    });
    // Write raw binary data (matches .NET BinaryWriter.Write(pkt_buf, 0, pkt_length))
    routeFolder.file(`${routeName}.sdb`, sdbPacket);
    fileCount++;
    jsSideCount++;
    console.log(`[JS Export] Writing Side Display: route/${routeName}.sdb (${sdbPacket.length} bytes)`);

    // Rear board (.rdb)
    const rdbPacket = generateRoutePacket({
      routeNo: route.RouteNo || routeName,
      sourceStn: rearFields.sourceStn,
      destStn: rearFields.destStn,
      viaStn: rearFields.viaStn,
      boardType: PACKET_CONSTANTS.REAR_DB,
      dataBitmap: rearSettings?.chkReg1 === true || rearSettings?.chkReg2 === true,
      dataSave: route.DataSave ?? rearSettings?.DataSave ?? false,
      routeFont: rearSettings?.RouteFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      routePos: rearSettings?.RoutePos ?? PACKET_CONSTANTS.SCR_FULL,
      routeSpeed: rearSettings?.RouteSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      srcFont: rearSettings?.SrcFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      srcPos: rearSettings?.SrcPos ?? PACKET_CONSTANTS.SCR_FULL,
      srcSpeed: rearSettings?.SrcSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      desFont: rearSettings?.DesFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      desPos: rearSettings?.DesPos ?? PACKET_CONSTANTS.SCR_FULL,
      desSpeed: rearSettings?.DesSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      viaFont: rearSettings?.ViaFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      viaPos: rearSettings?.ViaPos ?? PACKET_CONSTANTS.SCR_FULL,
      viaSpeed: rearSettings?.ViaSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      languages: buildRouteLanguageArray(route, stationMapLookup, rearSettings),
    });
    // Write raw binary data (matches .NET BinaryWriter.Write(pkt_buf, 0, pkt_length))
    routeFolder.file(`${routeName}.rdb`, rdbPacket);
    fileCount++;
    jsRearCount++;
    console.log(`[JS Export] Writing Rear Display: route/${routeName}.rdb (${rdbPacket.length} bytes)`);
  }
  console.log(`[JS Export] Writing Front Display: ${jsFrontCount} records`);
  console.log(`[JS Export] Writing Side Display: ${jsSideCount} records`);
  console.log(`[JS Export] Writing Rear Display: ${jsRearCount} records`);
  } // end if (!dotNetUsed) - route packets

  // Build station map with extra fields (Latitude, Longitude) for JS fallback stop packets & BDC
  // stationMapLookup is already GPS-filtered; just enrich with extra fields
  const stationMap = naturalSort(
    await prisma.stopDetail.findMany({
      where: { StopName: { in: stationMapLookup.map(s => s.StationName) } },
      select: { StopName: true, Reg1StopName: true, Reg2StopName: true, Latitude: true, Longitude: true },
    }),
    s => s.StopName
  ).map(s => {
    const lookup = stationMapLookup.find(l => l.StationName === s.StopName);
    return {
      StationName: s.StopName,
      Reg1StationName: s.Reg1StopName || '',
      Reg2StationName: s.Reg2StopName || '',
      Latitude: s.Latitude,
      Longitude: s.Longitude,
      fileName: lookup?.fileName || generateStopFileName(s.StopName),
    };
  });

  // Generate .bdc files per route (matches .NET fill_data_longitude_latitude) - FLAT, no folders
  const allStationNames = stationMap.map(s => s.StationName);
  const voiceFileMap = await buildVoiceFileMap(allStationNames);

  for (const route of routes) {
    const routeName = route.RouteName;
    const gpsStops = await prisma.gpsDataInfo.findMany({
      where: { RouteName: routeName },
      orderBy: { id: 'asc' },
    });
    const bdcContent = generateBdcContent(gpsStops, stationMap, voiceFileMap, frontSettings);
    // Only generate .bdc file if GPS announce stops exist (matches .NET: returns early if announce_cnt == 0)
    if (bdcContent) {
      root.file(`${routeName}.bdc`, bdcContent);
      fileCount++;
    }
  }


  // Generate stop name packets for all active stations (matches .NET: all stations in stopname folder)
  // .NET generates .cur/.nxt/.arr files for every station, not just GPS-announced stops
  if (!dotNetUsed) {
    const internalFont = internalSettings?.Line1Font || PACKET_CONSTANTS.FONT_8_REGULAR;
    const internalPos = internalSettings?.Line1Pos || PACKET_CONSTANTS.SCR_FULL;
    const internalSpeed = internalSettings?.Line1Speed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD;
    const engEnabled = internalSettings?.ChkLang1 !== false; // English enabled by default (matches .NET)
    const reg1Enabled = internalSettings?.ChkLang2 || false;
    const reg2Enabled = internalSettings?.ChkLang3 || false;
    const reg1Font = internalSettings?.Reg1Font ?? internalFont;
    const reg1Pos = internalSettings?.Reg1Pos ?? internalPos;
    const reg1Speed = internalSettings?.Reg1Speed ?? internalSpeed;
    const reg2Font = internalSettings?.Reg2Font ?? internalFont;
    const reg2Pos = internalSettings?.Reg2Pos ?? internalPos;
    const reg2Speed = internalSettings?.Reg2Speed ?? internalSpeed;

    for (const station of stationMap) {
    const reg1Name = station.Reg1StationName || '';
    const reg2Name = station.Reg2StationName || '';

    // .cur - Current stop (FLAT, no subfolder)
    const curPacket = generateCurPacket({
      stopName: station.StationName, nextStopName: '',
      reg1StopName: reg1Name, reg2StopName: reg2Name,
      engEnabled, reg1Enabled, reg2Enabled,
      fontType: internalFont, position: internalPos, scrollSpeed: internalSpeed,
      reg1FontType: reg1Font, reg1Position: reg1Pos, reg1ScrollSpeed: reg1Speed,
      reg2FontType: reg2Font, reg2Position: reg2Pos, reg2ScrollSpeed: reg2Speed,
    });
    root.file(`${station.fileName}.cur`, curPacket);
    fileCount++;
    jsStopCount++;
    console.log(`[JS Export] Writing Stop Display (CUR): ${station.fileName}.cur (${curPacket.length} bytes)`);

    // .nxt - Next stop (FLAT, no subfolder)
    const nxtPacket = generateCurPacket({
      stopName: station.StationName, nextStopName: '',
      reg1StopName: reg1Name, reg2StopName: reg2Name,
      engEnabled, reg1Enabled, reg2Enabled,
      fontType: internalFont, position: internalPos, scrollSpeed: internalSpeed,
      reg1FontType: reg1Font, reg1Position: reg1Pos, reg1ScrollSpeed: reg1Speed,
      reg2FontType: reg2Font, reg2Position: reg2Pos, reg2ScrollSpeed: reg2Speed,
    });
    root.file(`${station.fileName}.nxt`, nxtPacket);
    fileCount++;
    jsStopCount++;
    console.log(`[JS Export] Writing Stop Display (NXT): ${station.fileName}.nxt (${nxtPacket.length} bytes)`);

    // .arr - Arrival stop (FLAT, no subfolder)
    const arrPacket = generateCurPacket({
      stopName: 'Arriving Stop Is ' + station.StationName, nextStopName: '',
      reg1StopName: reg1Name, reg2StopName: reg2Name,
      engEnabled, reg1Enabled, reg2Enabled,
      fontType: internalFont, position: internalPos, scrollSpeed: internalSpeed,
      reg1FontType: reg1Font, reg1Position: reg1Pos, reg1ScrollSpeed: reg1Speed,
      reg2FontType: reg2Font, reg2Position: reg2Pos, reg2ScrollSpeed: reg2Speed,
    });
    root.file(`${station.fileName}.arr`, arrPacket);
    fileCount++;
    jsStopCount++;
    console.log(`[JS Export] Writing Stop Display (ARR): ${station.fileName}.arr (${arrPacket.length} bytes)`);
    }
  console.log(`[JS Export] Writing Stop Display: ${jsStopCount} records (CUR/NXT/ARR)`);
  } // end if (!dotNetUsed) - stop packets

  // Generate slogan packets (.ids) - FLAT, no folders
  if (!dotNetUsed) {
  const frontSloganIds = group.FrontSloganIds ? group.FrontSloganIds.split(',').map(s => s.trim()).filter(Boolean) : [];
  const sideSloganIds = group.SideSloganIds ? group.SideSloganIds.split(',').map(s => s.trim()).filter(Boolean) : [];
  const rearSloganIds = group.RearSloganIds ? group.RearSloganIds.split(',').map(s => s.trim()).filter(Boolean) : [];
  const internalSloganIds = group.InternalSloganIds ? group.InternalSloganIds.split(',').map(s => s.trim()).filter(Boolean) : [];
  const allSloganIds = [...new Set([...frontSloganIds, ...sideSloganIds, ...rearSloganIds, ...internalSloganIds])];

  if (allSloganIds.length > 0) {
    const slogans = naturalSort(
      await prisma.sloganInternalDetail.findMany({
        where: { SloganIDName: { in: allSloganIds } },
      }),
      s => s.SloganIDName
    );

    for (const slogan of slogans) {
      const settings = getSloganSettings(slogan.DisplayType, frontSettings, sideSettings, rearSettings, internalSettings);
      const idsPacket = generateSloganPacket({
        sloganText: slogan.SloganText || '',
        boardType: getSloganBoardType(slogan.DisplayType),
        dataSave: slogan.DataSave || false,
        fontType: settings.font,
        position: settings.position,
        scrollSpeed: settings.speed,
      });
      root.file(`${slogan.SloganIDName}.ids`, idsPacket);
      fileCount++;
      jsSloganCount++;
      console.log(`[JS Export] Writing Slogan Display: ${slogan.SloganIDName}.ids (${idsPacket.length} bytes)`);
    }
    console.log(`[JS Export] Writing Slogan Display: ${jsSloganCount} records`);
  }
  } // end if (!dotNetUsed) - slogan packets

  // Log JS fallback record count summary (visible only when JS fallback is used)
  if (!dotNetUsed) {
    console.log(`[JS Export] === RECORD COUNT SUMMARY ===`);
    console.log(`[JS Export] Front Display: ${jsFrontCount} records`);
    console.log(`[JS Export] Side Display: ${jsSideCount} records`);
    console.log(`[JS Export] Rear Display: ${jsRearCount} records`);
    console.log(`[JS Export] Stop Display: ${jsStopCount} records (CUR/NXT/ARR)`);
    console.log(`[JS Export] Slogan Display: ${jsSloganCount} records`);
    console.log(`[JS Export] Total display records: ${jsFrontCount + jsSideCount + jsRearCount + jsStopCount + jsSloganCount}`);
    console.log(`[JS Export] ==================================`);
  }

  // Generate text files matching .NET format - FLAT (no stopname/ subfolder)
  fileCount += await generateTextFiles(root, root, group, routes, stationMap, version);

  // Generate FILECOPY.LST (manifest) - includes all flat file names
  const manifestEntries = [];
  root.forEach((relativePath, file) => {
    if (!file.dir) {
      manifestEntries.push(relativePath);
    }
  });
  root.file('FILECOPY.LST', manifestEntries.join('\n'));
  fileCount++;

  // Generate ZIP buffer
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const fileName = `route_db_export_${group.GroupName || 'group'}_${new Date().toISOString().slice(0, 10)}.zip`;

  logger.info('Export completed', {
    groupId,
    fileName,
    fileCount,
  });

  return { buffer, fileName, fileCount };
}
// ============================================
// BDC FILE GENERATION (matches .NET fill_data_longitude_latitude)
// ============================================

/**
 * Encode a string to Unicode \\uXXXX escape sequences (matches .NET embedded mode)
 * @param {string} str - The string to encode
 * @returns {string} Encoded string with \\uXXXX sequences
 */
function encodeUnicodeEscape(str) {
  if (!str) return '';
  let result = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code > 127) {
      result += '\\u' + code.toString(16).toUpperCase().padStart(4, '0');
    } else {
      result += str[i];
    }
  }
  return result;
}

/**
 * Build voice file lookup map: stationName -> {arriving: {eng, reg1, reg2}, current: {eng, reg1, reg2}, next: {eng, reg1, reg2}}
 * (matches .NET frmStationNames.cs - app_stop_audio, cur_stop_audio, next_stop_audio and reg1/reg2 variants)
 */
async function buildVoiceFileMap(allStationNames) {
  const voiceMap = new Map();
  try {
    const voiceFiles = await prisma.voiceFile.findMany({
      where: { StationName: { in: allStationNames } },
    });
    for (const vf of voiceFiles) {
      const key = vf.StationName;
      if (!voiceMap.has(key)) {
        voiceMap.set(key, { arriving: {}, current: {}, next: {} });
      }
      const entry = voiceMap.get(key);
      const typeMap = { arriving: 'arr', current: 'cur', next: 'nxt' };
      const type = typeMap[vf.VoiceType] || 'arr';
      const langMap = { eng: 'eng', reg1: 'reg1', reg2: 'reg2' };
      const lang = langMap[vf.Language] || 'eng';
      entry[type][lang] = vf.VoiceFileName || '';
    }
  } catch (e) { /* VoiceFile table may not exist */ }
  return voiceMap;
}

/**
 * Generate .bdc CSV content for a route (matches .NET fill_data_longitude_latitude)
 * Format: EngName,Reg1Name,Reg2Name,Lat,Long,ArrDist,ArrFile,ArrEngAudio,ArrReg1Audio,ArrReg2Audio,
 *   CurDist,CurFile,CurEngAudio,CurReg1Audio,CurReg2Audio,
 *   NxtDist,NxtFile,NxtEngAudio,NxtReg1Audio,NxtReg2Audio,StopToStopDist
 * @param {Array} gpsStops - GpsDataInfo records for the route
 * @param {Array} stationMap - Station map with fileName
 * @param {Map} voiceFileMap - Voice file lookup
 * @param {object} frontSettings - Front display board settings (chkEnglish, chkReg1, chkReg2)
 */
function generateBdcContent(gpsStops, stationMap, voiceFileMap, frontSettings) {
  if (gpsStops.length === 0) return '\r\n';
  
  const chkEnglish = frontSettings?.chkEnglish !== false;
  const chkReg1 = frontSettings?.chkReg1 !== false;
  const chkReg2 = frontSettings?.chkReg2 === true;
  
  let csv = '';
  let matchCount = 0;
  let skipCount = 0;
  
  for (const gpsStop of gpsStops) {
    const announcedName = gpsStop.StopName ? gpsStop.StopName.trim() : '';
    if (!announcedName) {
      skipCount++;
      continue;
    }
    
    // Match against stationMap with robust case-insensitive + trimmed matching
    // (matches .NET obj_stop_details_info loop at frmStationNames.cs)
    // Build a lookup map for O(1) matching to avoid repeated linear scans
    const match = stationMap.find(s => {
      const sName = (s.StationName || '').trim();
      if (!sName) return false;
      return sName.toLowerCase() === announcedName.toLowerCase();
    });
    
    if (!match) {
      // Station not found in stationMap — write entry with GPS stop data
      // instead of skipping (prevents BDC stuck issues from missing entries)
      const fallbackFileName = generateStopFileName(announcedName);
      csv += (chkEnglish ? announcedName.toUpperCase() : '');
      csv += ',';
      csv += (chkReg1 ? '' : '');
      csv += ',';
      csv += (chkReg2 ? '' : '');
      csv += ',';
      csv += ','; // Lat
      csv += ','; // Long
      csv += formatDistance(gpsStop.ArrivingStopDistance);
      csv += ',';
      csv += fallbackFileName + '.arr';
      csv += ',,,'; // Voice files
      csv += formatDistance(gpsStop.CurrentStopDistance);
      csv += ',';
      csv += fallbackFileName + '.cur';
      csv += ',,,'; // Voice files
      csv += formatDistance(gpsStop.NextStopDistance);
      csv += ',';
      csv += fallbackFileName + '.nxt';
      csv += ',,,'; // Voice files
      csv += formatDistance(gpsStop.StoptoStopDistance);
      csv += '\r\n';
      logger.warn(`[BDC] Station "${announcedName}" not found in stationMap, wrote fallback entry`);
      skipCount++;
      continue;
    }
    
    matchCount++;
    
    // English station name (uppercase to match .NET output)
    if (chkEnglish) {
      csv += match.StationName.toUpperCase();
    }
    csv += ',';
    
    // Reg1 station name (e.g., Gurmukhi/Punjabi for NRDA) - .NET writes reg1_stop_name first
    if (chkReg1) {
      csv += encodeUnicodeEscape(match.Reg1StationName);
    }
    csv += ',';
    
    // Reg2 station name (e.g., Devanagari/Hindi) - .NET writes reg2_stop_name second
    if (chkReg2) {
      csv += encodeUnicodeEscape(match.Reg2StationName);
    }
    csv += ',';
    
    // Latitude from StationDetail (matches .NET lat_info)
    csv += (match.Latitude || '');
    csv += ',';
    
    // Longitude from StationDetail (matches .NET long_info)
    csv += (match.Longitude || '');
    csv += ',';
    
    // Arriving Stop distance (matches .NET reaching[i])
    csv += formatDistance(gpsStop.ArrivingStopDistance);
    csv += ',';
    
    // Arriving Stop text file (matches .NET file_name + ".arr")
    csv += match.fileName + '.arr';
    csv += ',';
    
    // Arriving voice files (matches .NET app_stop_audio / app_stop_reg1_audio / app_stop_reg2_audio)
    const voiceKey = match.StationName;
    const arrVoices = voiceFileMap.get(voiceKey)?.arriving || {};
    csv += (arrVoices.eng || '');
    csv += ',';
    csv += (arrVoices.reg1 || '');
    csv += ',';
    csv += (arrVoices.reg2 || '');
    csv += ',';
    
    // Current Stop distance (matches .NET reached[i])
    csv += formatDistance(gpsStop.CurrentStopDistance);
    csv += ',';
    
    // Current Stop text file (matches .NET file_name + ".cur")
    csv += match.fileName + '.cur';
    csv += ',';
    
    // Current voice files (matches .NET cur_stop_audio / cur_stop_reg1_audio / cur_stop_reg2_audio)
    const curVoices = voiceFileMap.get(voiceKey)?.current || {};
    csv += (curVoices.eng || '');
    csv += ',';
    csv += (curVoices.reg1 || '');
    csv += ',';
    csv += (curVoices.reg2 || '');
    csv += ',';
    
    // Next Stop distance (matches .NET next[i])
    csv += formatDistance(gpsStop.NextStopDistance);
    csv += ',';
    
    // Next Stop text file (matches .NET file_name + ".nxt")
    csv += match.fileName + '.nxt';
    csv += ',';
    
    // Next voice files (matches .NET next_stop_audio / next_stop_reg1_audio / next_stop_reg2_audio)
    const nxtVoices = voiceFileMap.get(voiceKey)?.next || {};
    csv += (nxtVoices.eng || '');
    csv += ',';
    csv += (nxtVoices.reg1 || '');
    csv += ',';
    csv += (nxtVoices.reg2 || '');
    csv += ',';
    
    // Stop to Stop distance (matches .NET distance[i])
    csv += formatDistance(gpsStop.StoptoStopDistance);
    
    csv += '\r\n';
  }
  
  if (skipCount > 0) {
    logger.warn(`[BDC] Completed: ${matchCount} matched, ${skipCount} skipped/fallback out of ${gpsStops.length} GPS stops`);
  }
  
  return csv;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Format GPS distance value safely (handles BigInt from Prisma)
 * @param {BigInt|string|number|null|undefined} val
 * @returns {string} Formatted distance string
 */
function formatDistance(val) {
  if (val == null) return '';
  if (typeof val === 'bigint') return val.toString();
  return String(val);
}

/**
 * Generate stop file name from station name (matches .NET frmStationNames.cs:check_file_name_spaces)
 * Replaces spaces/slashes with underscores, trims trailing underscores.
 * Preserves original case, no truncation, no Z-padding.
 * @param {string} stationName - The station name to derive fileName from
 * @returns {string} File name matching .NET format
 */
function generateStopFileName(stationName) {
  if (!stationName) return '';
  let name = stationName.trim();
  // Replace spaces and slashes with underscores (matches .NET check_file_name_spaces)
  if (name.includes('/')) {
    name = name.split('/').map(s => s.trim()).join('_');
  } else {
    name = name.split(' ').map(s => s.trim()).join('_');
  }
  // Remove trailing underscores
  while (name.endsWith('_')) {
    name = name.substring(0, name.length - 1);
  }
  return name || 'ZZZZZZZZ';
}

function getSloganSettings(displayType, frontSettings, sideSettings, rearSettings, internalSettings) {
  let settings;
  switch (displayType) {
    case 'front':
      settings = frontSettings;
      break;
    case 'side':
      settings = sideSettings;
      break;
    case 'rear':
      settings = rearSettings;
      break;
    default:
      settings = internalSettings;
      break;
  }

  // Use Src* fields for slogan settings (front/side/rear boards)
  // Internal board uses Line1* fields instead
  if (displayType === 'internal' || !settings?.SrcFont) {
    return {
      font: settings?.Line1Font || PACKET_CONSTANTS.FONT_8_REGULAR,
      position: settings?.Line1Pos || PACKET_CONSTANTS.SCR_FULL,
      speed: settings?.Line1Speed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
    };
  }
  return {
    font: settings?.SrcFont || PACKET_CONSTANTS.FONT_8_REGULAR,
    position: settings?.SrcPos || PACKET_CONSTANTS.SCR_FULL,
    speed: settings?.SrcSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
  };
}

function getSloganBoardType(displayType) {
  switch (displayType) {
    case 'front':
      return PACKET_CONSTANTS.FRONT_BUS_DISPLAY_DEFAULT;
    case 'side':
      return PACKET_CONSTANTS.SIDE_BUS_DISPLAY_DEFAULT;
    case 'rear':
      return PACKET_CONSTANTS.REAR_BUS_DISPLAY_DEFAULT;
    default:
      return PACKET_CONSTANTS.INTERNAL_BUS_DISPLAY_DEFAULT;
  }
}

// ============================================
// BULK EXPORT REQUEST BUILDER (for .NET engine)
// ============================================

/**
 * Build a BulkExportRequest from group data for the .NET packet engine.
 * Returns null if slogans cannot be fetched.
 */
async function buildBulkExportRequest(routes, stationMapFiles, group, frontSettings, sideSettings, rearSettings, internalSettings, sloganFiles) {
  // Fetch slogans
  const frontSloganIds = group.FrontSloganIds ? group.FrontSloganIds.split(',').map(s => s.trim()).filter(Boolean) : [];
  const sideSloganIds = group.SideSloganIds ? group.SideSloganIds.split(',').map(s => s.trim()).filter(Boolean) : [];
  const rearSloganIds = group.RearSloganIds ? group.RearSloganIds.split(',').map(s => s.trim()).filter(Boolean) : [];
  const internalSloganIds = group.InternalSloganIds ? group.InternalSloganIds.split(',').map(s => s.trim()).filter(Boolean) : [];
  const allSloganIds = [...new Set([...frontSloganIds, ...sideSloganIds, ...rearSloganIds, ...internalSloganIds])];

  let slogans = [];
  if (allSloganIds.length > 0) {
    slogans = await prisma.sloganInternalDetail.findMany({
      where: { SloganIDName: { in: allSloganIds } },
    });
  }

  // Fetch language font details from tbl_languagedetails
  const langDetail = await prisma.languageDetail.findFirst({
    orderBy: { id: 'asc' },
  });

  // Helper: look up regional name by English station name (matches .NET get_reg1_name/get_reg2_name)
  function getRegionalName(engName, langNo) {
    if (!engName || !stationMapFiles) return '';
    const key = langNo === 'reg1' ? 'Reg1StationName' : 'Reg2StationName';
    for (const station of stationMapFiles) {
      if (station.StationName && station.StationName.toUpperCase() === engName.toUpperCase()) {
        return station[key] || '';
      }
    }
    return '';
  }

  // Helper: derive regional source/dest/via from station lookup when route-level fields are empty
  // Accepts boardSettings to apply per-field checkbox filtering (matches original .NET behavior)
  function deriveRegionalNames(route, langNo, boardSettings = null) {
    const routeSrc = (langNo === 'reg1' ? route.Reg1SrcName : route.Reg2SrcName) || '';
    const routeDes = (langNo === 'reg1' ? route.Reg1DesName : route.Reg2DesName) || '';
    const routeVia = (langNo === 'reg1' ? route.Reg1ViaName : route.Reg2ViaName) || '';

    if (routeSrc || routeDes || routeVia) {
      return { sourceStn: routeSrc, destStn: routeDes, viaStn: routeVia };
    }

    // Derive from station lookup (matches .NET get_reg1_name/get_reg2_name, frmRouteConfig.cs:1844-1874)
    const regSrc = getRegionalName(route.SrcName || '', langNo);
    const regDes = getRegionalName(route.DesName || '', langNo);

    // For via: split by delimiter and look up each station individually
    let regVia = '';
    const viaName = route.ViaName || '';
    if (viaName) {
      const delimiter = viaName.includes('~') ? '~' : (viaName.includes('-') ? ' - ' : '~');
      const viaStations = viaName.split(delimiter).map(s => s.trim()).filter(Boolean);
      const regViaParts = viaStations.map(s => getRegionalName(s, langNo)).filter(Boolean);
      regVia = regViaParts.join(delimiter === ' - ' ? ' - ' : delimiter);
    }

    let result = { sourceStn: regSrc, destStn: regDes, viaStn: regVia };

    // Apply per-field checkbox filtering (matches original .NET: only write field if its checkbox is checked)
    // The original .NET checks stop_names_details[lang].chkSource, chkDest, chkVia before writing each block
    if (boardSettings) {
      const srcKey = langNo === 'reg1' ? 'ChkReg1Src' : 'ChkReg2Src';
      const desKey = langNo === 'reg1' ? 'ChkReg1Des' : 'ChkReg2Des';
      const viaKey = langNo === 'reg1' ? 'ChkReg1Via' : 'ChkReg2Via';

      if (!boardSettings[srcKey]) result.sourceStn = '';
      if (!boardSettings[desKey]) result.destStn = '';
      if (!boardSettings[viaKey]) result.viaStn = '';
    }

    return result;
  }

  return {
    Routes: routes.map(route => {
      const srcDesViaTypeStr = getSrcDesViaType(route);
      const srcDesViaTypeMap = { 'src': 0, 'src-dest': 1, 'src-dest-via': 2 };
      const srcDesViaType = srcDesViaTypeMap[srcDesViaTypeStr] ?? 0;

      // Apply srcDesViaType transformation to resolve actual names (matches original .NET behavior)
      const fields = applySrcDesViaType(route.SrcName || '', route.DesName || '', route.ViaName || '', srcDesViaTypeStr);

      // Derive Reg1/Reg2 names from station lookup if route-level fields are empty
      const reg1Derived = deriveRegionalNames(route, 'reg1');
      const reg2Derived = deriveRegionalNames(route, 'reg2');
      const reg1Fields = applySrcDesViaType(reg1Derived.sourceStn, reg1Derived.destStn, reg1Derived.viaStn, srcDesViaTypeStr);
      const reg2Fields = applySrcDesViaType(reg2Derived.sourceStn, reg2Derived.destStn, reg2Derived.viaStn, srcDesViaTypeStr);

      return {
        RouteName: route.RouteName,
        RouteNo: route.RouteNo || route.RouteName,
        SrcName: fields.sourceStn,
        DesName: fields.destStn,
        ViaName: fields.viaStn,
        Reg1SrcName: reg1Fields.sourceStn,
        Reg1DesName: reg1Fields.destStn,
        Reg1ViaName: reg1Fields.viaStn,
        Reg2SrcName: reg2Fields.sourceStn,
        Reg2DesName: reg2Fields.destStn,
        Reg2ViaName: reg2Fields.viaStn,
        DataSave: route.DataSave || false,
        SrcDesViaType: srcDesViaType,
      };
    }),
    Stops: stationMapFiles.map(s => ({
      StopName: s.StationName,
      Reg1StopName: s.Reg1StationName || '',
      Reg2StopName: s.Reg2StationName || '',
      FileName: s.fileName,
    })),
    Slogans: slogans.map(s => ({
      SloganIDName: s.SloganIDName,
      SloganText: s.SloganText || '',
      DisplayType: s.DisplayType || 'internal',
      DataSave: s.DataSave || false,
    })),
    BoardSettings: {
      Front: frontSettings ? {
        DataSave: frontSettings.DataSave ?? false,
        ChkEnglish: frontSettings.chkEnglish !== false,
        ChkReg1: frontSettings.chkReg1 === true,
        ChkReg2: frontSettings.chkReg2 === true,
        ChkReg1Src: frontSettings.ChkReg1Src === true,
        ChkReg1Des: frontSettings.ChkReg1Des === true,
        ChkReg1Via: frontSettings.ChkReg1Via === true,
        ChkReg2Src: frontSettings.ChkReg2Src === true,
        ChkReg2Des: frontSettings.ChkReg2Des === true,
        ChkReg2Via: frontSettings.ChkReg2Via === true,
        RouteFont: frontSettings.RouteFont ?? 0,
        RoutePos: frontSettings.RoutePos ?? 0,
        RouteSpeed: frontSettings.RouteSpeed ?? 8,
        SrcFont: frontSettings.SrcFont ?? 0,
        SrcPos: frontSettings.SrcPos ?? 0,
        SrcSpeed: frontSettings.SrcSpeed ?? 8,
        DesFont: frontSettings.DesFont ?? 0,
        DesPos: frontSettings.DesPos ?? 0,
        DesSpeed: frontSettings.DesSpeed ?? 8,
        ViaFont: frontSettings.ViaFont ?? 0,
        ViaPos: frontSettings.ViaPos ?? 0,
        ViaSpeed: frontSettings.ViaSpeed ?? 8,
      } : null,
      Side: sideSettings ? {
        DataSave: sideSettings.DataSave || false,
        ChkEnglish: sideSettings.chkEnglish !== false,
        ChkReg1: sideSettings.chkReg1 === true,
        ChkReg2: sideSettings.chkReg2 === true,
        ChkReg1Src: sideSettings.ChkReg1Src === true,
        ChkReg1Des: sideSettings.ChkReg1Des === true,
        ChkReg1Via: sideSettings.ChkReg1Via === true,
        ChkReg2Src: sideSettings.ChkReg2Src === true,
        ChkReg2Des: sideSettings.ChkReg2Des === true,
        ChkReg2Via: sideSettings.ChkReg2Via === true,
        RouteFont: sideSettings.RouteFont ?? 0,
        RoutePos: sideSettings.RoutePos ?? 0,
        RouteSpeed: sideSettings.RouteSpeed ?? 8,
        SrcFont: sideSettings.SrcFont ?? 0,
        SrcPos: sideSettings.SrcPos ?? 0,
        SrcSpeed: sideSettings.SrcSpeed ?? 8,
        DesFont: sideSettings.DesFont ?? 0,
        DesPos: sideSettings.DesPos ?? 0,
        DesSpeed: sideSettings.DesSpeed ?? 8,
        ViaFont: sideSettings.ViaFont ?? 0,
        ViaPos: sideSettings.ViaPos ?? 0,
        ViaSpeed: sideSettings.ViaSpeed ?? 8,
      } : null,
      Rear: rearSettings ? {
        DataSave: rearSettings.DataSave ?? false,
        ChkEnglish: rearSettings.chkEnglish !== false,
        ChkReg1: rearSettings.chkReg1 === true,
        ChkReg2: rearSettings.chkReg2 === true,
        ChkReg1Src: rearSettings.ChkReg1Src === true,
        ChkReg1Des: rearSettings.ChkReg1Des === true,
        ChkReg1Via: rearSettings.ChkReg1Via === true,
        ChkReg2Src: rearSettings.ChkReg2Src === true,
        ChkReg2Des: rearSettings.ChkReg2Des === true,
        ChkReg2Via: rearSettings.ChkReg2Via === true,
        RouteFont: rearSettings.RouteFont ?? 0,
        RoutePos: rearSettings.RoutePos ?? 0,
        RouteSpeed: rearSettings.RouteSpeed ?? 8,
        SrcFont: rearSettings.SrcFont ?? 0,
        SrcPos: rearSettings.SrcPos ?? 0,
        SrcSpeed: rearSettings.SrcSpeed ?? 8,
        DesFont: rearSettings.DesFont ?? 0,
        DesPos: rearSettings.DesPos ?? 0,
        DesSpeed: rearSettings.DesSpeed ?? 8,
        ViaFont: rearSettings.ViaFont ?? 0,
        ViaPos: rearSettings.ViaPos ?? 0,
        ViaSpeed: rearSettings.ViaSpeed ?? 8,
      } : null,
      Internal: internalSettings ? {
        Line1Font: internalSettings.Line1Font ?? 2,
        Line1Pos: internalSettings.Line1Pos ?? 0,
        Line1Speed: internalSettings.Line1Speed ?? 8,
        ChkLang2: internalSettings.ChkLang2 || false,
        ChkLang3: internalSettings.ChkLang3 || false,
        Reg1Font: internalSettings.Reg1Font,
        Reg1Pos: internalSettings.Reg1Pos,
        Reg1Speed: internalSettings.Reg1Speed,
        Reg2Font: internalSettings.Reg2Font,
        Reg2Pos: internalSettings.Reg2Pos,
        Reg2Speed: internalSettings.Reg2Speed,
      } : null,
      // Regional language font configuration from tbl_languagedetails
      Reg1Font: langDetail && langDetail.lang1FullBoldFont ? {
        FullBoldFont: langDetail.lang1FullBoldFont,
        FullBoldSize: langDetail.lang1FullBoldSize || 12,
        FullBoldHeight: langDetail.lang1FullBoldHeight || 0,
        FullRegFont: langDetail.lang1FullRegFont || langDetail.lang1FullBoldFont,
        FullRegSize: langDetail.lang1FullRegSize || 12,
        FullRegHeight: langDetail.lang1FullRegHeight || 0,
        HalfBoldFont: langDetail.lang1HalfBoldFont || langDetail.lang1FullBoldFont,
        HalfBoldSize: langDetail.lang1HalfBoldSize || 8,
        HalfBoldHeight: langDetail.lang1HalfBoldHeight || 0,
        HalfRegFont: langDetail.lang1HalfRegFont || langDetail.lang1HalfBoldFont,
        HalfRegSize: langDetail.lang1HalfRegSize || 8,
        HalfRegHeight: langDetail.lang1HalfRegHeight || 0,
      } : null,
      Reg2Font: langDetail && langDetail.lang2FullBoldFont ? {
        FullBoldFont: langDetail.lang2FullBoldFont,
        FullBoldSize: langDetail.lang2FullBoldSize || 12,
        FullBoldHeight: langDetail.lang2FullBoldHeight || 0,
        FullRegFont: langDetail.lang2FullRegFont || langDetail.lang2FullBoldFont,
        FullRegSize: langDetail.lang2FullRegSize || 12,
        FullRegHeight: langDetail.lang2FullRegHeight || 0,
        HalfBoldFont: langDetail.lang2HalfBoldFont || langDetail.lang2FullBoldFont,
        HalfBoldSize: langDetail.lang2HalfBoldSize || 8,
        HalfBoldHeight: langDetail.lang2HalfBoldHeight || 0,
        HalfRegFont: langDetail.lang2HalfRegFont || langDetail.lang2HalfBoldFont,
        HalfRegSize: langDetail.lang2HalfRegSize || 8,
        HalfRegHeight: langDetail.lang2HalfRegHeight || 0,
      } : null,
    },
  };
}

async function generateTextFiles(root, stopFolder, group, routes, stationMap, version) {
  let fileCount = 0;

  // versionm.txt
  root.file('versionm.txt', `Version: ${version || group.VersionNo || '1.0'}`);
  fileCount++;

  // routeinf.txt - Route information manifest (matches .NET: just route name per line, CRLF)
  let routeInfText = '';
  for (const route of routes) {
    routeInfText += `${route.RouteName}\r\n`;
  }
  if (routeInfText) {
    root.file('routeinf.txt', routeInfText);
    fileCount++;
  }

  // routemas.txt - Route master (matches .NET frmEditGroup.cs:1674-1676)
  // Format: RouteNo,fdb_name,sdb_name,rdb_name,bdc_name,0
  let routeMasText = '';
  for (const route of routes) {
    routeMasText += `${route.RouteName},${route.RouteName}.fdb,${route.RouteName}.sdb,${route.RouteName}.rdb,${route.RouteName}.bdc,0\r\n`;
  }
  if (routeMasText) {
    root.file('routemas.txt', routeMasText);
    fileCount++;
  }

  // routeLocationAds.txt - Location-based ads per route (matches .NET frmEditGroup.cs:1721-1753)
  // Format: RouteName,sloganMessage,latlong,sloganName,audioName
  // If no location ads configured: RouteName,,,,
  let routeLocationAdsText = '';
  for (const route of routes) {
    routeLocationAdsText += `${route.RouteName},,,,\r\n`;
  }
  if (routeLocationAdsText) {
    root.file('routeLocationAds.txt', routeLocationAdsText);
    fileCount++;
  }

  // stopmas.txt - Stop master (matches .NET frmEditGroup.cs:1758-1789)
  // For each route, read GpsDataInfo rows (one row per announced stop),
  // match against StationDetail, and write: StationName,fileName.cur,fileName.nxt,fileName.arr
  // .NET: ONLY writes stations that are in GPS announced stops AND have .cur file
  let stopMasText = '';
  const allStopNamesInFile = new Set();
  for (const route of routes) {
    // GpsDataInfo has one row per announced stop per route (matches .NET read_gps_details_db)
    const gpsStops = await prisma.gpsDataInfo.findMany({
      where: { RouteName: route.RouteName },
      orderBy: { StopName: 'asc' },
    });
    for (const gpsStop of gpsStops) {
      const announcedName = gpsStop.StopName.trim();
      if (!announcedName) continue;
      // Match against stationMap (case-insensitive, matches .NET obj_stop_details_info loop)
      const match = stationMap.find(s => s.StationName.toLowerCase() === announcedName.toLowerCase());
      if (match && !allStopNamesInFile.has(match.StationName)) {
        allStopNamesInFile.add(match.StationName);
        // .NET writes eng_stop_name (station name from details), not announced name
        stopMasText += `${match.StationName},${match.fileName}.cur,${match.fileName}.nxt,${match.fileName}.arr\r\n`;
      }
    }
  }
  if (stopMasText) {
    stopFolder.file('stopmas.txt', stopMasText);
    fileCount++;
  }

  // presloga.txt - Pre-slogan list (flat in root, CRLF)
  const preSlogans = await prisma.sloganInternalDetail.findMany({});
  let preSloganText = '';
  for (const slogan of preSlogans) {
    preSloganText += `${slogan.SloganIDName}.ids\r\n`;
  }
  if (preSloganText) {
    root.file('presloga.txt', preSloganText);
    fileCount++;
  }

  // phonenum.txt - only if phone numbers exist (matches .NET: if (str != "") WriteFile(str, phonenum.txt))
  try {
    const phoneDetails = await prisma.phoneDetails.findMany({ where: { IsActive: true } });
    if (phoneDetails.length > 0) {
      let phoneText = '';
      for (const phone of phoneDetails) {
        phoneText += `${phone.PhoneNo || ''},${phone.PhoneName || ''}\r\n`;
      }
      if (phoneText) {
        root.file('phonenum.txt', phoneText);
        fileCount++;
      }
    }
  } catch (e) { /* Table does not exist, skip */ }

  // codedmsg.txt - only if coded messages exist (matches .NET: if (str != "") WriteFile(str, codedmsg.txt))
  try {
    const codedMsgs = await prisma.codedMessage.findMany({ where: { IsActive: true } });
    if (codedMsgs.length > 0) {
      let codedText = '';
      for (const msg of codedMsgs) {
        codedText += `${msg.MsgId || ''},${msg.MsgText || ''}\r\n`;
      }
      if (codedText) {
        root.file('codedmsg.txt', codedText);
        fileCount++;
      }
    }
  } catch (e) { /* Table does not exist, skip */ }

  // speclmsg.txt - Special messages model removed (not in .NET schema)
  // Previously used prisma.specialMessage which no longer exists

  // drivrlst.txt - only if driver delays exist (matches .NET: if (str != "") WriteFile(str, drivrlst.txt))
  try {
    const driverDelays = await prisma.driverDelay.findMany({ where: { IsActive: true } });
    if (driverDelays.length > 0) {
      let driverText = '';
      for (const delay of driverDelays) {
        driverText += `${delay.DriverId || ''},${delay.DelayTime || ''}\r\n`;
      }
      if (driverText) {
        root.file('drivrlst.txt', driverText);
        fileCount++;
      }
    }
  } catch (e) { /* Table does not exist, skip */ }

  // preDefLoc.txt - Pre-defined locations (matches .NET: sw.WriteLine("80\r\n...") adds extra \r\n)
  let preDefText = '80\r\n';
  try {
    const preDefLocs = await prisma.preDefinedLocation.findMany({ where: { IsActive: true } });
    for (const loc of preDefLocs) {
      preDefText += `${loc.LocationId || ''}\r\n`;
    }
  } catch (e) { /* Table does not exist, skip */ }
  root.file('preDefLoc.txt', preDefText + '\r\n'); // WriteLine adds extra \r\n
  fileCount++;

  // TSPPoint.txt - Traffic signal points (matches .NET: sw.WriteLine("80\r\n...") adds extra \r\n)
  let tspText = '80\r\n';
  try {
    const tspPoints = await prisma.trafficSignalPoint.findMany({ where: { IsActive: true } });
    for (const point of tspPoints) {
      tspText += `${point.PointId || ''}\r\n`;
    }
  } catch (e) { /* Table does not exist, skip */ }
  root.file('TSPPoint.txt', tspText + '\r\n'); // WriteLine adds extra \r\n
  fileCount++;

  // driver_details.txt - only if driver details exist
  try {
    const driverDetails = await prisma.driverDetail.findMany({ where: { IsActive: true } });
    if (driverDetails.length > 0) {
      let driverDetailText = '';
      for (const driver of driverDetails) {
        driverDetailText += `${driver.DriverId || ''},${driver.DriverName || ''}\r\n`;
      }
      if (driverDetailText) {
        root.file('driver_details.txt', driverDetailText);
        fileCount++;
      }
    }
  } catch (e) { /* Table does not exist, skip */ }

  // ConductorIds.txt - only if conductor IDs exist
  try {
    const conductorIds = await prisma.conductorId.findMany({ where: { IsActive: true } });
    if (conductorIds.length > 0) {
      let conductorText = '';
      for (const cond of conductorIds) {
        conductorText += `${cond.ConductorId || ''}\r\n`;
      }
      if (conductorText) {
        root.file('ConductorIds.txt', conductorText);
        fileCount++;
      }
    }
  } catch (e) { /* Table does not exist, skip */ }

  // bstnidx.txt - Station name index (matches .NET WriteStationNameIndex / ReadStationIndex)
  // Contains unique station file names, one per line. Bus devices use this to look up
  // station indexes for display.
  const bstnIdxNames = [...new Set(stationMap.map(s => s.fileName))];
  if (bstnIdxNames.length > 0) {
    root.file('bstnidx.txt', bstnIdxNames.join('\r\n') + '\r\n');
    fileCount++;
  }

  // stationname.txt - Bitmap station file (matches .NET WriteBitmapStationFile)
  // Contains unique station display names, one per line. Bus devices use this to
  // display station names correctly.
  const stationNamesList = [...new Set(stationMap.map(s => s.StationName))];
  if (stationNamesList.length > 0) {
    root.file('stationname.txt', stationNamesList.join('\r\n') + '\r\n');
    fileCount++;
  }

  return fileCount;
}

async function generateTextFilesToFiles(files, group, routes, stationMap, version) {
  let fileCount = 0;

  // versionm.txt
  files.push({
    name: 'versionm.txt',
    data: Buffer.from(`Version: ${version || group.VersionNo || '1.0'}`).toString('hex'),
  });
  fileCount++;

  // routeinf.txt - Route information manifest (matches .NET: just route name per line, CRLF)
  let routeInfText = '';
  for (const route of routes) {
    routeInfText += `${route.RouteName}\r\n`;
  }
  if (routeInfText) {
    files.push({ name: 'routeinf.txt', data: Buffer.from(routeInfText).toString('hex') });
    fileCount++;
  }

  // routemas.txt - Route master (matches .NET frmEditGroup.cs:1674-1676)
  // Format: RouteNo,fdb_name,sdb_name,rdb_name,bdc_name,0
  let routeMasText = '';
  for (const route of routes) {
    routeMasText += `${route.RouteName},${route.RouteName}.fdb,${route.RouteName}.sdb,${route.RouteName}.rdb,${route.RouteName}.bdc,0\r\n`;
  }
  if (routeMasText) {
    files.push({ name: 'routemas.txt', data: Buffer.from(routeMasText).toString('hex') });
    fileCount++;
  }

  // routeLocationAds.txt - Location-based ads per route (matches .NET frmEditGroup.cs:1721-1753)
  // Format: RouteName,sloganMessage,latlong,sloganName,audioName
  let routeLocationAdsText = '';
  for (const route of routes) {
    routeLocationAdsText += `${route.RouteName},,,,\r\n`;
  }
  if (routeLocationAdsText) {
    files.push({ name: 'routeLocationAds.txt', data: Buffer.from(routeLocationAdsText).toString('hex') });
    fileCount++;
  }

  // stopmas.txt - Stop master (matches .NET frmEditGroup.cs:1758-1789)
  // GpsDataInfo has one row per announced stop per route.
  // match against StationDetail, and write: StationName,fileName.cur,fileName.nxt,fileName.arr
  let stopMasText = '';
  const allStopNamesInFile = new Set();
  for (const route of routes) {
    // GpsDataInfo has one row per announced stop per route (matches .NET read_gps_details_db)
    const gpsStops = await prisma.gpsDataInfo.findMany({
      where: { RouteName: route.RouteName },
      orderBy: { StopName: 'asc' },
    });
    for (const gpsStop of gpsStops) {
      const announcedName = gpsStop.StopName.trim();
      if (!announcedName) continue;
      const match = stationMap.find(s => s.StationName.toLowerCase() === announcedName.toLowerCase());
      if (match && !allStopNamesInFile.has(match.StationName)) {
        allStopNamesInFile.add(match.StationName);
        stopMasText += `${match.StationName},${match.fileName}.cur,${match.fileName}.nxt,${match.fileName}.arr\r\n`;
      }
    }
  }
  if (stopMasText) {
    files.push({ name: `stopname/stopmas.txt`, data: Buffer.from(stopMasText).toString('hex') });
    fileCount++;
  }

  // presloga.txt - Pre-slogan list (CRLF)
  const preSlogans = await prisma.sloganInternalDetail.findMany({});
  let preSloganText = '';
  for (const slogan of preSlogans) {
    preSloganText += `${slogan.SloganIDName}.ids\r\n`;
  }
  if (preSloganText) {
    files.push({ name: 'presloga.txt', data: Buffer.from(preSloganText).toString('hex') });
    fileCount++;
  }

  // phonenum.txt - only if phone numbers exist (matches .NET: if (str != "") WriteFile(str, phonenum.txt))
  try {
    const phoneDetails = await prisma.phoneDetails.findMany({ where: { IsActive: true } });
    if (phoneDetails.length > 0) {
      let phoneText = '';
      for (const phone of phoneDetails) {
        phoneText += `${phone.PhoneNo || ''},${phone.PhoneName || ''}\r\n`;
      }
      if (phoneText) {
        files.push({ name: 'phonenum.txt', data: Buffer.from(phoneText).toString('hex') });
        fileCount++;
      }
    }
  } catch (e) { /* Table does not exist, skip */ }

  // codedmsg.txt - only if coded messages exist (matches .NET: if (str != "") WriteFile(str, codedmsg.txt))
  try {
    const codedMsgs = await prisma.codedMessage.findMany({ where: { IsActive: true } });
    if (codedMsgs.length > 0) {
      let codedText = '';
      for (const msg of codedMsgs) {
        codedText += `${msg.MsgId || ''},${msg.MsgText || ''}\r\n`;
      }
      if (codedText) {
        files.push({ name: 'codedmsg.txt', data: Buffer.from(codedText).toString('hex') });
        fileCount++;
      }
    }
  } catch (e) { /* Table does not exist, skip */ }

  // speclmsg.txt - Special messages model removed (not in .NET schema)
  // Previously used prisma.specialMessage which no longer exists

  // drivrlst.txt - only if driver delays exist (matches .NET: if (str != "") WriteFile(str, drivrlst.txt))
  try {
    const driverDelays = await prisma.driverDelay.findMany({ where: { IsActive: true } });
    if (driverDelays.length > 0) {
      let driverText = '';
      for (const delay of driverDelays) {
        driverText += `${delay.DriverId || ''},${delay.DelayTime || ''}\r\n`;
      }
      if (driverText) {
        files.push({ name: 'drivrlst.txt', data: Buffer.from(driverText).toString('hex') });
        fileCount++;
      }
    }
  } catch (e) { /* Table does not exist, skip */ }

  // preDefLoc.txt - Pre-defined locations (matches .NET: sw.WriteLine adds extra \r\n)
  let preDefText2 = '80\r\n';
  try {
    const preDefLocs2 = await prisma.preDefinedLocation.findMany({ where: { IsActive: true } });
    for (const loc of preDefLocs2) {
      preDefText2 += `${loc.LocationId || ''}\r\n`;
    }
  } catch (e) { /* Table does not exist, skip */ }
  files.push({ name: 'preDefLoc.txt', data: Buffer.from(preDefText2 + '\r\n').toString('hex') }); // WriteLine adds extra \r\n
  fileCount++;

  // TSPPoint.txt - Traffic signal points (matches .NET: sw.WriteLine adds extra \r\n)
  let tspText2 = '80\r\n';
  try {
    const tspPoints2 = await prisma.trafficSignalPoint.findMany({ where: { IsActive: true } });
    for (const point of tspPoints2) {
      tspText2 += `${point.PointId || ''}\r\n`;
    }
  } catch (e) { /* Table does not exist, skip */ }
  files.push({ name: 'TSPPoint.txt', data: Buffer.from(tspText2 + '\r\n').toString('hex') }); // WriteLine adds extra \r\n
  fileCount++;

  // driver_details.txt - only if driver details exist
  try {
    const driverDetails = await prisma.driverDetail.findMany({ where: { IsActive: true } });
    if (driverDetails.length > 0) {
      let driverDetailText = '';
      for (const driver of driverDetails) {
        driverDetailText += `${driver.DriverId || ''},${driver.DriverName || ''}\r\n`;
      }
      if (driverDetailText) {
        files.push({ name: 'driver_details.txt', data: Buffer.from(driverDetailText).toString('hex') });
        fileCount++;
      }
    }
  } catch (e) { /* Table does not exist, skip */ }

  // ConductorIds.txt - only if conductor IDs exist
  try {
    const conductorIds = await prisma.conductorId.findMany({ where: { IsActive: true } });
    if (conductorIds.length > 0) {
      let conductorText = '';
      for (const cond of conductorIds) {
        conductorText += `${cond.ConductorId || ''}\r\n`;
      }
      if (conductorText) {
        files.push({ name: 'ConductorIds.txt', data: Buffer.from(conductorText).toString('hex') });
        fileCount++;
      }
    }
  } catch (e) { /* Table does not exist, skip */ }

  // bstnidx.txt - Station name index (matches .NET WriteStationNameIndex / ReadStationIndex)
  const bstnIdxNames2 = [...new Set(stationMap.map(s => s.fileName))];
  if (bstnIdxNames2.length > 0) {
    files.push({ name: 'bstnidx.txt', data: Buffer.from(bstnIdxNames2.join('\r\n') + '\r\n').toString('hex') });
    fileCount++;
  }

  // stationname.txt - Bitmap station file (matches .NET WriteBitmapStationFile)
  const stationNamesList2 = [...new Set(stationMap.map(s => s.StationName))];
  if (stationNamesList2.length > 0) {
    files.push({ name: 'stationname.txt', data: Buffer.from(stationNamesList2.join('\r\n') + '\r\n').toString('hex') });
    fileCount++;
  }

  return fileCount;
}

// ============================================
// LIST AVAILABLE GROUPS
// ============================================

/**
 * Generate complete route_db export as individual files (for browser File System Access API)
 * @param {string} groupId - Group ID
 * @param {object} options - Export options
 * @returns {Promise<{files: Array<{name: string, data: string}>, fileCount: number}>}
 */
export async function generateGroupFiles(groupId, options = {}) {
  console.log('===== EXPORT FILES START =====');
  console.log('groupId:', groupId);
  console.log('options:', options);

  const { version } = options;
  const files = [];
  let fileCount = 0;
  let dotNetUsed = false; // Flag: true if .NET engine handled packet generation

  logger.info('Starting group file export', { groupId, version });

  // Fetch group data (GroupDetail uses GroupName as primary key)
  const group = await prisma.groupDetail.findUnique({
    where: { GroupName: groupId },
  });

  if (!group) {
    throw new Error('Group not found');
  }

  // Fetch routes in group
  const routeNames = group.RouteNames
    ? group.RouteNames.split(',').map(r => r.trim()).filter(Boolean)
    : [];

  const routes = naturalSort(
    await prisma.routeDetail.findMany({
      where: {
        RouteName: { in: routeNames },
      },
    }),
    r => r.RouteName
  );

  // Fetch board settings (GroupId stores the group name string)
  const frontSettings = await prisma.frontDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });
  const sideSettings = await prisma.sideDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });
  const rearSettings = await prisma.rearDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });
  const internalSettings = await prisma.internalDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });

  // Collect route-specific station names from GPS data (needed to filter stops for PacketEngine)
  const allGpsStopsFiles = await prisma.gpsDataInfo.findMany({
    where: { RouteName: { in: routeNames } },
    select: { StopName: true },
  });
  const routeStationNamesFiles = [
    ...new Set(allGpsStopsFiles.map(g => g.StopName.trim()).filter(Boolean)),
  ];
  const routeStationNamesLowerFiles = new Set(routeStationNamesFiles.map(n => n.toLowerCase()));

  // Build station lookup for regional language names
  // Fetch all stops then filter to only those in route's GPS data (avoids case-sensitive Prisma issues)
  const allStops2 = await prisma.stopDetail.findMany({});
  const routeStops2 = allStops2.filter(s =>
    routeStationNamesLowerFiles.has(s.StopName.trim().toLowerCase())
  );
  const stationMapLookup = naturalSort(routeStops2, s => s.StopName).map(station => ({
    StationName: station.StopName,
    Reg1StationName: station.Reg1StopName || '',
    Reg2StationName: station.Reg2StopName || '',
    fileName: generateStopFileName(station.StopName),
  }));

  // --- Try .NET engine for packet generation (with JS fallback) ---
  const bulkExportRequest2 = await buildBulkExportRequest(routes, stationMapLookup, group, frontSettings, sideSettings, rearSettings, internalSettings);
  console.log('========================================');
  console.log('[EXPORT ZIP] Trying .NET packet engine...');
  console.log('[EXPORT ZIP] Routes:', bulkExportRequest2.Routes.map(r => r.RouteName));
  console.log('[EXPORT ZIP] BoardSettings Front chkReg1:', bulkExportRequest2.BoardSettings?.Front?.ChkReg1);
  console.log('[EXPORT ZIP] BoardSettings Front chkReg2:', bulkExportRequest2.BoardSettings?.Front?.ChkReg2);
  console.log('[EXPORT ZIP] BoardSettings Side chkReg1:', bulkExportRequest2.BoardSettings?.Side?.ChkReg1);
  console.log('[EXPORT ZIP] BoardSettings Side chkReg2:', bulkExportRequest2.BoardSettings?.Side?.ChkReg2);
  console.log('[EXPORT ZIP] === REGIONAL LANGUAGE DATA PER ROUTE ===');
  for (const r of bulkExportRequest2.Routes) {
    console.log(`  Route ${r.RouteName}: SrcName="${r.SrcName}", DesName="${r.DesName}", ViaName="${r.ViaName}"`);
    console.log(`  Route ${r.RouteName}: Reg1Src="${r.Reg1SrcName}", Reg1Des="${r.Reg1DesName}", Reg1Via="${r.Reg1ViaName}"`);
    console.log(`  Route ${r.RouteName}: Reg2Src="${r.Reg2SrcName}", Reg2Des="${r.Reg2DesName}", Reg2Via="${r.Reg2ViaName}"`);
  }
  console.log('[EXPORT ZIP] Station map entries:', bulkExportRequest2.Stops.map(s => `StopName="${s.StopName}", Reg1="${s.Reg1StopName}", Reg2="${s.Reg2StopName}"`));
  console.log('========================================');

  let dotNetError2 = null;
  try {
    const dotNetResult = await packetEngineClient.generateBulkExport(bulkExportRequest2);
    if (dotNetResult && dotNetResult.length > 0) {
      files.push(...dotNetResult);
      fileCount += dotNetResult.length;
      dotNetUsed = true;
      logger.info('[Export] .NET engine generated packets', { fileCount: dotNetResult.length });
      console.log('[EXPORT ZIP] ✅ .NET PACKET ENGINE USED — generated', dotNetResult.length, 'packet files');
    } else {
      dotNetError2 = 'dotNetResult was null or empty';
      console.log('[EXPORT ZIP] ❌ .NET engine returned null/empty result — falling back to JS');
    }
  } catch (err) {
    dotNetError2 = err.message || String(err);
    logger.warn('[Export] .NET engine failed, falling back to JS:', dotNetError2);
    console.log('[EXPORT ZIP] ❌ .NET engine THREW ERROR:', dotNetError2, '— falling back to JS');
  }

  if (!dotNetUsed) {
    logger.info('[Export] Using JS fallback for packet generation');
    console.log('⚠️⚠️⚠️ EXPORT ZIP USING JS FALLBACK ⚠️⚠️⚠️');
    console.log('[EXPORT ZIP] .NET engine was NOT available. Reason:', (dotNetError2 || 'unknown'));
    console.log('[EXPORT ZIP] Check: Is .NET PacketEngine running on port 5155?');
    console.log('[EXPORT ZIP] Check .NET engine console for errors');
  } else {
    console.log('✅✅✅ EXPORT ZIP USING .NET PACKET ENGINE ✅✅✅');
  }

  // Generate route packets
  if (!dotNetUsed) {
  for (const route of routes) {
    const routeName = route.RouteName;

    // Apply SrcDesViaType per-route
    const srcDesViaType2 = getSrcDesViaType(route);
    const frontFields = applySrcDesViaType(route.SrcName || '', route.DesName || '', route.ViaName || '', srcDesViaType2);
    const sideFields = frontFields;
    const rearFields = frontFields;

    // Front board (.fdb)
    const fdbPacket = generateRoutePacket({
      routeNo: route.RouteNo || routeName,
      sourceStn: frontFields.sourceStn,
      destStn: frontFields.destStn,
      viaStn: frontFields.viaStn,
      boardType: PACKET_CONSTANTS.FRONT_DB,
      dataBitmap: frontSettings?.chkReg1 === true || frontSettings?.chkReg2 === true,
      dataSave: route.DataSave ?? frontSettings?.DataSave ?? false,
      routeFont: frontSettings?.RouteFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      routePos: frontSettings?.RoutePos ?? PACKET_CONSTANTS.SCR_FULL,
      routeSpeed: frontSettings?.RouteSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      srcFont: frontSettings?.SrcFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      srcPos: frontSettings?.SrcPos ?? PACKET_CONSTANTS.SCR_FULL,
      srcSpeed: frontSettings?.SrcSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      desFont: frontSettings?.DesFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      desPos: frontSettings?.DesPos ?? PACKET_CONSTANTS.SCR_FULL,
      desSpeed: frontSettings?.DesSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      viaFont: frontSettings?.ViaFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      viaPos: frontSettings?.ViaPos ?? PACKET_CONSTANTS.SCR_FULL,
      viaSpeed: frontSettings?.ViaSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      languages: buildRouteLanguageArray(route, stationMapLookup, frontSettings),
    });
    files.push({ name: `route/${routeName}.fdb`, data: Buffer.from(fdbPacket).toString('hex') });
    fileCount++;

    // Side board (.sdb)
    const sdbPacket = generateRoutePacket({
      routeNo: route.RouteNo || routeName,
      sourceStn: sideFields.sourceStn,
      destStn: sideFields.destStn,
      viaStn: sideFields.viaStn,
      boardType: PACKET_CONSTANTS.SIDE_DB,
      dataBitmap: sideSettings?.chkReg1 === true || sideSettings?.chkReg2 === true,
      dataSave: route.DataSave ?? sideSettings?.DataSave ?? false,
      routeFont: sideSettings?.RouteFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      routePos: sideSettings?.RoutePos ?? PACKET_CONSTANTS.SCR_FULL,
      routeSpeed: sideSettings?.RouteSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      srcFont: sideSettings?.SrcFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      srcPos: sideSettings?.SrcPos ?? PACKET_CONSTANTS.SCR_FULL,
      srcSpeed: sideSettings?.SrcSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      desFont: sideSettings?.DesFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      desPos: sideSettings?.DesPos ?? PACKET_CONSTANTS.SCR_FULL,
      desSpeed: sideSettings?.DesSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      viaFont: sideSettings?.ViaFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      viaPos: sideSettings?.ViaPos ?? PACKET_CONSTANTS.SCR_FULL,
      viaSpeed: sideSettings?.ViaSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      languages: buildRouteLanguageArray(route, stationMapLookup, sideSettings),
    });
    files.push({ name: `route/${routeName}.sdb`, data: Buffer.from(sdbPacket).toString('hex') });
    fileCount++;

    // Rear board (.rdb)
    const rdbPacket = generateRoutePacket({
      routeNo: route.RouteNo || routeName,
      sourceStn: rearFields.sourceStn,
      destStn: rearFields.destStn,
      viaStn: rearFields.viaStn,
      boardType: PACKET_CONSTANTS.REAR_DB,
      dataBitmap: rearSettings?.chkReg1 === true || rearSettings?.chkReg2 === true,
      dataSave: route.DataSave ?? rearSettings?.DataSave ?? false,
      routeFont: rearSettings?.RouteFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      routePos: rearSettings?.RoutePos ?? PACKET_CONSTANTS.SCR_FULL,
      routeSpeed: rearSettings?.RouteSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      srcFont: rearSettings?.SrcFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      srcPos: rearSettings?.SrcPos ?? PACKET_CONSTANTS.SCR_FULL,
      srcSpeed: rearSettings?.SrcSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      desFont: rearSettings?.DesFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      desPos: rearSettings?.DesPos ?? PACKET_CONSTANTS.SCR_FULL,
      desSpeed: rearSettings?.DesSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      viaFont: rearSettings?.ViaFont ?? PACKET_CONSTANTS.FONT_16_REGULAR,
      viaPos: rearSettings?.ViaPos ?? PACKET_CONSTANTS.SCR_FULL,
      viaSpeed: rearSettings?.ViaSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      languages: buildRouteLanguageArray(route, stationMapLookup, rearSettings),
    });
    files.push({ name: `route/${routeName}.rdb`, data: Buffer.from(rdbPacket).toString('hex') });
    fileCount++;
  }
  } // end if (!dotNetUsed) - route packets

  // Generate stop name packets (.cur, .nxt, .arr) - ONLY for stations in the group's routes
  // (GPS filtering was already done before buildBulkExportRequest; reuse those variables)
  // Fetch all stops with extra fields needed for JS fallback stop packets
  const allActiveStationsFiles = naturalSort(
    await prisma.stopDetail.findMany({
      select: { StopName: true, Reg1StopName: true, Reg2StopName: true, Latitude: true, Longitude: true },
    }),
    s => s.StopName
  );

  // Case-insensitive match: keep only stops that appear in route's gpsDataInfo
  const stationDetailsFiles = allActiveStationsFiles.filter(s =>
    routeStationNamesLowerFiles.has(s.StopName.trim().toLowerCase())
  );

  const stationMapFiles = [];
  for (const station of stationDetailsFiles) {
    let fileName = generateStopFileName(station.StopName);
    stationMapFiles.push({
      StationName: station.StopName,
      Reg1StationName: station.Reg1StopName || '',
      Reg2StationName: station.Reg2StopName || '',
      Latitude: station.Latitude,
      Longitude: station.Longitude,
      fileName,
    });
  }

  // Generate .bdc files per route (matches .NET fill_data_longitude_latitude) - only if GPS announce stops exist
  const allStationNamesFiles = stationMapFiles.map(s => s.StationName);
  const voiceFileMapFiles = await buildVoiceFileMap(allStationNamesFiles);

  for (const route of routes) {
    const routeName = route.RouteName;
    const gpsStopsFiles = await prisma.gpsDataInfo.findMany({
      where: { RouteName: routeName },
      orderBy: { id: 'asc' },
    });
    const bdcContent = generateBdcContent(gpsStopsFiles, stationMapFiles, voiceFileMapFiles, frontSettings);
    // Only generate .bdc file if GPS announce stops exist (matches .NET: returns early if announce_cnt == 0)
    if (bdcContent) {
      files.push({ name: `${routeName}.bdc`, data: Buffer.from(bdcContent).toString('hex') });
      fileCount++;
    }
  }

  // Generate stop name packets for all active stations (matches .NET: all stations in stopname folder)
  // .NET generates .cur/.nxt/.arr files for every station, not just GPS-announced stops
  if (!dotNetUsed) {
    const internalFont = internalSettings?.Line1Font || PACKET_CONSTANTS.FONT_8_REGULAR;
  const internalPos = internalSettings?.Line1Pos || PACKET_CONSTANTS.SCR_FULL;
  const internalSpeed = internalSettings?.Line1Speed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD;
  const reg1Enabled = internalSettings?.ChkLang2 || false;
  const reg2Enabled = internalSettings?.ChkLang3 || false;
  const reg1Font = internalSettings?.Reg1Font ?? internalFont;
  const reg1Pos = internalSettings?.Reg1Pos ?? internalPos;
  const reg1Speed = internalSettings?.Reg1Speed ?? internalSpeed;
  const reg2Font = internalSettings?.Reg2Font ?? internalFont;
  const reg2Pos = internalSettings?.Reg2Pos ?? internalPos;
  const reg2Speed = internalSettings?.Reg2Speed ?? internalSpeed;

  for (const station of stationMapFiles) {
    const reg1Name = station.Reg1StationName || '';
    const reg2Name = station.Reg2StationName || '';
    
    // .cur - Current stop - stopname/{fileName}/ subdirectory (matches .NET)
    const curPacket = generateCurPacket({
      stopName: station.StationName,
      nextStopName: '',
      reg1StopName: reg1Name,
      reg2StopName: reg2Name,
      reg1Enabled,
      reg2Enabled,
      fontType: internalFont,
      position: internalPos,
      scrollSpeed: internalSpeed,
      reg1FontType: reg1Font,
      reg1Position: reg1Pos,
      reg1ScrollSpeed: reg1Speed,
      reg2FontType: reg2Font,
      reg2Position: reg2Pos,
      reg2ScrollSpeed: reg2Speed,
    });
    files.push({ name: `stopname/${station.fileName}/${station.fileName}.cur`, data: Buffer.from(curPacket).toString('hex') });
    fileCount++;

    // .nxt - Next stop - stopname/{fileName}/ subdirectory (matches .NET)
    // .NET: next_stop_eng_line1 = line1_stop (StationName) — put on line1, NOT line2
    const nxtPacket = generateCurPacket({
      stopName: station.StationName,
      nextStopName: '',
      reg1StopName: reg1Name,
      reg2StopName: reg2Name,
      reg1Enabled,
      reg2Enabled,
      fontType: internalFont,
      position: internalPos,
      scrollSpeed: internalSpeed,
      reg1FontType: reg1Font,
      reg1Position: reg1Pos,
      reg1ScrollSpeed: reg1Speed,
      reg2FontType: reg2Font,
      reg2Position: reg2Pos,
      reg2ScrollSpeed: reg2Speed,
    });
    files.push({ name: `stopname/${station.fileName}/${station.fileName}.nxt`, data: Buffer.from(nxtPacket).toString('hex') });
    fileCount++;

    // .arr - Arrival stop - stopname/{fileName}/ subdirectory (matches .NET)
    // .NET uses "Arriving Stop Is " + StationName (frmStationNames.cs:4286-4289)
    const arrPacket = generateCurPacket({
      stopName: 'Arriving Stop Is ' + station.StationName,
      nextStopName: '',
      reg1StopName: reg1Name,
      reg2StopName: reg2Name,
      reg1Enabled,
      reg2Enabled,
      fontType: internalFont,
      position: internalPos,
      scrollSpeed: internalSpeed,
      reg1FontType: reg1Font,
      reg1Position: reg1Pos,
      reg1ScrollSpeed: reg1Speed,
      reg2FontType: reg2Font,
      reg2Position: reg2Pos,
      reg2ScrollSpeed: reg2Speed,
    });
    files.push({ name: `stopname/${station.fileName}/${station.fileName}.arr`, data: Buffer.from(arrPacket).toString('hex') });
    fileCount++;
  }
  } // end if (!dotNetUsed) - stop packets

  // Generate slogan packets (.ids)
  if (!dotNetUsed) {
  const frontSloganIds2 = group.FrontSloganIds
    ? group.FrontSloganIds.split(',').map(s => s.trim()).filter(Boolean)
    : [];
  const sideSloganIds2 = group.SideSloganIds
    ? group.SideSloganIds.split(',').map(s => s.trim()).filter(Boolean)
    : [];
  const rearSloganIds2 = group.RearSloganIds
    ? group.RearSloganIds.split(',').map(s => s.trim()).filter(Boolean)
    : [];
  const internalSloganIds2 = group.InternalSloganIds
    ? group.InternalSloganIds.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  const allSloganIds2 = [...new Set([
    ...frontSloganIds2, ...sideSloganIds2, ...rearSloganIds2, ...internalSloganIds2,
  ])];

  if (allSloganIds2.length > 0) {
    const slogans = naturalSort(
      await prisma.sloganInternalDetail.findMany({
        where: { SloganIDName: { in: allSloganIds2 } },
      }),
      s => s.SloganIDName
    );

    for (const slogan of slogans) {
      const settings = getSloganSettings(slogan.DisplayType, frontSettings, sideSettings, rearSettings, internalSettings);
      const idsPacket = generateSloganPacket({
        sloganText: slogan.SloganText || '',
        boardType: getSloganBoardType(slogan.DisplayType),
        dataSave: slogan.DataSave || false,
        fontType: settings.font,
        position: settings.position,
        scrollSpeed: settings.speed,
      });
      files.push({ name: `${slogan.SloganIDName}.ids`, data: Buffer.from(idsPacket).toString('hex') });
      fileCount++;
    }
  }
  } // end if (!dotNetUsed) - slogan packets

  // Generate text files
  fileCount += await generateTextFilesToFiles(files, group, routes, stationMapFiles, version);

  // Generate FILECOPY.LST (manifest)
  const manifestContent = files.map(f => f.name).join('\n');
  files.push({ name: 'FILECOPY.LST', data: Buffer.from(manifestContent).toString('hex') });
  fileCount++;

  logger.info('Export files completed', {
    groupId,
    fileCount,
  });

  return { files, fileCount };
}

/**
 * Get list of groups available for export
 */
export async function getExportableGroups() {
  const groups = naturalSort(
    await prisma.groupDetail.findMany({}),
    g => g.GroupName
  );

  return groups.map(g => ({
    id: g.GroupName,
    groupName: g.GroupName,
    versionNo: g.VersionNo,
    routeCount: g.RouteNames ? g.RouteNames.split(',').filter(Boolean).length : 0,
    frontSloganCount: g.FrontSloganIds ? g.FrontSloganIds.split(',').filter(Boolean).length : 0,
    sideSloganCount: g.SideSloganIds ? g.SideSloganIds.split(',').filter(Boolean).length : 0,
    rearSloganCount: g.RearSloganIds ? g.RearSloganIds.split(',').filter(Boolean).length : 0,
    internalSloganCount: g.InternalSloganIds ? g.InternalSloganIds.split(',').filter(Boolean).length : 0,
  }));
}

/**
 * Diagnostic: Dump all input data used for packet generation of a specific route.
 * Returns data in a structured format that can be compared against .NET BRIS.
 *
 * @param {string} groupId - Group ID (GroupName)
 * @param {string} routeName - Route name to inspect
 * @returns {Promise<object>} Diagnostic comparison data
 */
export async function getExportDataDiagnostics(groupId, routeName) {
  const group = await prisma.groupDetail.findUnique({
    where: { GroupName: groupId },
  });
  if (!group) throw new Error('Group not found');

  const route = await prisma.routeDetail.findUnique({
    where: { RouteName: routeName },
  });
  if (!route) throw new Error('Route not found');

  const frontSettings = await prisma.frontDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });
  const sideSettings = await prisma.sideDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });
  const rearSettings = await prisma.rearDisplayBoard.findFirst({
    where: { GroupId: group.GroupName },
  });

  const allStops = await prisma.stopDetail.findMany({});
  const stationMapLookup = allStops.map(s => ({
    StationName: s.StopName,
    Reg1StationName: s.Reg1StopName || '',
    Reg2StationName: s.Reg2StopName || '',
  }));

  const srcDesViaType = getSrcDesViaType(route);
  const frontFields = applySrcDesViaType(route.SrcName || '', route.DesName || '', route.ViaName || '', srcDesViaType);
  const languages = buildRouteLanguageArray(route, stationMapLookup, frontSettings);

  return {
    // Raw database records
    route: {
      RouteName: route.RouteName,
      RouteNo: route.RouteNo,
      SrcName: route.SrcName,
      DesName: route.DesName,
      ViaName: route.ViaName,
      Reg1SrcName: route.Reg1SrcName,
      Reg1DesName: route.Reg1DesName,
      Reg1ViaName: route.Reg1ViaName,
      Reg2SrcName: route.Reg2SrcName,
      Reg2DesName: route.Reg2DesName,
      Reg2ViaName: route.Reg2ViaName,
      DataSave: route.DataSave,
      chkRegRouteLang1: route.chkRegRouteLang1,
      chkRegRouteLang2: route.chkRegRouteLang2,
      SrcDesViaType: srcDesViaType,
    },
    boardSettings: {
      Front: {
        chkEnglish: frontSettings?.chkEnglish,
        chkReg1: frontSettings?.chkReg1,
        chkReg2: frontSettings?.chkReg2,
        ChkRoute: frontSettings?.ChkRoute,
        ChkSrc: frontSettings?.ChkSrc,
        ChkDes: frontSettings?.ChkDes,
        ChkVia: frontSettings?.ChkVia,
        RouteFont: frontSettings?.RouteFont,
        RoutePos: frontSettings?.RoutePos,
        RouteSpeed: frontSettings?.RouteSpeed,
        SrcFont: frontSettings?.SrcFont,
        SrcPos: frontSettings?.SrcPos,
        SrcSpeed: frontSettings?.SrcSpeed,
        DesFont: frontSettings?.DesFont,
        DesPos: frontSettings?.DesPos,
        DesSpeed: frontSettings?.DesSpeed,
        ViaFont: frontSettings?.ViaFont,
        ViaPos: frontSettings?.ViaPos,
        ViaSpeed: frontSettings?.ViaSpeed,
        DataSave: frontSettings?.DataSave,
      },
    },
    // Processed data — what actually goes into generateRoutePacket for .fdb
    processedFdbPacket: {
      routeNo: route.RouteNo || routeName,
      sourceStn: frontFields.sourceStn,
      destStn: frontFields.destStn,
      viaStn: frontFields.viaStn,
      boardType: PACKET_CONSTANTS.FRONT_DB,
      dataBitmap: frontSettings?.chkReg1 === true || frontSettings?.chkReg2 === true,
      dataSave: route.DataSave || frontSettings?.DataSave || false,
      routeFont: frontSettings?.RouteFont || PACKET_CONSTANTS.FONT_16_BOLD,
      routePos: frontSettings?.RoutePos || PACKET_CONSTANTS.ROUTE_LFT_FULL,
      routeSpeed: frontSettings?.RouteSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      srcFont: frontSettings?.SrcFont || PACKET_CONSTANTS.FONT_16_BOLD,
      srcPos: frontSettings?.SrcPos || PACKET_CONSTANTS.SCR_FULL,
      srcSpeed: frontSettings?.SrcSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      desFont: frontSettings?.DesFont || PACKET_CONSTANTS.FONT_16_BOLD,
      desPos: frontSettings?.DesPos || PACKET_CONSTANTS.SCR_FULL,
      desSpeed: frontSettings?.DesSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      viaFont: frontSettings?.ViaFont || PACKET_CONSTANTS.FONT_16_BOLD,
      viaPos: frontSettings?.ViaPos || PACKET_CONSTANTS.VIA_FULL,
      viaSpeed: frontSettings?.ViaSpeed || PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
      languages: languages,
    },
    // Station map (regional name lookups)
    stationMap: stationMapLookup.filter(s => {
      const names = [route.SrcName, route.DesName, route.ViaName].map(n => (n || '').toLowerCase());
      return names.includes(s.StationName.toLowerCase());
    }),
  };
}

export default {
  generateGroupExport,
  generateGroupFiles,
  getExportableGroups,
  getExportDataDiagnostics,
};