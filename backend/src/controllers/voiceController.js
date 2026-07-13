/**
 * Voice File Controller
 * Handles voice file management requests
 * Port of WriteVoiceFile, ReadVoiceFile, ReadVoiceFileName, FindReadVoiceFileName
 */

import voiceService from '../services/voiceService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get all voice files with pagination and filtering
 * @route   GET /api/v1/voice-files
 * @access  Private
 */
export const getVoiceFiles = asyncHandler(async (req, res) => {
  const { page, limit, stationName, voiceFileName, routeName, language, search } = req.query;

  logger.debug('Fetching voice files list', { page, limit, routeName });

  const filters = {};
  if (stationName) filters.stationName = stationName;
  if (voiceFileName) filters.voiceFileName = voiceFileName;
  if (routeName) filters.routeName = routeName;
  if (language) filters.language = language;
  if (search) filters.stationName = search;

  const pagination = {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 50
  };

  const result = await voiceService.getAllVoiceFiles(filters, pagination);

  res.status(200).json({
    success: true,
    message: 'Voice files fetched successfully',
    data: result
  });
});

/**
 * @desc    Get voice file mapping by ID
 * @route   GET /api/v1/voice-files/:id
 * @access  Private
 */
export const getVoiceFile = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const voiceFile = await voiceService.getVoiceFileById(id);

  res.status(200).json({
    success: true,
    message: 'Voice file mapping fetched successfully',
    data: voiceFile
  });
});

/**
 * @desc    Get voice file for a specific station (port of ReadVoiceFile)
 * @route   GET /api/v1/voice-files/station/:stationName
 * @access  Private
 */
export const getVoiceFileByStation = asyncHandler(async (req, res) => {
  const { stationName } = req.params;

  const voiceFile = await voiceService.getVoiceFileByStation(stationName);

  if (!voiceFile) {
    res.status(200).json({
      success: true,
      message: `No voice file mapping found for station '${stationName}'`,
      data: null
    });
  } else {
    res.status(200).json({
      success: true,
      message: 'Voice file mapping fetched successfully',
      data: voiceFile
    });
  }
});

/**
 * @desc    Get all voice file names (for dropdown)
 * @route   GET /api/v1/voice-files/names
 * @access  Private
 */
export const getVoiceFileNames = asyncHandler(async (req, res) => {
  const names = await voiceService.getAllVoiceFileNames();

  res.status(200).json({
    success: true,
    message: 'Voice file names fetched successfully',
    data: names
  });
});

/**
 * @desc    Create or update voice file mapping (port of WriteVoiceFile)
 * @route   POST /api/v1/voice-files
 * @access  Private/Admin or Operator
 */
export const createOrUpdateVoiceFile = asyncHandler(async (req, res) => {
  const { stationName, voiceFileName, routeName, language, fileType, voiceType } = req.body;

  if (!stationName || !voiceFileName) {
    return res.status(400).json({
      success: false,
      message: 'stationName and voiceFileName are required'
    });
  }

  logger.info('Creating/updating voice file mapping', { stationName, voiceFileName });

  const result = await voiceService.createOrUpdateVoiceFile(stationName, voiceFileName, {
    routeName, language, fileType, voiceType
  });

  res.status(result.isNew ? 201 : 200).json({
    success: true,
    message: result.isNew
      ? 'Voice file mapping created successfully'
      : 'Voice file mapping updated successfully',
    data: result
  });
});

/**
 * @desc    Update voice file mapping by ID
 * @route   PUT /api/v1/voice-files/:id
 * @access  Private/Admin or Operator
 */
export const updateVoiceFile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;

  logger.info('Updating voice file mapping', { id });

  const voiceFile = await voiceService.updateVoiceFile(id, updateData);

  res.status(200).json({
    success: true,
    message: 'Voice file mapping updated successfully',
    data: voiceFile
  });
});

/**
 * @desc    Delete voice file mapping by ID
 * @route   DELETE /api/v1/voice-files/:id
 * @access  Private/Admin
 */
export const deleteVoiceFile = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.info('Deleting voice file mapping', { id });

  await voiceService.deleteVoiceFile(id);

  res.status(200).json({
    success: true,
    message: 'Voice file mapping deleted successfully'
  });
});

/**
 * @desc    Delete voice file mapping by station name
 * @route   DELETE /api/v1/voice-files/station/:stationName
 * @access  Private/Admin
 */
export const deleteVoiceFileByStation = asyncHandler(async (req, res) => {
  const { stationName } = req.params;

  logger.info('Deleting voice file mapping by station', { stationName });

  await voiceService.deleteVoiceFileByStation(stationName);

  res.status(200).json({
    success: true,
    message: `Voice file mapping for station '${stationName}' deleted successfully`
  });
});

export default {
  getVoiceFiles,
  getVoiceFile,
  getVoiceFileByStation,
  getVoiceFileNames,
  createOrUpdateVoiceFile,
  updateVoiceFile,
  deleteVoiceFile,
  deleteVoiceFileByStation
};
