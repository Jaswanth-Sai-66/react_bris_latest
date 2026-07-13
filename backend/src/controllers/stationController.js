/**
 * Station Controller
 * Handles station management requests
 */

import stationService from '../services/stationService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get all stations with pagination and filtering
 * @route   GET /api/v1/stations
 * @access  Private
 */
export const getStations = asyncHandler(async (req, res) => {
  const { page, limit, sortBy, sortOrder, routeName, search, isActive } = req.query;

  logger.debug('Fetching stations list', { page, limit, routeName, search, isActive });

  const filters = {};
  if (routeName) filters.routeName = routeName;
  if (isActive !== undefined) filters.isActive = isActive === 'true';
  if (search) filters.search = search;

  const pagination = {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 10,
    sortBy: sortBy || 'StopName',
    sortOrder: sortOrder || 'asc'
  };

  const result = await stationService.getAllStations(filters, pagination);

  res.status(200).json({
    success: true,
    message: 'Stations fetched successfully',
    data: result
  });
});

/**
 * @desc    Get station by ID
 * @route   GET /api/v1/stations/:id
 * @access  Private
 */
export const getStation = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.debug('Fetching station by ID', { stationId: id });

  const station = await stationService.getStationById(id);

  res.status(200).json({
    success: true,
    message: 'Station fetched successfully',
    data: station
  });
});

/**
 * @desc    Get station by custom StationId
 * @route   GET /api/v1/stations/station-id/:stationId
 * @access  Private
 */
export const getStationByStationId = asyncHandler(async (req, res) => {
  const { stationId } = req.params;

  logger.debug('Fetching station by StationId', { stationId });

  const station = await stationService.getStationByStationId(stationId);

  res.status(200).json({
    success: true,
    message: 'Station fetched successfully',
    data: station
  });
});

/**
 * @desc    Get all stations for a specific route
 * @route   GET /api/v1/stations/route/:routeName
 * @access  Private
 */
export const getStationsByRoute = asyncHandler(async (req, res) => {
  const { routeName } = req.params;

  logger.debug('Fetching stations for route', { routeName });

  const result = await stationService.getStationsByRoute(routeName);

  res.status(200).json({
    success: true,
    message: `Stations for route '${routeName}' fetched successfully`,
    data: result
  });
});

/**
 * @desc    Create new station
 * @route   POST /api/v1/stations
 * @access  Private/Admin or Operator
 */
export const createStation = asyncHandler(async (req, res) => {
  const stationData = req.body;

  logger.info('Creating new station', {
    StopName: stationData.StopName
  });

  const station = await stationService.createStation(stationData);

  logger.info('Station created successfully', { stationId: station.StopName });

  res.status(201).json({
    success: true,
    message: 'Station created successfully',
    data: station
  });
});

/**
 * @desc    Update station
 * @route   PUT /api/v1/stations/:id
 * @access  Private/Admin or Operator
 */
export const updateStation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const stationData = req.body;

  logger.info('Updating station', { stationId: id });

  const station = await stationService.updateStation(id, stationData);

  logger.info('Station updated successfully', { stationId: id });

  res.status(200).json({
    success: true,
    message: 'Station updated successfully',
    data: station
  });
});

/**
 * @desc    Delete station
 * @route   DELETE /api/v1/stations/:id
 * @access  Private/Admin
 */
export const deleteStation = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.info('Deleting station', { stationId: id });

  await stationService.deleteStation(id);

  res.status(200).json({
    success: true,
    message: 'Station deleted successfully'
  });
});

/**
 * @desc    Get GPS coordinates for a station from BusStopLatLong
 * @route   GET /api/v1/stations/bus-stop-lat-long/:stationName
 * @access  Private
 */
export const getBusStopLatLong = asyncHandler(async (req, res) => {
  const { stationName } = req.params;

  logger.debug('Fetching BusStopLatLong for station', { stationName });

  const record = await stationService.getBusStopLatLong(stationName);

  res.status(200).json({
    success: true,
    message: 'GPS coordinates fetched successfully',
    data: record
  });
});

/**
 * @desc    Reorder stations (update sequence)
 * @route   PUT /api/v1/stations/reorder
 * @access  Private/Admin or Operator
 */
export const reorderStations = asyncHandler(async (req, res) => {
  const { routeName, stations } = req.body;

  logger.info('Reordering stations', { routeName, stationCount: stations?.length });

  const updatedStations = await stationService.reorderStations(routeName, stations);

  logger.info('Stations reordered successfully', {
    routeName,
    updatedCount: updatedStations.length
  });

  res.status(200).json({
    success: true,
    message: 'Stations reordered successfully',
    data: updatedStations
  });
});

export default {
  getStations,
  getStation,
  getStationByStationId,
  getStationsByRoute,
  getBusStopLatLong,
  createStation,
  updateStation,
  deleteStation,
  reorderStations
};