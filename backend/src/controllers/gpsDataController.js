/**
 * GPS Data Controller
 * Handles GPS data management requests
 */

import gpsService from '../services/gpsService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get all GPS data with pagination
 * @route   GET /api/v1/gps-data
 * @access  Private/Admin or Operator
 */
export const getGPSData = asyncHandler(async (req, res) => {
  const { page, limit, routeName } = req.query;

  logger.debug('Fetching GPS data list', { page, limit, routeName });

  const filters = {};
  if (routeName) filters.routeName = routeName;

  const pagination = {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 10
  };

  const result = await gpsService.getAllGpsData(filters, pagination);

  res.status(200).json({
    success: true,
    message: 'GPS data fetched successfully',
    data: result
  });
});

/**
 * @desc    Get GPS data by route name
 * @route   GET /api/v1/gps-data/route/:routeName
 * @access  Private/Admin or Operator
 */
export const getGPSDataByRoute = asyncHandler(async (req, res) => {
  const { routeName } = req.params;

  logger.debug('Fetching GPS data for route', { routeName });

  const gpsData = await gpsService.getGpsDataByRoute(routeName);

  res.status(200).json({
    success: true,
    message: `GPS data for route '${routeName}' fetched successfully`,
    data: gpsData
  });
});

/**
 * @desc    Create GPS data
 * @route   POST /api/v1/gps-data
 * @access  Private/Admin or Operator
 */
export const createGPSData = asyncHandler(async (req, res) => {
  const gpsData = req.body;

  logger.info('Creating GPS data', {
    RouteName: gpsData.RouteName,
    StopName: gpsData.StopName
  });

  const result = await gpsService.createGpsData(gpsData);

  logger.info('GPS data created successfully', { id: result.id });

  res.status(201).json({
    success: true,
    message: 'GPS data created successfully',
    data: result
  });
});

/**
 * @desc    Update GPS data
 * @route   PUT /api/v1/gps-data/:id
 * @access  Private/Admin or Operator
 */
export const updateGPSData = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const gpsData = req.body;

  logger.info('Updating GPS data', { gpsDataId: id });

  const result = await gpsService.updateGpsData(id, gpsData);

  logger.info('GPS data updated successfully', { id });

  res.status(200).json({
    success: true,
    message: 'GPS data updated successfully',
    data: result
  });
});

/**
 * @desc    Delete GPS data
 * @route   DELETE /api/v1/gps-data/:id
 * @access  Private/Admin
 */
export const deleteGPSData = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.info('Deleting GPS data', { gpsDataId: id });

  await gpsService.deleteGpsData(id);

  res.status(200).json({
    success: true,
    message: 'GPS data deleted successfully'
  });
});

/**
 * @desc    Bulk create GPS data
 * @route   POST /api/v1/gps-data/bulk
 * @access  Private/Admin or Operator
 */
export const bulkCreateGPSData = asyncHandler(async (req, res) => {
  const gpsDataArray = req.body;

  logger.info('Bulk creating GPS data', { count: gpsDataArray?.length });

  const result = await gpsService.bulkCreateGpsData(gpsDataArray);

  res.status(201).json({
    success: true,
    message: `Created ${result.count} GPS records successfully`,
    data: result
  });
});

export default {
  getGPSData,
  getGPSDataByRoute,
  createGPSData,
  updateGPSData,
  deleteGPSData,
  bulkCreateGPSData
};