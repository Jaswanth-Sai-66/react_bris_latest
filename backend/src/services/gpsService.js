/**
 * GPS Data Service
 * Business logic for GPS distance management
 */

import gpsRepository from '../repositories/gpsRepository.js';
import routeRepository from '../repositories/routeRepository.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';

/**
 * Get all GPS data with pagination and filtering
 */
export const getAllGpsData = async (filters = {}, pagination = {}) => {
  const { page = 1, limit = 10, sortBy, sortOrder } = pagination;
  const skip = (page - 1) * limit;

  logger.debug('Fetching GPS data', { filters, pagination });

  const result = await gpsRepository.findAll(skip, parseInt(limit), {
    ...filters,
    sortBy,
    sortOrder
  });

  logger.info('GPS data fetched successfully', {
    total: result.total,
    page,
    limit
  });

  return {
    gpsData: result.gpsData,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: result.total,
      pages: Math.ceil(result.total / limit)
    }
  };
};

/**
 * Get GPS data by ID
 */
export const getGpsDataById = async (id) => {
  const gpsData = await gpsRepository.findById(id);

  if (!gpsData) {
    throw new ApiError(404, `GPS data with ID '${id}' not found`);
  }

  return gpsData;
};

/**
 * Get GPS data by route name
 */
export const getGpsDataByRoute = async (routeName) => {
  // Verify route exists
  const route = await routeRepository.findByRouteName(routeName);
  if (!route) {
    throw new ApiError(404, `Route '${routeName}' not found`);
  }

  const gpsData = await gpsRepository.findByRouteName(routeName);
  logger.info('GPS data fetched for route', { routeName, count: gpsData.length });

  return gpsData;
};

/**
 * Create GPS data
 */
export const createGpsData = async (gpsData) => {
  // Verify route exists
  if (gpsData.RouteName) {
    const route = await routeRepository.findByRouteName(gpsData.RouteName);
    if (!route) {
      throw new ApiError(404, `Route '${gpsData.RouteName}' not found`);
    }
  }

  const created = await gpsRepository.create(gpsData);
  logger.info('GPS data created', { id: created.id, routeName: gpsData.RouteName });

  return created;
};

/**
 * Update GPS data
 */
export const updateGpsData = async (id, gpsData) => {
  // Verify GPS data exists
  const existing = await gpsRepository.findById(id);
  if (!existing) {
    throw new ApiError(404, `GPS data with ID '${id}' not found`);
  }

  // Verify route exists if changing route
  if (gpsData.RouteName && gpsData.RouteName !== existing.RouteName) {
    const route = await routeRepository.findByRouteName(gpsData.RouteName);
    if (!route) {
      throw new ApiError(404, `Route '${gpsData.RouteName}' not found`);
    }
  }

  const updated = await gpsRepository.update(id, gpsData);
  logger.info('GPS data updated', { id, routeName: gpsData.RouteName });

  return updated;
};

/**
 * Delete GPS data
 */
export const deleteGpsData = async (id) => {
  const existing = await gpsRepository.findById(id);
  if (!existing) {
    throw new ApiError(404, `GPS data with ID '${id}' not found`);
  }

  await gpsRepository.remove(id);
  logger.info('GPS data deleted', { id, routeName: existing.RouteName });

  return { message: 'GPS data deleted successfully' };
};

/**
 * Delete all GPS data for a route
 */
export const deleteGpsDataByRoute = async (routeName) => {
  // Verify route exists
  const route = await routeRepository.findByRouteName(routeName);
  if (!route) {
    throw new ApiError(404, `Route '${routeName}' not found`);
  }

  const result = await gpsRepository.deleteByRoute(routeName);
  logger.info('GPS data deleted for route', { routeName, count: result.count });

  return { message: `Deleted ${result.count} GPS records for route '${routeName}'` };
};

/**
 * Bulk create GPS data
 */
export const bulkCreateGpsData = async (gpsDataArray) => {
  if (!Array.isArray(gpsDataArray) || gpsDataArray.length === 0) {
    throw new ApiError(400, 'GPS data must be a non-empty array');
  }

  // Validate each record
  for (let i = 0; i < gpsDataArray.length; i++) {
    const gps = gpsDataArray[i];
    
    if (!gps.RouteName) {
      throw new ApiError(400, `GPS data at index ${i}: RouteName is required`);
    }

    // Verify route exists
    const route = await routeRepository.findByRouteName(gps.RouteName);
    if (!route) {
      throw new ApiError(404, `Route '${gps.RouteName}' not found at index ${i}`);
    }
  }

  const result = await gpsRepository.bulkCreate(gpsDataArray);
  logger.info('Bulk GPS data created', { total: gpsDataArray.length, created: result.count });

  return result;
};

export default {
  getAllGpsData,
  getGpsDataById,
  getGpsDataByRoute,
  createGpsData,
  updateGpsData,
  deleteGpsData,
  deleteGpsDataByRoute,
  bulkCreateGpsData
};