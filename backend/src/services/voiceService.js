/**
 * Voice File Service
 * Business logic for voice file management
 * Port of WriteVoiceFile, ReadVoiceFile, ReadVoiceFileName, FindReadVoiceFileName, ReadEnglishVoiceFileName, ReadVoiceIndex
 */

import voiceRepository from '../repositories/voiceRepository.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';

/**
 * Get all voice files with pagination
 */
export const getAllVoiceFiles = async (filters = {}, pagination = {}) => {
  const { page = 1, limit = 50 } = pagination;
  const skip = (page - 1) * limit;

  logger.debug('Fetching voice files', { filters, pagination });

  const result = await voiceRepository.findAll(skip, parseInt(limit), filters);

  return {
    voiceFiles: result.voiceFiles,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: result.total,
      pages: Math.ceil(result.total / limit)
    }
  };
};

/**
 * Get voice file by ID
 */
export const getVoiceFileById = async (id) => {
  const voiceFile = await voiceRepository.findById(id);

  if (!voiceFile) {
    throw new ApiError(404, 'Voice file mapping not found');
  }

  return voiceFile;
};

/**
 * Get voice file by station name (port of ReadVoiceFile)
 * @param {string} stationName
 * @returns {VoiceFile|null}
 */
export const getVoiceFileByStation = async (stationName) => {
  const voiceFile = await voiceRepository.findByStationName(stationName);
  return voiceFile;
};

/**
 * Get all voice file names for dropdown
 */
export const getAllVoiceFileNames = async () => {
  return await voiceRepository.findAllVoiceFileNames();
};

/**
 * Create or update voice file mapping (port of WriteVoiceFile)
 * Handles collision detection like test_voice_path:
 * - If voice file is used by another station, generates unique name
 * - If station already exists, updates the entry
 * - Otherwise creates new entry
 */
export async function createOrUpdateVoiceFile(stationName, voiceFileName, options = {}) {
  const { routeName, language, fileType, voiceType } = options;

  // Check if station already has a mapping
  const stationCheck = await voiceRepository.findStationExists(stationName);

  if (stationCheck.found) {
    // Update existing entry (port of WriteVoiceFile -> updateLine)
    const updateData = { VoiceFileName: voiceFileName };
    if (routeName) updateData.RouteName = routeName;
    if (language) updateData.Language = language;
    if (fileType) updateData.FileType = fileType;
    if (voiceType) updateData.VoiceType = voiceType;

    await voiceRepository.updateByStationName(stationName, updateData);
    logger.info('Voice file updated for station', { stationName, voiceFileName });

    const updated = await voiceRepository.findByStationName(stationName);
    return { ...updated, isNew: false };
  }

  // Check if voice file is already used by another station
  const conflict = await voiceRepository.findByVoiceFileName(voiceFileName, stationName);

  let finalVoiceFileName = voiceFileName;

  if (conflict) {
    // Generate unique filename (port of test_voice_path collision handling)
    const baseName = voiceFileName.substring(0, 7) || voiceFileName.replace(/\.[^/.]+$/, '');
    const extension = voiceFileName.includes('.') ? voiceFileName.substring(voiceFileName.lastIndexOf('.')) : '.wav';
    
    let counter = 1;
    do {
      finalVoiceFileName = `${baseName}${counter}${extension}`;
      conflict = await voiceRepository.findByVoiceFileName(finalVoiceFileName, stationName);
      counter++;
    } while (conflict && counter < 100);

    if (counter >= 100) {
      throw new ApiError(409, 'Could not generate unique voice file name');
    }

    logger.info('Voice file name conflict resolved', {
      original: voiceFileName,
      resolved: finalVoiceFileName,
      stationName
    });
  }

  // Create new entry
  const voiceFileData = {
    StationName: stationName,
    VoiceFileName: finalVoiceFileName
  };
  if (routeName) voiceFileData.RouteName = routeName;
  if (language) voiceFileData.Language = language;
  if (fileType) voiceFileData.FileType = fileType;
  if (voiceType) voiceFileData.VoiceType = voiceType;

  const voiceFile = await voiceRepository.create(voiceFileData);
  logger.info('Voice file mapping created', { stationName, voiceFileName: finalVoiceFileName });

  return { ...voiceFile, isNew: true };
}

/**
 * Update voice file mapping by ID
 */
export const updateVoiceFile = async (id, updateData) => {
  const existing = await voiceRepository.findById(id);

  if (!existing) {
    throw new ApiError(404, 'Voice file mapping not found');
  }

  // Check if voiceFileName is being changed and conflicts exist
  if (updateData.VoiceFileName && updateData.VoiceFileName !== existing.VoiceFileName) {
    const conflict = await voiceRepository.findByVoiceFileName(updateData.VoiceFileName, existing.StationName);
    if (conflict) {
      throw new ApiError(409, `Voice file '${updateData.VoiceFileName}' is already used by station '${conflict.StationName}'`);
    }
  }

  const updated = await voiceRepository.update(id, updateData);
  logger.info('Voice file mapping updated', { id, changes: Object.keys(updateData) });

  return updated;
};

/**
 * Delete voice file mapping by ID
 */
export const deleteVoiceFile = async (id) => {
  const existing = await voiceRepository.findById(id);

  if (!existing) {
    throw new ApiError(404, 'Voice file mapping not found');
  }

  await voiceRepository.remove(id);
  logger.info('Voice file mapping deleted', { id, stationName: existing.StationName });
};

/**
 * Delete voice file mapping by station name
 */
export const deleteVoiceFileByStation = async (stationName) => {
  const existing = await voiceRepository.findByStationName(stationName);

  if (!existing) {
    throw new ApiError(404, `Voice file mapping for station '${stationName}' not found`);
  }

  await voiceRepository.removeByStationName(stationName);
  logger.info('Voice file mapping deleted by station', { stationName });
};

/**
 * Get voice file count
 */
export const getVoiceFileCount = async (filters = {}) => {
  return await voiceRepository.count(filters);
};

export default {
  getAllVoiceFiles,
  getVoiceFileById,
  getVoiceFileByStation,
  getAllVoiceFileNames,
  createOrUpdateVoiceFile,
  updateVoiceFile,
  deleteVoiceFile,
  deleteVoiceFileByStation,
  getVoiceFileCount
};
