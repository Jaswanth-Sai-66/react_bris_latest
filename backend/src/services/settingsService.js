/**
 * Settings Service
 * Manages application settings, bus service types, and language details
 * Port of writeLanguageDetails, writeBusServiceType, readBusServiceType
 */

import prisma from '../config/database.js';
import { logger } from '../utils/logger.js';
import { ApiError } from '../middleware/errorHandler.js';
import { resolveFontConfigByLanguage, defaultFontNames, setFontDefaultsForLanguage } from '../utils/packetGenerator.js';

// In-memory settings store
let settings = {
  systemName: 'BRIS - Bus Route Information System',
  defaultLanguage: 'en',
  enableMultiLanguage: true,
  regional1Name: 'hi',
  regional2Name: 'te',
  showEnglish: true,
  showRegional1: true,
  showRegional2: false,
  gpsUpdateInterval: 5,
  displayRefreshRate: 1000,
  autoSave: true,
  logLevel: 'info',
  enableNotifications: true,
  autoBackup: false,
  backupInterval: 24
};

/**
 * Get all settings
 */
export const getAllSettings = () => {
  logger.debug('Fetching all settings');
  return { ...settings };
};

/**
 * Update settings (partial update)
 */
export const updateSettings = (newSettings) => {
  logger.info('Updating settings', newSettings);
  settings = { ...settings, ...newSettings };
  logger.info('Settings updated successfully');
  return { ...settings };
};

/**
 * Reset settings to defaults
 */
export const resetSettings = () => {
  const defaults = {
    systemName: 'BRIS - Bus Route Information System',
    defaultLanguage: 'en',
    enableMultiLanguage: true,
    regional1Name: 'hi',
    regional2Name: 'te',
    showEnglish: true,
    showRegional1: true,
    showRegional2: false,
    gpsUpdateInterval: 5,
    displayRefreshRate: 1000,
    autoSave: true,
    logLevel: 'info',
    enableNotifications: true,
    autoBackup: false,
    backupInterval: 24
  };
  settings = { ...defaults };
  logger.info('Settings reset to defaults');
  return { ...settings };
};

// ==================== BUS SERVICE TYPE ====================

/**
 * Get all bus service types (port of readBusServiceType)
 */
export const getBusServiceTypes = async () => {
  logger.debug('Fetching bus service types');

  const serviceTypes = await prisma.busServiceType.findMany({
    where: { IsMapped: true },
    orderBy: { ServiceTypeId: 'asc' }
  });

  logger.info('Bus service types fetched', { count: serviceTypes.length });
  return serviceTypes;
};

/**
 * Add a new bus service type (port of writeBusServiceType)
 */
export const createBusServiceType = async (serviceTypeName) => {
  if (!serviceTypeName || !serviceTypeName.trim()) {
    throw new ApiError(400, 'Service type name is required');
  }

  const name = serviceTypeName.trim();

  logger.info('Creating bus service type', { name });

  const existing = await prisma.busServiceType.findUnique({
    where: { ServiceType: name }
  });

  if (existing) {
    throw new ApiError(409, `Service type '${name}' already exists`);
  }

  const serviceType = await prisma.busServiceType.create({
    data: { ServiceType: name }
  });

  logger.info('Bus service type created', { serviceTypeId: serviceType.ServiceTypeId, name });
  return serviceType;
};

/**
 * Update bus service type
 */
export const updateBusServiceType = async (serviceTypeId, updateData) => {
  const existing = await prisma.busServiceType.findUnique({
    where: { ServiceTypeId: parseInt(serviceTypeId) }
  });

  if (!existing) {
    throw new ApiError(404, 'Bus service type not found');
  }

  if (updateData.ServiceType && updateData.ServiceType !== existing.ServiceType) {
    const duplicate = await prisma.busServiceType.findUnique({
      where: { ServiceType: updateData.ServiceType }
    });
    if (duplicate) {
      throw new ApiError(409, `Service type '${updateData.ServiceType}' already exists`);
    }
  }

  const updated = await prisma.busServiceType.update({
    where: { ServiceTypeId: parseInt(serviceTypeId) },
    data: updateData
  });

  logger.info('Bus service type updated', { serviceTypeId });
  return updated;
};

/**
 * Delete bus service type (soft delete)
 */
export const deleteBusServiceType = async (serviceTypeId) => {
  const existing = await prisma.busServiceType.findUnique({
    where: { ServiceTypeId: parseInt(serviceTypeId) }
  });

  if (!existing) {
    throw new ApiError(404, 'Bus service type not found');
  }

  await prisma.busServiceType.update({
    where: { ServiceTypeId: parseInt(serviceTypeId) },
    data: { IsMapped: false }
  });

  logger.info('Bus service type deleted', { serviceTypeId, name: existing.ServiceType });
};

// ==================== LANGUAGE DETAILS ====================
// The LanguageDetail model stores one record with lang1Name / lang2Name fields.
// chkLang1 / chkLang2 are Int? (1 = enabled, null/0 = disabled).
// Font fields (lang1FullBoldFont, lang1FullBoldSize, etc.) are also stored.

/**
 * Get all language details (port of readLanguageDetails)
 * Returns font configuration from database if available
 */
export const getLanguageDetails = async () => {
  logger.debug('Fetching language details');

  const record = await prisma.languageDetail.findFirst({
    orderBy: { id: 'asc' }
  });

  const chkLang1 = record ? (record.chkLang1 ?? 0) : 0;
  const chkLang2 = record ? (record.chkLang2 ?? 0) : 0;

  // Include font data in response
  const fontData = record ? {
    lang1FullBoldFont: record.lang1FullBoldFont,
    lang1FullBoldSize: record.lang1FullBoldSize,
    lang1FullBoldHeight: record.lang1FullBoldHeight,
    lang1FullRegFont: record.lang1FullRegFont,
    lang1FullRegSize: record.lang1FullRegSize,
    lang1FullRegHeight: record.lang1FullRegHeight,
    lang1HalfBoldFont: record.lang1HalfBoldFont,
    lang1HalfBoldSize: record.lang1HalfBoldSize,
    lang1HalfBoldHeight: record.lang1HalfBoldHeight,
    lang1HalfRegFont: record.lang1HalfRegFont,
    lang1HalfRegSize: record.lang1HalfRegSize,
    lang1HalfRegHeight: record.lang1HalfRegHeight,
    lang2FullBoldFont: record.lang2FullBoldFont,
    lang2FullBoldSize: record.lang2FullBoldSize,
    lang2FullBoldHeight: record.lang2FullBoldHeight,
    lang2FullRegFont: record.lang2FullRegFont,
    lang2FullRegSize: record.lang2FullRegSize,
    lang2FullRegHeight: record.lang2FullRegHeight,
    lang2HalfBoldFont: record.lang2HalfBoldFont,
    lang2HalfBoldSize: record.lang2HalfBoldSize,
    lang2HalfBoldHeight: record.lang2HalfBoldHeight,
    lang2HalfRegFont: record.lang2HalfRegFont,
    lang2HalfRegSize: record.lang2HalfRegSize,
    lang2HalfRegHeight: record.lang2HalfRegHeight,
  } : {};

  const legacyFormat = {
    chkLang1: chkLang1 === 1,
    lang1: record ? (record.lang1Name || '') : '',
    lang1Code: record ? (record.lang1Name || '') : '',
    chkLang2: chkLang2 === 1,
    lang2: record ? (record.lang2Name || '') : '',
    lang2Code: record ? (record.lang2Name || '') : '',
    ...fontData,
  };

  logger.info('Language details fetched', { recordId: record?.id, hasFontData: !!Object.values(fontData).find(v => v !== null && v !== undefined) });
  return legacyFormat;
};

/**
 * Save language details (port of writeLanguageDetails)
 * Saves language names, check flags, AND all font configuration fields
 * to the database. Also updates in-memory font defaults for packet generation.
 */
export const writeLanguageDetails = async (languageData) => {
  const {
    chkLang1, lang1, lang1Code, chkLang2, lang2, lang2Code,
    // Lang1 font fields
    lang1FullBoldFont, lang1FullBoldSize, lang1FullBoldHeight,
    lang1FullRegFont, lang1FullRegSize, lang1FullRegHeight,
    lang1HalfBoldFont, lang1HalfBoldSize, lang1HalfBoldHeight,
    lang1HalfRegFont, lang1HalfRegSize, lang1HalfRegHeight,
    // Lang2 font fields
    lang2FullBoldFont, lang2FullBoldSize, lang2FullBoldHeight,
    lang2FullRegFont, lang2FullRegSize, lang2FullRegHeight,
    lang2HalfBoldFont, lang2HalfBoldSize, lang2HalfBoldHeight,
    lang2HalfRegFont, lang2HalfRegSize, lang2HalfRegHeight,
  } = languageData;

  logger.info('Writing language details', { chkLang1, lang1, chkLang2, lang2 });

  // Upsert the single LanguageDetail record (use first by id)
  const record = await prisma.languageDetail.findFirst({
    orderBy: { id: 'asc' }
  });

  const upsertData = {
    chkLang1: chkLang1 ? 1 : 0,
    lang1Name: lang1 || null,
    chkLang2: chkLang2 ? 1 : 0,
    lang2Name: lang2 || null,
    // Save all font fields if provided
    lang1FullBoldFont: lang1FullBoldFont !== undefined ? lang1FullBoldFont : null,
    lang1FullBoldSize: lang1FullBoldSize !== undefined ? lang1FullBoldSize : null,
    lang1FullBoldHeight: lang1FullBoldHeight !== undefined ? lang1FullBoldHeight : null,
    lang1FullRegFont: lang1FullRegFont !== undefined ? lang1FullRegFont : null,
    lang1FullRegSize: lang1FullRegSize !== undefined ? lang1FullRegSize : null,
    lang1FullRegHeight: lang1FullRegHeight !== undefined ? lang1FullRegHeight : null,
    lang1HalfBoldFont: lang1HalfBoldFont !== undefined ? lang1HalfBoldFont : null,
    lang1HalfBoldSize: lang1HalfBoldSize !== undefined ? lang1HalfBoldSize : null,
    lang1HalfBoldHeight: lang1HalfBoldHeight !== undefined ? lang1HalfBoldHeight : null,
    lang1HalfRegFont: lang1HalfRegFont !== undefined ? lang1HalfRegFont : null,
    lang1HalfRegSize: lang1HalfRegSize !== undefined ? lang1HalfRegSize : null,
    lang1HalfRegHeight: lang1HalfRegHeight !== undefined ? lang1HalfRegHeight : null,
    lang2FullBoldFont: lang2FullBoldFont !== undefined ? lang2FullBoldFont : null,
    lang2FullBoldSize: lang2FullBoldSize !== undefined ? lang2FullBoldSize : null,
    lang2FullBoldHeight: lang2FullBoldHeight !== undefined ? lang2FullBoldHeight : null,
    lang2FullRegFont: lang2FullRegFont !== undefined ? lang2FullRegFont : null,
    lang2FullRegSize: lang2FullRegSize !== undefined ? lang2FullRegSize : null,
    lang2FullRegHeight: lang2FullRegHeight !== undefined ? lang2FullRegHeight : null,
    lang2HalfBoldFont: lang2HalfBoldFont !== undefined ? lang2HalfBoldFont : null,
    lang2HalfBoldSize: lang2HalfBoldSize !== undefined ? lang2HalfBoldSize : null,
    lang2HalfBoldHeight: lang2HalfBoldHeight !== undefined ? lang2HalfBoldHeight : null,
    lang2HalfRegFont: lang2HalfRegFont !== undefined ? lang2HalfRegFont : null,
    lang2HalfRegSize: lang2HalfRegSize !== undefined ? lang2HalfRegSize : null,
    lang2HalfRegHeight: lang2HalfRegHeight !== undefined ? lang2HalfRegHeight : null,
  };

  const result = record
    ? await prisma.languageDetail.update({
        where: { id: record.id },
        data: upsertData,
      })
    : await prisma.languageDetail.create({ data: upsertData });

  // Update in-memory settings
  if (chkLang1 && lang1) {
    settings.regional1Name = lang1Code || lang1;
    settings.showRegional1 = true;
    setFontDefaultsForLanguage(1, lang1);
  }
  if (chkLang2 && lang2) {
    settings.regional2Name = lang2Code || lang2;
    settings.showRegional2 = true;
    setFontDefaultsForLanguage(2, lang2);
  }

  // Update in-memory font defaults from saved font data
  if (lang1FullBoldFont || lang1FullRegFont) {
    defaultFontNames[1] = {
      full_bold_font: lang1FullBoldFont || defaultFontNames[1]?.full_bold_font,
      full_bold_size: lang1FullBoldSize || defaultFontNames[1]?.full_bold_size,
      full_bold_height: lang1FullBoldHeight || defaultFontNames[1]?.full_bold_height,
      full_reg_font: lang1FullRegFont || defaultFontNames[1]?.full_reg_font,
      full_reg_size: lang1FullRegSize || defaultFontNames[1]?.full_reg_size,
      full_reg_height: lang1FullRegHeight || defaultFontNames[1]?.full_reg_height,
      half_bold_font: lang1HalfBoldFont || defaultFontNames[1]?.half_bold_font,
      half_bold_size: lang1HalfBoldSize || defaultFontNames[1]?.half_bold_size,
      half_bold_height: lang1HalfBoldHeight || defaultFontNames[1]?.half_bold_height,
      half_reg_font: lang1HalfRegFont || defaultFontNames[1]?.half_reg_font,
      half_reg_size: lang1HalfRegSize || defaultFontNames[1]?.half_reg_size,
      half_reg_height: lang1HalfRegHeight || defaultFontNames[1]?.half_reg_height,
    };
  }
  if (lang2FullBoldFont || lang2FullRegFont) {
    defaultFontNames[2] = {
      full_bold_font: lang2FullBoldFont || defaultFontNames[2]?.full_bold_font,
      full_bold_size: lang2FullBoldSize || defaultFontNames[2]?.full_bold_size,
      full_bold_height: lang2FullBoldHeight || defaultFontNames[2]?.full_bold_height,
      full_reg_font: lang2FullRegFont || defaultFontNames[2]?.full_reg_font,
      full_reg_size: lang2FullRegSize || defaultFontNames[2]?.full_reg_size,
      full_reg_height: lang2FullRegHeight || defaultFontNames[2]?.full_reg_height,
      half_bold_font: lang2HalfBoldFont || defaultFontNames[2]?.half_bold_font,
      half_bold_size: lang2HalfBoldSize || defaultFontNames[2]?.half_bold_size,
      half_bold_height: lang2HalfBoldHeight || defaultFontNames[2]?.half_bold_height,
      half_reg_font: lang2HalfRegFont || defaultFontNames[2]?.half_reg_font,
      half_reg_size: lang2HalfRegSize || defaultFontNames[2]?.half_reg_size,
      half_reg_height: lang2HalfRegHeight || defaultFontNames[2]?.half_reg_height,
    };
  }

  logger.info('Language details saved with font data', {
    hasLang1Font: !!(lang1FullBoldFont || lang1FullRegFont),
    hasLang2Font: !!(lang2FullBoldFont || lang2FullRegFont),
  });

  return { result, ...await getLanguageDetails() };
};

/**
 * Add a language detail (updates first record, creates if none exists)
 */
export const addLanguage = async (languageName, languageCode) => {
  if (!languageName || !languageName.trim()) {
    throw new ApiError(400, 'Language name is required');
  }

  const name = languageName.trim();

  // Clean up duplicate records first
  await cleanupDuplicateLanguageRecords();

  const record = await prisma.languageDetail.findFirst({
    orderBy: { id: 'asc' }
  });

  if (record) {
    // Update existing record
    if (!record.lang1Name) {
      const updated = await prisma.languageDetail.update({
        where: { id: record.id },
        data: { lang1Name: name, chkLang1: 1 },
      });
      return updated;
    } else if (!record.lang2Name) {
      const updated = await prisma.languageDetail.update({
        where: { id: record.id },
        data: { lang2Name: name, chkLang2: 1 },
      });
      return updated;
    }
    throw new ApiError(409, 'Both language slots are already occupied');
  }

  const lang = await prisma.languageDetail.create({
    data: { lang1Name: name, chkLang1: 1 }
  });

  logger.info('Language added', { name });
  return lang;
};

/**
 * Update language detail
 * Looks up which slot (lang1Name or lang2Name) matches the given name and updates it
 */
export const updateLanguage = async (languageName, updateData) => {
  const record = await prisma.languageDetail.findFirst({
    orderBy: { id: 'asc' }
  });

  if (!record) {
    throw new ApiError(404, 'Language not found');
  }

  const isLang1 = record.lang1Name === languageName;
  const isLang2 = record.lang2Name === languageName;
  if (!isLang1 && !isLang2) {
    throw new ApiError(404, 'Language not found in either slot');
  }

  const updateFields = {};
  if (updateData.lang1Name !== undefined && isLang1) updateFields.lang1Name = updateData.lang1Name;
  if (updateData.lang2Name !== undefined && isLang2) updateFields.lang2Name = updateData.lang2Name;
  if (updateData.chkLang1 !== undefined && isLang1) updateFields.chkLang1 = updateData.chkLang1 ? 1 : 0;
  if (updateData.chkLang2 !== undefined && isLang2) updateFields.chkLang2 = updateData.chkLang2 ? 1 : 0;
  if (updateData.name) {
    if (isLang1) updateFields.lang1Name = updateData.name;
    if (isLang2) updateFields.lang2Name = updateData.name;
  }

  const updated = await prisma.languageDetail.update({
    where: { id: record.id },
    data: updateFields,
  });

  logger.info('Language updated', { name: languageName });
  return updated;
};

/**
 * Remove language detail
 * Clears the matching language slot (sets to null) without deleting the record
 */
export const removeLanguage = async (languageName) => {
  const record = await prisma.languageDetail.findFirst({
    orderBy: { id: 'asc' }
  });

  if (!record) {
    throw new ApiError(404, 'Language not found');
  }

  const isLang1 = record.lang1Name === languageName;
  const isLang2 = record.lang2Name === languageName;
  if (!isLang1 && !isLang2) {
    throw new ApiError(404, 'Language not found in either slot');
  }

  const updateFields = {};
  if (isLang1) {
    updateFields.lang1Name = null;
    updateFields.chkLang1 = 0;
  }
  if (isLang2) {
    updateFields.lang2Name = null;
    updateFields.chkLang2 = 0;
  }

  await prisma.languageDetail.update({
    where: { id: record.id },
    data: updateFields,
  });

  logger.info('Language removed', { name: languageName });
};

/**
 * Remove duplicate LanguageDetail records, keeping only the one with the lowest id
 * This ensures only a single record exists in the table
 */
export const cleanupDuplicateLanguageRecords = async () => {
  try {
    const records = await prisma.languageDetail.findMany({
      orderBy: { id: 'asc' }
    });

    if (records.length <= 1) return;

    // Keep the record with the lowest id, delete the rest
    const keepId = records[0].id;
    const deleteIds = records.slice(1).map(r => r.id);

    if (deleteIds.length > 0) {
      await prisma.languageDetail.deleteMany({
        where: { id: { in: deleteIds } }
      });
      logger.info('Cleaned up duplicate LanguageDetail records', {
        keptId: keepId,
        deletedCount: deleteIds.length,
      });
    }
  } catch (err) {
    logger.warn('Failed to cleanup duplicate language records:', err.message);
  }
};

// ==================== FONT CONFIG ====================

/**
 * Get font configuration for all 3 language channels
 * Reads from database first, falls back to in-memory defaults
 */
export const getFontConfig = async () => {
  logger.debug('Fetching font configuration');

  const record = await prisma.languageDetail.findFirst({
    orderBy: { id: 'asc' }
  });

  // Build font config from database if available, otherwise use in-memory defaults
  const lang1Font = record && (record.lang1FullBoldFont || record.lang1FullRegFont) ? {
    full_bold_font: record.lang1FullBoldFont,
    full_bold_size: record.lang1FullBoldSize,
    full_bold_height: record.lang1FullBoldHeight,
    full_reg_font: record.lang1FullRegFont,
    full_reg_size: record.lang1FullRegSize,
    full_reg_height: record.lang1FullRegHeight,
    half_bold_font: record.lang1HalfBoldFont,
    half_bold_size: record.lang1HalfBoldSize,
    half_bold_height: record.lang1HalfBoldHeight,
    half_reg_font: record.lang1HalfRegFont,
    half_reg_size: record.lang1HalfRegSize,
    half_reg_height: record.lang1HalfRegHeight,
  } : defaultFontNames[1] || resolveFontConfigByLanguage('hindi');

  const lang2Font = record && (record.lang2FullBoldFont || record.lang2FullRegFont) ? {
    full_bold_font: record.lang2FullBoldFont,
    full_bold_size: record.lang2FullBoldSize,
    full_bold_height: record.lang2FullBoldHeight,
    full_reg_font: record.lang2FullRegFont,
    full_reg_size: record.lang2FullRegSize,
    full_reg_height: record.lang2FullRegHeight,
    half_bold_font: record.lang2HalfBoldFont,
    half_bold_size: record.lang2HalfBoldSize,
    half_bold_height: record.lang2HalfBoldHeight,
    half_reg_font: record.lang2HalfRegFont,
    half_reg_size: record.lang2HalfRegSize,
    half_reg_height: record.lang2HalfRegHeight,
  } : defaultFontNames[2] || resolveFontConfigByLanguage('telugu');

  const reg1Name = record ? (record.lang1Name || 'hindi') : 'hindi';
  const reg2Name = record ? (record.lang2Name || 'telugu') : 'telugu';

  logger.info('Font config fetched', {
    hasLang1Font: !!record?.lang1FullBoldFont,
    hasLang2Font: !!record?.lang2FullBoldFont,
  });

  return {
    english: defaultFontNames[0] || resolveFontConfigByLanguage('english'),
    regional1: lang1Font,
    regional2: lang2Font,
    regional1Name: reg1Name,
    regional2Name: reg2Name,
  };
};

/**
 * Save font configuration (updates font defaults for English, Reg1, Reg2)
 * Persists to database AND updates in-memory defaults
 */
export const saveFontConfig = async (fontConfig) => {
  // Convert flat keys (e.g. "regional1.full_bold_font") to nested objects
  // Frontend Ant Design Form uses dot-notation field names which produce flat keys
  const flatKeys = Object.keys(fontConfig);
  const hasDottedKeys = flatKeys.some(k => k.includes('.'));
  let config = fontConfig;
  if (hasDottedKeys) {
    const nested = {};
    for (const key of flatKeys) {
      const dotIdx = key.indexOf('.');
      const prefix = key.slice(0, dotIdx);
      const subKey = key.slice(dotIdx + 1);
      if (!nested[prefix]) nested[prefix] = {};
      nested[prefix][subKey] = fontConfig[key];
    }
    config = nested;
  }
  const { english, regional1, regional2 } = config;

  logger.info('Font config save input', {
    hasEnglish: !!english,
    hasRegional1: !!regional1,
    hasRegional2: !!regional2,
    englishKeys: english ? Object.keys(english) : [],
    regional1Keys: regional1 ? Object.keys(regional1) : [],
    regional2Keys: regional2 ? Object.keys(regional2) : [],
  });

  const record = await prisma.languageDetail.findFirst({
    orderBy: { id: 'asc' }
  });

  const dbUpdate = {};

  if (regional1) {
    defaultFontNames[1] = regional1;
    if (regional1.full_bold_font !== undefined) dbUpdate.lang1FullBoldFont = (regional1.full_bold_font !== null && regional1.full_bold_font !== '') ? regional1.full_bold_font : null;
    if (regional1.full_bold_size !== undefined) dbUpdate.lang1FullBoldSize = (regional1.full_bold_size !== null && regional1.full_bold_size !== '') ? Number(regional1.full_bold_size) : null;
    if (regional1.full_bold_height !== undefined) dbUpdate.lang1FullBoldHeight = (regional1.full_bold_height !== null && regional1.full_bold_height !== '') ? Number(regional1.full_bold_height) : null;
    if (regional1.full_reg_font !== undefined) dbUpdate.lang1FullRegFont = (regional1.full_reg_font !== null && regional1.full_reg_font !== '') ? regional1.full_reg_font : null;
    if (regional1.full_reg_size !== undefined) dbUpdate.lang1FullRegSize = (regional1.full_reg_size !== null && regional1.full_reg_size !== '') ? Number(regional1.full_reg_size) : null;
    if (regional1.full_reg_height !== undefined) dbUpdate.lang1FullRegHeight = (regional1.full_reg_height !== null && regional1.full_reg_height !== '') ? Number(regional1.full_reg_height) : null;
    if (regional1.half_bold_font !== undefined) dbUpdate.lang1HalfBoldFont = (regional1.half_bold_font !== null && regional1.half_bold_font !== '') ? regional1.half_bold_font : null;
    if (regional1.half_bold_size !== undefined) dbUpdate.lang1HalfBoldSize = (regional1.half_bold_size !== null && regional1.half_bold_size !== '') ? Number(regional1.half_bold_size) : null;
    if (regional1.half_bold_height !== undefined) dbUpdate.lang1HalfBoldHeight = (regional1.half_bold_height !== null && regional1.half_bold_height !== '') ? Number(regional1.half_bold_height) : null;
    if (regional1.half_reg_font !== undefined) dbUpdate.lang1HalfRegFont = (regional1.half_reg_font !== null && regional1.half_reg_font !== '') ? regional1.half_reg_font : null;
    if (regional1.half_reg_size !== undefined) dbUpdate.lang1HalfRegSize = (regional1.half_reg_size !== null && regional1.half_reg_size !== '') ? Number(regional1.half_reg_size) : null;
    if (regional1.half_reg_height !== undefined) dbUpdate.lang1HalfRegHeight = (regional1.half_reg_height !== null && regional1.half_reg_height !== '') ? Number(regional1.half_reg_height) : null;
  }

  if (regional2) {
    defaultFontNames[2] = regional2;
    if (regional2.full_bold_font !== undefined) dbUpdate.lang2FullBoldFont = (regional2.full_bold_font !== null && regional2.full_bold_font !== '') ? regional2.full_bold_font : null;
    if (regional2.full_bold_size !== undefined) dbUpdate.lang2FullBoldSize = (regional2.full_bold_size !== null && regional2.full_bold_size !== '') ? Number(regional2.full_bold_size) : null;
    if (regional2.full_bold_height !== undefined) dbUpdate.lang2FullBoldHeight = (regional2.full_bold_height !== null && regional2.full_bold_height !== '') ? Number(regional2.full_bold_height) : null;
    if (regional2.full_reg_font !== undefined) dbUpdate.lang2FullRegFont = (regional2.full_reg_font !== null && regional2.full_reg_font !== '') ? regional2.full_reg_font : null;
    if (regional2.full_reg_size !== undefined) dbUpdate.lang2FullRegSize = (regional2.full_reg_size !== null && regional2.full_reg_size !== '') ? Number(regional2.full_reg_size) : null;
    if (regional2.full_reg_height !== undefined) dbUpdate.lang2FullRegHeight = (regional2.full_reg_height !== null && regional2.full_reg_height !== '') ? Number(regional2.full_reg_height) : null;
    if (regional2.half_bold_font !== undefined) dbUpdate.lang2HalfBoldFont = (regional2.half_bold_font !== null && regional2.half_bold_font !== '') ? regional2.half_bold_font : null;
    if (regional2.half_bold_size !== undefined) dbUpdate.lang2HalfBoldSize = (regional2.half_bold_size !== null && regional2.half_bold_size !== '') ? Number(regional2.half_bold_size) : null;
    if (regional2.half_bold_height !== undefined) dbUpdate.lang2HalfBoldHeight = (regional2.half_bold_height !== null && regional2.half_bold_height !== '') ? Number(regional2.half_bold_height) : null;
    if (regional2.half_reg_font !== undefined) dbUpdate.lang2HalfRegFont = (regional2.half_reg_font !== null && regional2.half_reg_font !== '') ? regional2.half_reg_font : null;
    if (regional2.half_reg_size !== undefined) dbUpdate.lang2HalfRegSize = (regional2.half_reg_size !== null && regional2.half_reg_size !== '') ? Number(regional2.half_reg_size) : null;
    if (regional2.half_reg_height !== undefined) dbUpdate.lang2HalfRegHeight = (regional2.half_reg_height !== null && regional2.half_reg_height !== '') ? Number(regional2.half_reg_height) : null;
  }

  // Persist to database
  logger.info('dbUpdate keys before save', { dbUpdateKeys: Object.keys(dbUpdate), dbUpdateCount: Object.keys(dbUpdate).length });
  logger.debug('dbUpdate values', { dbUpdate: JSON.stringify(dbUpdate).substring(0, 500) });
  if (Object.keys(dbUpdate).length > 0) {
    if (record) {
      logger.info('Updating LanguageDetail record', { recordId: record.id });
      await prisma.languageDetail.update({
        where: { id: record.id },
        data: dbUpdate,
      });
      logger.info('LanguageDetail updated successfully', { recordId: record.id, fieldsUpdated: Object.keys(dbUpdate).length });
    } else {
      await prisma.languageDetail.create({ data: dbUpdate });
      logger.info('LanguageDetail created (no existing record found)');
    }
  } else {
    logger.warn('dbUpdate is empty — no database changes made. Check flat-to-nested conversion and field mapping.');
  }

  logger.info('Font configuration saved to database and memory');
  return getFontConfig();
};

/**
 * Load font configuration from database into in-memory defaults on startup
 */
export const loadFontConfigFromDb = async () => {
  try {
    const record = await prisma.languageDetail.findFirst({
      orderBy: { id: 'asc' }
    });

    if (record) {
      if (record.lang1FullBoldFont || record.lang1FullRegFont) {
        defaultFontNames[1] = {
          full_bold_font: record.lang1FullBoldFont,
          full_bold_size: record.lang1FullBoldSize,
          full_bold_height: record.lang1FullBoldHeight,
          full_reg_font: record.lang1FullRegFont,
          full_reg_size: record.lang1FullRegSize,
          full_reg_height: record.lang1FullRegHeight,
          half_bold_font: record.lang1HalfBoldFont,
          half_bold_size: record.lang1HalfBoldSize,
          half_bold_height: record.lang1HalfBoldHeight,
          half_reg_font: record.lang1HalfRegFont,
          half_reg_size: record.lang1HalfRegSize,
          half_reg_height: record.lang1HalfRegHeight,
        };
      }
      if (record.lang2FullBoldFont || record.lang2FullRegFont) {
        defaultFontNames[2] = {
          full_bold_font: record.lang2FullBoldFont,
          full_bold_size: record.lang2FullBoldSize,
          full_bold_height: record.lang2FullBoldHeight,
          full_reg_font: record.lang2FullRegFont,
          full_reg_size: record.lang2FullRegSize,
          full_reg_height: record.lang2FullRegHeight,
          half_bold_font: record.lang2HalfBoldFont,
          half_bold_size: record.lang2HalfBoldSize,
          half_bold_height: record.lang2HalfBoldHeight,
          half_reg_font: record.lang2HalfRegFont,
          half_reg_size: record.lang2HalfRegSize,
          half_reg_height: record.lang2HalfRegHeight,
        };
      }
      logger.info('Font configuration loaded from database');
    }
  } catch (err) {
    logger.warn('Failed to load font config from database:', err.message);
  }
};

export default {
  getAllSettings,
  updateSettings,
  resetSettings,
  getBusServiceTypes,
  createBusServiceType,
  updateBusServiceType,
  deleteBusServiceType,
  getLanguageDetails,
  writeLanguageDetails,
  addLanguage,
  updateLanguage,
  removeLanguage,
  cleanupDuplicateLanguageRecords,
  getFontConfig,
  saveFontConfig,
  loadFontConfigFromDb
};