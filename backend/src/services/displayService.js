/**
 * Display Service (Fixed + Stable Version)
 */

import displayRepository from '../repositories/displayRepository.js';
import routeRepository from '../repositories/routeRepository.js';
import groupRepository from '../repositories/groupRepository.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';
import { sendDisplayDataToHardware } from '../hardware/serialService.js';
import packetEngineClient from '../services/packetEngineClient.js';
import prisma from '../config/database.js';
import { DEVICE_ADDRESSES } from '../utils/constants.js';
import serialServiceInstance from '../hardware/serialService.js';

const VALID_BOARD_TYPES = ['front', 'rear', 'side', 'internal'];

// Board type constants matching .NET PacketBuilder
const BOARD_TYPE_FRONT = 0;
const BOARD_TYPE_SIDE = 1;
const BOARD_TYPE_REAR = 2;
const BOARD_TYPE_INTERNAL = 3;

// Default display config fallback
const DEFAULT_DISPLAY_CONFIG = {
  ChkRoute: true, ChkSrc: true, ChkDes: true, ChkVia: true,
  RoutePos: 9, RouteFont: 1, RouteSpeed: 8,
  SrcPos: 2, SrcFont: 0, SrcSpeed: 8,
  DesPos: 0, DesFont: 0, DesSpeed: 8,
  ViaPos: 0, ViaFont: 0, ViaSpeed: 8,
  chkEnglish: true, chkReg1: false, chkReg2: false,
};

/**
 * Validate board type
 */
const validateBoardType = (boardType) => {
  if (!VALID_BOARD_TYPES.includes(boardType)) {
    throw new ApiError(400, `Invalid boardType: ${boardType}`);
  }
};

/**
 * GET single config
 */
export const getDisplayConfig = async (routeName, boardType) => {
  validateBoardType(boardType);

  const route = await routeRepository.findByRouteName(routeName);
  if (!route) throw new ApiError(404, `Route '${routeName}' not found`);

  let config;

  switch (boardType) {
    case 'front':
      config = await displayRepository.findFrontByRoute(routeName);
      break;
    case 'rear':
      config = await displayRepository.findRearByRoute(routeName);
      break;
    case 'side':
      config = await displayRepository.findSideByRoute(routeName);
      break;
    case 'internal':
      config = await displayRepository.findInternalByRoute(routeName);
      break;
  }

  if (!config) {
    throw new ApiError(404, `No ${boardType} config found for ${routeName}`);
  }

  return config;
};

/**
 * GET all configs
 */
export const getAllDisplayConfigs = async (routeName) => {
  const route = await routeRepository.findByRouteName(routeName);
  if (!route) throw new ApiError(404, `Route '${routeName}' not found`);

  const [front, rear, side, internal] = await Promise.all([
    displayRepository.findFrontByRoute(routeName),
    displayRepository.findRearByRoute(routeName),
    displayRepository.findSideByRoute(routeName),
    displayRepository.findInternalByRoute(routeName),
  ]);

  return {
    routeName,
    displays: { front, rear, side, internal },
  };
};

/**
 * CREATE config
 */
export const createDisplayConfig = async (boardType, routeName, configData) => {
  validateBoardType(boardType);

  console.log('=== CREATE DISPLAY SERVICE DEBUG ===');
  console.log('boardType:', boardType);
  console.log('routeName:', routeName);
  console.log('configData:', JSON.stringify(configData, null, 2));

  // Try to find route, but don't fail if not found (GroupId-based saves)
  let route = null;
  try {
    route = await routeRepository.findByRouteName(routeName);
  } catch (e) {
    console.log('Route not found, proceeding with GroupId-based save');
  }

  // Map frontend field names to Prisma field names
  const mappedData = {};
  for (const [key, value] of Object.entries(configData)) {
    // Map regional language fields: Reg1ChkRoute -> ChkReg1Route
    if (key.startsWith('Reg1Chk')) {
      mappedData['Chk' + key.substring(4)] = value;
    } else if (key.startsWith('Reg2Chk')) {
      mappedData['Chk' + key.substring(4)] = value;
    } else {
      mappedData[key] = value;
    }
  }

  // Expand generic regional fields to per-element fields
  if (mappedData.Reg1Pos !== undefined) {
    mappedData.Reg1RoutePos = mappedData.Reg1Pos;
    mappedData.Reg1SrcPos = mappedData.Reg1Pos;
    mappedData.Reg1DesPos = mappedData.Reg1Pos;
    mappedData.Reg1ViaPos = mappedData.Reg1Pos;
  }
  if (mappedData.Reg1Font !== undefined) {
    mappedData.Reg1RouteFont = mappedData.Reg1Font;
    mappedData.Reg1SrcFont = mappedData.Reg1Font;
    mappedData.Reg1DesFont = mappedData.Reg1Font;
    mappedData.Reg1ViaFont = mappedData.Reg1Font;
  }
  if (mappedData.Reg1Speed !== undefined) {
    mappedData.Reg1RouteSpeed = mappedData.Reg1Speed;
    mappedData.Reg1SrcSpeed = mappedData.Reg1Speed;
    mappedData.Reg1DesSpeed = mappedData.Reg1Speed;
    mappedData.Reg1ViaSpeed = mappedData.Reg1Speed;
  }
  if (mappedData.Reg2Pos !== undefined) {
    mappedData.Reg2RoutePos = mappedData.Reg2Pos;
    mappedData.Reg2SrcPos = mappedData.Reg2Pos;
    mappedData.Reg2DesPos = mappedData.Reg2Pos;
    mappedData.Reg2ViaPos = mappedData.Reg2Pos;
  }
  if (mappedData.Reg2Font !== undefined) {
    mappedData.Reg2RouteFont = mappedData.Reg2Font;
    mappedData.Reg2SrcFont = mappedData.Reg2Font;
    mappedData.Reg2DesFont = mappedData.Reg2Font;
    mappedData.Reg2ViaFont = mappedData.Reg2Font;
  }
  if (mappedData.Reg2Speed !== undefined) {
    mappedData.Reg2RouteSpeed = mappedData.Reg2Speed;
    mappedData.Reg2SrcSpeed = mappedData.Reg2Speed;
    mappedData.Reg2DesSpeed = mappedData.Reg2Speed;
    mappedData.Reg2ViaSpeed = mappedData.Reg2Speed;
  }

  const data = {
    ...mappedData,
    RouteNo: routeName,
    GroupId: mappedData.GroupId || routeName,
  };

  console.log('Mapped data for Prisma:', JSON.stringify(data, null, 2));

  // Filter to only include valid Prisma fields for the target model
  const prismaData = filterPrismaFields(boardType, data);
  console.log('Filtered Prisma data:', JSON.stringify(prismaData, null, 2));

  let result;

  switch (boardType) {
    case 'front':
      result = await displayRepository.createFront(prismaData);
      break;
    case 'rear':
      result = await displayRepository.createRear(prismaData);
      break;
    case 'side':
      result = await displayRepository.createSide(prismaData);
      break;
    case 'internal':
      result = await displayRepository.createInternal(prismaData);
      break;
  }

  logger.info('Display created', { routeName, boardType });
  return result;
};

/**
 * Save (upsert) display config by GroupId - matches .NET behavior
 * If config exists for GroupId, update it; otherwise create new
 */
export const saveDisplayConfig = async (boardType, groupId, configData) => {
  validateBoardType(boardType);

  // Map frontend field names to Prisma field names
  const mappedData = {};
  for (const [key, value] of Object.entries(configData)) {
    if (key.startsWith('Reg1Chk')) {
      mappedData['Chk' + key.substring(4)] = value;
    } else if (key.startsWith('Reg2Chk')) {
      mappedData['Chk' + key.substring(4)] = value;
    } else {
      mappedData[key] = value;
    }
  }

  // Expand generic regional fields to per-element fields
  if (mappedData.Reg1Pos !== undefined) {
    mappedData.Reg1RoutePos = mappedData.Reg1Pos;
    mappedData.Reg1SrcPos = mappedData.Reg1Pos;
    mappedData.Reg1DesPos = mappedData.Reg1Pos;
    mappedData.Reg1ViaPos = mappedData.Reg1Pos;
  }
  if (mappedData.Reg1Font !== undefined) {
    mappedData.Reg1RouteFont = mappedData.Reg1Font;
    mappedData.Reg1SrcFont = mappedData.Reg1Font;
    mappedData.Reg1DesFont = mappedData.Reg1Font;
    mappedData.Reg1ViaFont = mappedData.Reg1Font;
  }
  if (mappedData.Reg1Speed !== undefined) {
    mappedData.Reg1RouteSpeed = mappedData.Reg1Speed;
    mappedData.Reg1SrcSpeed = mappedData.Reg1Speed;
    mappedData.Reg1DesSpeed = mappedData.Reg1Speed;
    mappedData.Reg1ViaSpeed = mappedData.Reg1Speed;
  }
  if (mappedData.Reg2Pos !== undefined) {
    mappedData.Reg2RoutePos = mappedData.Reg2Pos;
    mappedData.Reg2SrcPos = mappedData.Reg2Pos;
    mappedData.Reg2DesPos = mappedData.Reg2Pos;
    mappedData.Reg2ViaPos = mappedData.Reg2Pos;
  }
  if (mappedData.Reg2Font !== undefined) {
    mappedData.Reg2RouteFont = mappedData.Reg2Font;
    mappedData.Reg2SrcFont = mappedData.Reg2Font;
    mappedData.Reg2DesFont = mappedData.Reg2Font;
    mappedData.Reg2ViaFont = mappedData.Reg2Font;
  }
  if (mappedData.Reg2Speed !== undefined) {
    mappedData.Reg2RouteSpeed = mappedData.Reg2Speed;
    mappedData.Reg2SrcSpeed = mappedData.Reg2Speed;
    mappedData.Reg2DesSpeed = mappedData.Reg2Speed;
    mappedData.Reg2ViaSpeed = mappedData.Reg2Speed;
  }

  const data = {
    ...mappedData,
    GroupId: groupId,
  };

  // Filter to only include valid Prisma fields for the target model
  const prismaData = filterPrismaFields(boardType, data);

  let result;

  switch (boardType) {
    case 'front':
      result = await displayRepository.upsertFrontByGroup(groupId, prismaData);
      break;
    case 'rear':
      result = await displayRepository.upsertRearByGroup(groupId, prismaData);
      break;
    case 'side':
      result = await displayRepository.upsertSideByGroup(groupId, prismaData);
      break;
    case 'internal':
      result = await displayRepository.upsertInternalByGroup(groupId, prismaData);
      break;
  }

  logger.info('Display saved (upsert)', { groupId, boardType });
  return result;
};

/**
 * GET all display configs by groupId
 */
export const getAllDisplayConfigsByGroup = async (groupId) => {
  if (!groupId) throw new ApiError(400, 'groupId is required');

  const [front, rear, side, internal] = await Promise.all([
    displayRepository.findFrontByGroup(groupId),
    displayRepository.findRearByGroup(groupId),
    displayRepository.findSideByGroup(groupId),
    displayRepository.findInternalByGroup(groupId),
  ]);

  return {
    groupId,
    displays: { front, rear, side, internal },
  };
};

// Filter data to only include valid Prisma fields for each model
function filterPrismaFields(boardType, data) {
  const validFields = {
    front: ['ChkRoute', 'ChkSrc', 'ChkDes', 'ChkVia', 'ChkSrcScroll', 'ChkDesScroll', 'ChkViaScroll',
      'RoutePos', 'RouteFont', 'RouteSpeed', 'SrcPos', 'SrcFont', 'SrcSpeed', 'DesPos', 'DesFont', 'DesSpeed',
      'ViaPos', 'ViaFont', 'ViaSpeed', 'RouteNo', 'DefaultSettings', 'GroupId',
      'ChkReg1Route', 'ChkReg1Src', 'ChkReg1Des', 'ChkReg1Via',
      'ChkReg1SrcScroll', 'ChkReg1DesScroll', 'ChkReg1ViaScroll',
      'Reg1RoutePos', 'Reg1RouteFont', 'Reg1RouteSpeed', 'Reg1SrcPos', 'Reg1SrcFont', 'Reg1SrcSpeed',
      'Reg1DesPos', 'Reg1DesFont', 'Reg1DesSpeed', 'Reg1ViaPos', 'Reg1ViaFont', 'Reg1ViaSpeed',
      'ChkReg2Route', 'ChkReg2Src', 'ChkReg2Des', 'ChkReg2Via',
      'ChkReg2SrcScroll', 'ChkReg2DesScroll', 'ChkReg2ViaScroll',
      'Reg2RoutePos', 'Reg2RouteFont', 'Reg2RouteSpeed', 'Reg2SrcPos', 'Reg2SrcFont', 'Reg2SrcSpeed',
      'Reg2DesPos', 'Reg2DesFont', 'Reg2DesSpeed', 'Reg2ViaPos', 'Reg2ViaFont', 'Reg2ViaSpeed',
      'BoardType', 'DataSave', 'chkEnglish', 'chkReg1', 'chkReg2'],
    rear: ['ChkRoute', 'ChkSrc', 'ChkDes', 'ChkVia', 'ChkSrcScroll', 'ChkDesScroll', 'ChkViaScroll',
      'RoutePos', 'RouteFont', 'RouteSpeed', 'SrcPos', 'SrcFont', 'SrcSpeed', 'DesPos', 'DesFont', 'DesSpeed',
      'ViaPos', 'ViaFont', 'ViaSpeed', 'RouteNo', 'DefaultSettings', 'GroupId',
      'ChkReg1Route', 'ChkReg1Src', 'ChkReg1Des', 'ChkReg1Via',
      'ChkReg1SrcScroll', 'ChkReg1DesScroll', 'ChkReg1ViaScroll',
      'Reg1RoutePos', 'Reg1RouteFont', 'Reg1RouteSpeed', 'Reg1SrcPos', 'Reg1SrcFont', 'Reg1SrcSpeed',
      'Reg1DesPos', 'Reg1DesFont', 'Reg1DesSpeed', 'Reg1ViaPos', 'Reg1ViaFont', 'Reg1ViaSpeed',
      'ChkReg2Route', 'ChkReg2Src', 'ChkReg2Des', 'ChkReg2Via',
      'ChkReg2SrcScroll', 'ChkReg2DesScroll', 'ChkReg2ViaScroll',
      'Reg2RoutePos', 'Reg2RouteFont', 'Reg2RouteSpeed', 'Reg2SrcPos', 'Reg2SrcFont', 'Reg2SrcSpeed',
      'Reg2DesPos', 'Reg2DesFont', 'Reg2DesSpeed', 'Reg2ViaPos', 'Reg2ViaFont', 'Reg2ViaSpeed',
      'BoardType', 'DataSave', 'chkEnglish', 'chkReg1', 'chkReg2'],
    side: ['ChkRoute', 'ChkSrc', 'ChkDes', 'ChkVia', 'ChkSrcScroll', 'ChkDesScroll', 'ChkViaScroll',
      'RoutePos', 'RouteFont', 'RouteSpeed', 'SrcPos', 'SrcFont', 'SrcSpeed', 'DesPos', 'DesFont', 'DesSpeed',
      'ViaPos', 'ViaFont', 'ViaSpeed', 'RouteNo', 'DefaultSettings', 'GroupId',
      'ChkReg1Route', 'ChkReg1Src', 'ChkReg1Des', 'ChkReg1Via',
      'ChkReg1SrcScroll', 'ChkReg1DesScroll', 'ChkReg1ViaScroll',
      'Reg1RoutePos', 'Reg1RouteFont', 'Reg1RouteSpeed', 'Reg1SrcPos', 'Reg1SrcFont', 'Reg1SrcSpeed',
      'Reg1DesPos', 'Reg1DesFont', 'Reg1DesSpeed', 'Reg1ViaPos', 'Reg1ViaFont', 'Reg1ViaSpeed',
      'ChkReg2Route', 'ChkReg2Src', 'ChkReg2Des', 'ChkReg2Via',
      'ChkReg2SrcScroll', 'ChkReg2DesScroll', 'ChkReg2ViaScroll',
      'Reg2RoutePos', 'Reg2RouteFont', 'Reg2RouteSpeed', 'Reg2SrcPos', 'Reg2SrcFont', 'Reg2SrcSpeed',
      'Reg2DesPos', 'Reg2DesFont', 'Reg2DesSpeed', 'Reg2ViaPos', 'Reg2ViaFont', 'Reg2ViaSpeed',
      'BoardType', 'DataSave', 'chkEnglish', 'chkReg1', 'chkReg2'],
    internal: ['ChkLang1', 'ChkLang2', 'ChkLang3', 'ChkLine1', 'ChkLine2',
      'Line1Pos', 'Line1Font', 'Line1Speed', 'Line2Pos', 'Line2Font', 'Line2Speed',
      'Reg1Pos', 'Reg1Font', 'Reg1Speed', 'Reg2Pos', 'Reg2Font', 'Reg2Speed',
      'DefaultSettings', 'GroupId', 'StopName'],
  };

  const fields = validFields[boardType] || validFields.front;
  const filtered = {};
  for (const field of fields) {
    if (data[field] !== undefined) {
      filtered[field] = data[field];
    }
  }
  return filtered;
}

/**
 * UPDATE config
 */
export const updateDisplayConfig = async (boardType, routeName, configData) => {
  validateBoardType(boardType);

  const route = await routeRepository.findByRouteName(routeName);
  if (!route) throw new ApiError(404, `Route '${routeName}' not found`);

  const { Id, RouteNo, BoardType, ...updateData } = configData;

  let result;

  switch (boardType) {
    case 'front':
      result = await displayRepository.updateFront(routeName, updateData);
      break;
    case 'rear':
      result = await displayRepository.updateRear(routeName, updateData);
      break;
    case 'side':
      result = await displayRepository.updateSide(routeName, updateData);
      break;
    case 'internal':
      result = await displayRepository.updateInternal(routeName, updateData);
      break;
  }

  return result;
};

/**
 * DELETE (soft)
 */
export const deleteDisplayConfig = async (boardType, routeName) => {
  validateBoardType(boardType);

  const route = await routeRepository.findByRouteName(routeName);
  if (!route) throw new ApiError(404, `Route '${routeName}' not found`);

  let result;

  switch (boardType) {
    case 'front':
      result = await displayRepository.updateFront(routeName, { DataSave: false });
      break;
    case 'rear':
      result = await displayRepository.updateRear(routeName, { DataSave: false });
      break;
    case 'side':
      result = await displayRepository.updateSide(routeName, { DataSave: false });
      break;
    case 'internal':
      result = await displayRepository.updateInternal(routeName, { DataSave: false });
      break;
  }

  return { message: 'Deleted successfully' };
};

/**
 * PREVIEW
 */
export const previewDisplay = async (type, configData) => {
  validateBoardType(type);

  const packet = prepareDisplayPacket(type, configData);

  const result = await sendDisplayDataToHardware(type, packet);

  return {
    type,
    sent: result?.sent || false,
  };
};

/**
 * SYNC - Sends complete route data to display boards
 * Generates proper packets using packetEngineClient with route info
 * (route number, source, destination, via station names)
 */
export const syncDisplays = async (groupId) => {
  // Fix: use groupRepository instead of routeRepository for group lookup
  const group = await groupRepository.findById(groupId);
  if (!group) throw new ApiError(404, 'Group not found');

  // Get display configs for the group (use GroupId-based lookup)
  const [frontConfig, rearConfig, sideConfig, internalConfig] = await Promise.all([
    displayRepository.findFrontByGroup(groupId),
    displayRepository.findRearByGroup(groupId),
    displayRepository.findSideByGroup(groupId),
    displayRepository.findInternalByGroup(groupId),
  ]);

  // Merge display configs with defaults for packet generation
  const getDisplayConfig = (config) => ({ ...DEFAULT_DISPLAY_CONFIG, ...(config || {}) });

  const syncResults = [];

  // Get routes from the group (RouteNames is comma-separated in GroupDetail)
  const routeNames = group.RouteNames ? group.RouteNames.split(',').map(r => r.trim()).filter(Boolean) : [];

  // If the group has specific routes, sync each one;
  // otherwise sync using the group-level display configs only
  for (const routeName of routeNames) {
    try {
      const routeInfo = await routeRepository.findByRouteName(routeName);
      if (!routeInfo) {
        logger.warn('[syncDisplays] Route not found, skipping', { routeName });
        continue;
      }

      // Combine src/des/via fields (SrcDesViaType field removed from schema)
      const combined = {
        sourceStn: routeInfo.SrcName || '',
        destStn: routeInfo.DesName || '',
        viaStn: routeInfo.ViaName || '',
      };

      const routeNo = routeInfo.RouteNo || routeInfo.RouteName;

      // Build packet data for each board type
      const buildPacketData = (displayConfig, boardType) => {
        const config = getDisplayConfig(displayConfig);
        const languages = [];
        if (config.chkEnglish) {
          languages.push({
            Code: 'en',
            RouteNo,
            SourceStn: combined.sourceStn,
            DestStn: combined.destStn,
            ViaStn: combined.viaStn,
          });
        }

        return {
          RouteNo,
          SourceStn: combined.sourceStn,
          DestStn: combined.destStn,
          ViaStn: combined.viaStn,
          BoardType: boardType,
          RouteFont: config.RouteFont ?? DEFAULT_DISPLAY_CONFIG.RouteFont,
          RoutePos: config.RoutePos ?? DEFAULT_DISPLAY_CONFIG.RoutePos,
          RouteSpeed: config.RouteSpeed ?? DEFAULT_DISPLAY_CONFIG.RouteSpeed,
          SrcFont: config.SrcFont ?? DEFAULT_DISPLAY_CONFIG.SrcFont,
          SrcPos: config.SrcPos ?? DEFAULT_DISPLAY_CONFIG.SrcPos,
          SrcSpeed: config.SrcSpeed ?? DEFAULT_DISPLAY_CONFIG.SrcSpeed,
          DesFont: config.DesFont ?? DEFAULT_DISPLAY_CONFIG.DesFont,
          DesPos: config.DesPos ?? DEFAULT_DISPLAY_CONFIG.DesPos,
          DesSpeed: config.DesSpeed ?? DEFAULT_DISPLAY_CONFIG.DesSpeed,
          ViaFont: config.ViaFont ?? DEFAULT_DISPLAY_CONFIG.ViaFont,
          ViaPos: config.ViaPos ?? DEFAULT_DISPLAY_CONFIG.ViaPos,
          ViaSpeed: config.ViaSpeed ?? DEFAULT_DISPLAY_CONFIG.ViaSpeed,
          DataSave: true,
          DataBitmap: false,
          Languages: languages,
        };
      };

      // Generate and send packets for each board type that has a config
      const boardConfigs = {
        front: { config: frontConfig, boardType: BOARD_TYPE_FRONT, label: 'FDB' },
        side: { config: sideConfig, boardType: BOARD_TYPE_SIDE, label: 'SDB' },
        rear: { config: rearConfig, boardType: BOARD_TYPE_REAR, label: 'RDB' },
      };

      for (const [boardLabel, boardInfo] of Object.entries(boardConfigs)) {
        if (!boardInfo.config) continue;

        try {
          const packetData = buildPacketData(boardInfo.config, boardInfo.boardType);
          const packet = await packetEngineClient.generateRoutePacket(packetData);
          await serialServiceInstance.sendData(packet);
          logger.info(`[${boardInfo.label}] Route packet sent for ${routeName}`);
          // Delay between board transmissions for stability
          await new Promise(resolve => setTimeout(resolve, 50));
          syncResults.push({ board: boardLabel, route: routeName, success: true });
        } catch (err) {
          logger.error(`[${boardInfo.label}] Failed to send route ${routeName}:`, err.message);
          syncResults.push({ board: boardLabel, route: routeName, success: false, error: err.message });
        }
      }
    } catch (err) {
      logger.error('[syncDisplays] Failed to sync route:', err.message);
    }
  }

  // If no routes in group, sync using group-level configs only (without route data)
  if (routeNames.length === 0) {
    logger.warn('[syncDisplays] No routes in group, sending display config only', { groupId });
    const boardConfigs = {
      front: { config: frontConfig, boardType: BOARD_TYPE_FRONT },
      side: { config: sideConfig, boardType: BOARD_TYPE_SIDE },
      rear: { config: rearConfig, boardType: BOARD_TYPE_REAR },
    };

    for (const [boardLabel, boardInfo] of Object.entries(boardConfigs)) {
      if (!boardInfo.config) continue;
      try {
        const packet = prepareDisplayPacket(boardLabel, boardInfo.config);
        await sendDisplayDataToHardware(boardLabel, packet);
        syncResults.push({ board: boardLabel, success: true, configOnly: true });
      } catch (err) {
        logger.error(`[${boardLabel}] Failed to send display config:`, err.message);
        syncResults.push({ board: boardLabel, success: false, error: err.message });
      }
    }
  }

  const successCount = syncResults.filter(r => r.success).length;
  logger.info('[syncDisplays] Completed', {
    groupId,
    totalRoutes: routeNames.length,
    synced: syncResults.length,
    successCount,
  });

  return {
    groupId,
    synced: true,
    routesSynced: routeNames.length,
    successCount,
    totalAttempts: syncResults.length,
    details: syncResults,
  };
};

/**
 * PACKET BUILDER (UNCHANGED BUT SAFE)
 */
const prepareDisplayPacket = (type, configData) => {
  const header = [0xAA, 0xCC];
  const data = [...header];

  const addrMap = {
    front: 0x02,
    rear: 0x04,
    side: 0x03,
    internal: 0x05,
  };

  data.push(addrMap[type] || 0x00);

  data.push(
    configData.RouteFont || 0,
    configData.RoutePos || 0,
    configData.RouteSpeed || 1,
    configData.SrcFont || 0,
    configData.SrcPos || 0,
    configData.SrcSpeed || 1,
    configData.DesFont || 0,
    configData.DesPos || 0,
    configData.DesSpeed || 1,
    configData.ViaFont || 0,
    configData.ViaPos || 0,
    configData.ViaSpeed || 1
  );

  const lang =
    (configData.chkEnglish ? 1 : 0) |
    (configData.chkReg1 ? 2 : 0) |
    (configData.chkReg2 ? 4 : 0);

  data.push(lang);

  return Buffer.from(data);
};

/**
 * Board Address Management
 * Port of frmBrdAddress.cs — manages serial board addresses per group
 * Bus types: 0=Normal, 1=Articulated, 2=Custom
 */

// Bus type constants (port of frmBusProject.NORMAL/ARTICULATED/CUSTOM_BUS_TYPE)
const BUS_TYPES = { NORMAL: 0, ARTICULATED: 1, CUSTOM: 2 };

/**
 * Get board address configuration for a group
 */
export const getBoardAddress = async (groupId) => {
  if (!groupId) throw new ApiError(400, 'groupId is required');

  const brdAddress = await prisma.brdAddress.findUnique({
    where: { GroupId: groupId }
  });

  if (!brdAddress) {
    return null;
  }

  // Format response with address arrays (matching .NET brd_address structure)
  const fdAddr = brdAddress.FdAddr.split(',').map(Number);
  const sdAddr = brdAddress.SdAddr.split(',').map(Number);
  const rdAddr = brdAddress.RdAddr.split(',').map(Number);
  const idAddr = brdAddress.IdAddr.split(',').map(Number);

  const result = {
    groupId: brdAddress.GroupId,
    busType: brdAddress.BusType,
    fd_addr: fdAddr,
    sd_addr: sdAddr,
    rd_addr: rdAddr,
    id_addr: idAddr,
    fd_addr_cnt: fdAddr.length,
    sd_addr_cnt: sdAddr.length,
    rd_addr_cnt: rdAddr.length,
    id_addr_cnt: idAddr.length
  };

  // Include articulated addresses for articulated bus type
  if (brdAddress.BusType === BUS_TYPES.ARTICULATED && brdAddress.SdArtAddr && brdAddress.IdArtAddr) {
    result.sd_art_addr = parseInt(brdAddress.SdArtAddr);
    result.id_art_addr = parseInt(brdAddress.IdArtAddr);
  }

  return result;
};

/**
 * Save board address configuration
 * Supports presets (Normal, Articulated) and custom addresses
 * Port of frmBrdAddress.cs write_brdaddr_details_db()
 */
export const saveBoardAddress = async (groupId, boardAddressData) => {
  if (!groupId) throw new ApiError(400, 'groupId is required');

  const { busType, fdAddr, sdAddr, rdAddr, idAddr, sdArtAddr, idArtAddr } = boardAddressData;

  // Validate bus type
  if (![BUS_TYPES.NORMAL, BUS_TYPES.ARTICULATED, BUS_TYPES.CUSTOM].includes(busType)) {
    throw new ApiError(400, `Invalid busType: ${busType}. Must be 0 (Normal), 1 (Articulated), or 2 (Custom)`);
  }

  // Handle preset bus types
  if (busType === BUS_TYPES.NORMAL) {
    // Normal: 1 front, 1 side, 1 rear, 1 internal
    return await prisma.brdAddress.upsert({
      where: { GroupId: groupId },
      update: {
        BusType: BUS_TYPES.NORMAL,
        FdAddr: String(DEVICE_ADDRESSES.FD_ADDR),
        SdAddr: String(DEVICE_ADDRESSES.SD_ADDR),
        RdAddr: String(DEVICE_ADDRESSES.RD_ADDR),
        IdAddr: String(DEVICE_ADDRESSES.ID_ADDR),
        SdArtAddr: null,
        IdArtAddr: null
      },
      create: {
        GroupId: groupId,
        BusType: BUS_TYPES.NORMAL,
        FdAddr: String(DEVICE_ADDRESSES.FD_ADDR),
        SdAddr: String(DEVICE_ADDRESSES.SD_ADDR),
        RdAddr: String(DEVICE_ADDRESSES.RD_ADDR),
        IdAddr: String(DEVICE_ADDRESSES.ID_ADDR),
        SdArtAddr: null,
        IdArtAddr: null
      }
    });
  } else if (busType === BUS_TYPES.ARTICULATED) {
    // Articulated: 1 front, 2 side, 1 rear, 2 internal
    return await prisma.brdAddress.upsert({
      where: { GroupId: groupId },
      update: {
        BusType: BUS_TYPES.ARTICULATED,
        FdAddr: String(DEVICE_ADDRESSES.FD_ADDR),
        SdAddr: `${DEVICE_ADDRESSES.SD_ADDR},${DEVICE_ADDRESSES.SD_ART_ADDR}`,
        RdAddr: String(DEVICE_ADDRESSES.RD_ADDR),
        IdAddr: `${DEVICE_ADDRESSES.ID_ADDR},${DEVICE_ADDRESSES.ID_ART_ADDR}`,
        SdArtAddr: String(DEVICE_ADDRESSES.SD_ART_ADDR),
        IdArtAddr: String(DEVICE_ADDRESSES.ID_ART_ADDR)
      },
      create: {
        GroupId: groupId,
        BusType: BUS_TYPES.ARTICULATED,
        FdAddr: String(DEVICE_ADDRESSES.FD_ADDR),
        SdAddr: `${DEVICE_ADDRESSES.SD_ADDR},${DEVICE_ADDRESSES.SD_ART_ADDR}`,
        RdAddr: String(DEVICE_ADDRESSES.RD_ADDR),
        IdAddr: `${DEVICE_ADDRESSES.ID_ADDR},${DEVICE_ADDRESSES.ID_ART_ADDR}`,
        SdArtAddr: String(DEVICE_ADDRESSES.SD_ART_ADDR),
        IdArtAddr: String(DEVICE_ADDRESSES.ID_ART_ADDR)
      }
    });
  }

  // Custom: Validate all addresses are provided and non-empty
  if (!fdAddr || !sdAddr || !rdAddr || !idAddr) {
    throw new ApiError(400, 'All board address arrays (fdAddr, sdAddr, rdAddr, idAddr) are required for custom configuration');
  }

  // Validate addresses are valid numbers
  const validateAddrArray = (arr, name) => {
    if (!Array.isArray(arr) || arr.length === 0) {
      throw new ApiError(400, `${name} must be a non-empty array of numbers`);
    }
    for (const addr of arr) {
      if (typeof addr !== 'number' || addr < 0 || addr > 255) {
        throw new ApiError(400, `${name} addresses must be valid numbers (0-255)`);
      }
    }
    return arr.map(Number).join(',');
  };

  const fdAddrStr = validateAddrArray(fdAddr, 'fdAddr');
  const sdAddrStr = validateAddrArray(sdAddr, 'sdAddr');
  const rdAddrStr = validateAddrArray(rdAddr, 'rdAddr');
  const idAddrStr = validateAddrArray(idAddr, 'idAddr');

  // Check for duplicate addresses across all boards
  const allAddresses = [...fdAddr, ...sdAddr, ...rdAddr, ...idAddr];
  const uniqueAddresses = new Set(allAddresses);
  if (uniqueAddresses.size !== allAddresses.length) {
    throw new ApiError(400, 'Board addresses must be unique across all boards');
  }

  logger.info('Saving custom board address configuration', { groupId, busType });

  return await prisma.brdAddress.upsert({
    where: { GroupId: groupId },
    update: {
      BusType: BUS_TYPES.CUSTOM,
      FdAddr: fdAddrStr,
      SdAddr: sdAddrStr,
      RdAddr: rdAddrStr,
      IdAddr: idAddrStr,
      SdArtAddr: sdArtAddr ? String(sdArtAddr) : null,
      IdArtAddr: idArtAddr ? String(idArtAddr) : null
    },
    create: {
      GroupId: groupId,
      BusType: BUS_TYPES.CUSTOM,
      FdAddr: fdAddrStr,
      SdAddr: sdAddrStr,
      RdAddr: rdAddrStr,
      IdAddr: idAddrStr,
      SdArtAddr: sdArtAddr ? String(sdArtAddr) : null,
      IdArtAddr: idArtAddr ? String(idArtAddr) : null
    }
  });
};

/**
 * Get board address presets for Normal and Articulated bus types
 */
export const getBoardAddressPresets = async () => {
  return {
    normal: {
      busType: BUS_TYPES.NORMAL,
      label: 'Normal Bus',
      description: '1 Front, 1 Side, 1 Rear, 1 Internal',
      fd_addr: [DEVICE_ADDRESSES.FD_ADDR],
      sd_addr: [DEVICE_ADDRESSES.SD_ADDR],
      rd_addr: [DEVICE_ADDRESSES.RD_ADDR],
      id_addr: [DEVICE_ADDRESSES.ID_ADDR],
      fd_addr_cnt: 1,
      sd_addr_cnt: 1,
      rd_addr_cnt: 1,
      id_addr_cnt: 1
    },
    articulated: {
      busType: BUS_TYPES.ARTICULATED,
      label: 'Articulated Bus',
      description: '1 Front, 2 Side, 1 Rear, 2 Internal',
      fd_addr: [DEVICE_ADDRESSES.FD_ADDR],
      sd_addr: [DEVICE_ADDRESSES.SD_ADDR, DEVICE_ADDRESSES.SD_ART_ADDR],
      rd_addr: [DEVICE_ADDRESSES.RD_ADDR],
      id_addr: [DEVICE_ADDRESSES.ID_ADDR, DEVICE_ADDRESSES.ID_ART_ADDR],
      fd_addr_cnt: 1,
      sd_addr_cnt: 2,
      rd_addr_cnt: 1,
      id_addr_cnt: 2,
      sd_art_addr: DEVICE_ADDRESSES.SD_ART_ADDR,
      id_art_addr: DEVICE_ADDRESSES.ID_ART_ADDR
    }
  };
};

/**
 * Get all board address configurations
 */
export const getAllBoardAddresses = async () => {
  const addresses = await prisma.brdAddress.findMany({
    orderBy: { GroupId: 'asc' }
  });

  return addresses.map(addr => ({
    groupId: addr.GroupId,
    busType: addr.BusType,
    fd_addr: addr.FdAddr.split(',').map(Number),
    sd_addr: addr.SdAddr.split(',').map(Number),
    rd_addr: addr.RdAddr.split(',').map(Number),
    id_addr: addr.IdAddr.split(',').map(Number),
    sd_art_addr: addr.SdArtAddr ? parseInt(addr.SdArtAddr) : null,
    id_art_addr: addr.IdArtAddr ? parseInt(addr.IdArtAddr) : null
  }));
};

/**
 * Delete board address configuration for a group
 */
export const deleteBoardAddress = async (groupId) => {
  if (!groupId) throw new ApiError(400, 'groupId is required');

  await prisma.brdAddress.delete({
    where: { GroupId: groupId }
  });

  logger.info('Board address deleted', { groupId });
};

export default {
  getDisplayConfig,
  getAllDisplayConfigs,
  getAllDisplayConfigsByGroup,
  createDisplayConfig,
  saveDisplayConfig,
  updateDisplayConfig,
  deleteDisplayConfig,
  previewDisplay,
  syncDisplays,
  getBoardAddress,
  saveBoardAddress,
  getBoardAddressPresets,
  getAllBoardAddresses,
  deleteBoardAddress
};