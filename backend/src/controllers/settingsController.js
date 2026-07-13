/**
 * Settings Controller
 * Handles application settings, bus service types, and language detail requests
 * Port of writeLanguageDetails, writeBusServiceType, readBusServiceType
 */

import settingsService from '../services/settingsService.js';
import * as stopLabelService from '../services/stopLabelService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get all application settings
 * @route   GET /api/v1/settings
 * @access  Private
 */
export const getSettings = asyncHandler(async (req, res) => {
  logger.debug('Fetching settings');

  const settings = settingsService.getAllSettings();

  res.status(200).json({
    success: true,
    message: 'Settings retrieved successfully',
    data: settings
  });
});

/**
 * @desc    Update application settings
 * @route   POST /api/v1/settings
 * @access  Private/Admin
 */
export const saveSettings = asyncHandler(async (req, res) => {
  logger.info('Updating application settings');

  const settings = settingsService.updateSettings(req.body);

  res.status(200).json({
    success: true,
    message: 'Settings saved successfully',
    data: settings
  });
});

// ==================== BUS SERVICE TYPE ENDPOINTS ====================

/**
 * @desc    Get all bus service types (port of readBusServiceType)
 * @route   GET /api/v1/settings/bus-service-types
 * @access  Private
 */
export const getBusServiceTypes = asyncHandler(async (req, res) => {
  logger.debug('Fetching bus service types');

  const serviceTypes = await settingsService.getBusServiceTypes();

  res.status(200).json({
    success: true,
    message: 'Bus service types fetched successfully',
    data: serviceTypes
  });
});

/**
 * @desc    Add bus service type (port of writeBusServiceType)
 * @route   POST /api/v1/settings/bus-service-types
 * @access  Private/Admin or Operator
 */
export const createBusServiceType = asyncHandler(async (req, res) => {
  const { serviceTypeName } = req.body;

  if (!serviceTypeName) {
    return res.status(400).json({
      success: false,
      message: 'serviceTypeName is required'
    });
  }

  logger.info('Creating bus service type', { serviceTypeName });

  const serviceType = await settingsService.createBusServiceType(serviceTypeName);

  res.status(201).json({
    success: true,
    message: 'Bus service type created successfully',
    data: serviceType
  });
});

/**
 * @desc    Update bus service type
 * @route   PUT /api/v1/settings/bus-service-types/:id
 * @access  Private/Admin or Operator
 */
export const updateBusServiceType = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.info('Updating bus service type', { id });

  const serviceType = await settingsService.updateBusServiceType(id, req.body);

  res.status(200).json({
    success: true,
    message: 'Bus service type updated successfully',
    data: serviceType
  });
});

/**
 * @desc    Delete bus service type
 * @route   DELETE /api/v1/settings/bus-service-types/:id
 * @access  Private/Admin
 */
export const deleteBusServiceType = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.info('Deleting bus service type', { id });

  await settingsService.deleteBusServiceType(id);

  res.status(200).json({
    success: true,
    message: 'Bus service type deleted successfully'
  });
});

// ==================== LANGUAGE DETAIL ENDPOINTS ====================

/**
 * @desc    Get language details (port of readLanguageDetails)
 * @route   GET /api/v1/settings/languages
 * @access  Private
 */
export const getLanguageDetails = asyncHandler(async (req, res) => {
  logger.debug('Fetching language details');

  const details = await settingsService.getLanguageDetails();

  res.status(200).json({
    success: true,
    message: 'Language details fetched successfully',
    data: details
  });
});

/**
 * @desc    Save language details (port of writeLanguageDetails)
 * @route   POST /api/v1/settings/languages
 * @access  Private/Admin or Operator
 */
export const saveLanguageDetails = asyncHandler(async (req, res) => {
  logger.info('Saving language details');

  const result = await settingsService.writeLanguageDetails(req.body);

  res.status(200).json({
    success: true,
    message: 'Language details saved successfully',
    data: result
  });
});

/**
 * @desc    Add a new language
 * @route   POST /api/v1/settings/languages/single
 * @access  Private/Admin or Operator
 */
export const addLanguage = asyncHandler(async (req, res) => {
  const { languageName, languageCode } = req.body;

  if (!languageName) {
    return res.status(400).json({
      success: false,
      message: 'languageName is required'
    });
  }

  logger.info('Adding language', { languageName });

  const lang = await settingsService.addLanguage(languageName, languageCode);

  res.status(201).json({
    success: true,
    message: 'Language added successfully',
    data: lang
  });
});

/**
 * @desc    Update a language
 * @route   PUT /api/v1/settings/languages/:languageName
 * @access  Private/Admin or Operator
 */
export const updateLanguage = asyncHandler(async (req, res) => {
  const { languageName } = req.params;

  logger.info('Updating language', { languageName });

  const lang = await settingsService.updateLanguage(languageName, req.body);

  res.status(200).json({
    success: true,
    message: 'Language updated successfully',
    data: lang
  });
});

/**
 * @desc    Remove a language
 * @route   DELETE /api/v1/settings/languages/:languageName
 * @access  Private/Admin
 */
export const removeLanguage = asyncHandler(async (req, res) => {
  const { languageName } = req.params;

  logger.info('Removing language', { languageName });

  await settingsService.removeLanguage(languageName);

  res.status(200).json({
    success: true,
    message: 'Language removed successfully'
  });
});

// ==================== STOP LABELS ====================

/**
 * @desc    Get all stop labels
 * @route   GET /api/v1/settings/stop-labels
 * @access  Private
 */
export const getStopLabels = asyncHandler(async (req, res) => {
  logger.debug('Fetching stop labels');
  const labels = await stopLabelService.getAllStopLabels();

  res.status(200).json({
    success: true,
    data: labels || []
  });
});

/**
 * @desc    Save stop labels
 * @route   POST /api/v1/settings/stop-labels
 * @access  Private/Admin or Operator
 */
export const saveStopLabels = asyncHandler(async (req, res) => {
  logger.info('Saving stop labels');
  const labels = await stopLabelService.saveStopLabels(req.body);

  res.status(200).json({
    success: true,
    message: 'Stop labels saved successfully',
    data: labels
  });
});

// ==================== FONT CONFIG ENDPOINTS ====================

/**
 * @desc    Get font configuration for all 3 language channels
 * @route   GET /api/v1/settings/font-config
 * @access  Private
 */
export const getFontConfig = asyncHandler(async (req, res) => {
  logger.debug('Fetching font configuration');

  const fontConfig = await settingsService.getFontConfig();

  res.status(200).json({
    success: true,
    message: 'Font configuration fetched successfully',
    data: fontConfig
  });
});

/**
 * @desc    Save font configuration (updates font defaults for English, Reg1, Reg2)
 * @route   POST /api/v1/settings/font-config
 * @access  Private/Admin or Operator
 */
export const saveFontConfig = asyncHandler(async (req, res) => {
  logger.info('Saving font configuration');

  const result = await settingsService.saveFontConfig(req.body);

  res.status(200).json({
    success: true,
    message: 'Font configuration saved successfully',
    data: result
  });
});

/**
 * @desc    Clean up duplicate LanguageDetail records
 * @route   POST /api/v1/settings/cleanup-language-records
 * @access  Private/Admin
 */
export const cleanupLanguageRecords = asyncHandler(async (req, res) => {
  logger.info('Cleaning up duplicate language records');

  await settingsService.cleanupDuplicateLanguageRecords();

  // Return the current state after cleanup
  const details = await settingsService.getLanguageDetails();

  res.status(200).json({
    success: true,
    message: 'Language records cleaned up successfully',
    data: details
  });
});

export default {
  getSettings,
  saveSettings,
  getBusServiceTypes,
  createBusServiceType,
  updateBusServiceType,
  deleteBusServiceType,
  getLanguageDetails,
  saveLanguageDetails,
  addLanguage,
  updateLanguage,
  removeLanguage,
  getStopLabels,
  saveStopLabels,
  getFontConfig,
  saveFontConfig,
  cleanupLanguageRecords
};