/**
 * Station Service
 * Business logic for station management
 */

import prisma from '../config/database.js';
import stationRepository from '../repositories/stationRepository.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';

/**
 * Save or update GPS coordinates to BusStopLatLong table
 * This mirrors the old .NET behavior where GPS coordinates are stored in tbl_busstoplatlong
 */
async function saveBusStopLatLong(stationName, latitude, longitude) {
  try {
    const existing = await prisma.busStopLatLong.findFirst({
      where: { StopName: stationName }
    });

    if (existing) {
      await prisma.busStopLatLong.update({
        where: { id: existing.StopId },
        data: {
          Latitude: String(latitude),
          Longitude: String(longitude),
        }
      });
      logger.info('BusStopLatLong updated', { stationName, latitude, longitude });
    } else {
      await prisma.busStopLatLong.create({
        data: {
          StopId: stationName,
          StopName: stationName,
          Latitude: String(latitude),
          Longitude: String(longitude),
        }
      });
      logger.info('BusStopLatLong created', { stationName, latitude, longitude });
    }
  } catch (error) {
    logger.error('Failed to save BusStopLatLong', {
      stationName,
      latitude,
      longitude,
      error: error.message
    });
  }
}


/**
 * Get all stations with pagination and filtering
 */
export const getAllStations = async (filters = {}, pagination = {}) => {
  const { page = 1, limit = 10, sortBy, sortOrder } = pagination;
  const skip = (page - 1) * limit;

  logger.debug('Fetching stations', { filters, pagination });

  const result = await stationRepository.findAll(skip, parseInt(limit), {
    ...filters,
    sortBy,
    sortOrder
  });

  logger.info('Stations fetched successfully', {
    total: result.total,
    page,
    limit
  });

  return {
    stations: result.stations,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: result.total,
      pages: Math.ceil(result.total / limit)
    }
  };
};


/**
 * Get station by ID
 */
export const getStationById = async (id) => {
  const station = await stationRepository.findById(id);

  if (!station) {
    throw new ApiError(404, 'Station not found');
  }

  logger.info('Station fetched by ID', { stationId: id });

  return station;
};


/**
 * Get station by custom StationId (from BusStopLatLong table)
 */
export const getStationByStationId = async (stationId) => {
  const record = await prisma.busStopLatLong.findUnique({
    where: { StopId: stationId }
  });

  if (!record) {
    throw new ApiError(404, 'Station not found');
  }

  logger.info('Station fetched by StopId', { stationId });

  return record;
};


/**
 * Get all stations (Stations are global definitions, not tied to routes)
 */
export const getStationsByRoute = async () => {
  const stations = await prisma.stopDetail.findMany({
    orderBy: { StopName: 'asc' }
  });

  logger.info('All stations fetched', {
    stationCount: stations.length
  });

  return {
    stations,
    total: stations.length
  };
};


/**
 * Get BusStopLatLong record by station name
 * Returns null if not found
 */
export const getBusStopLatLong = async (stationName) => {
  const record = await prisma.busStopLatLong.findFirst({
    where: { StopName: stationName }
  });

  if (record) {
    logger.debug('BusStopLatLong found', { stationName, StopId: record.StopId });
  } else {
    logger.debug('BusStopLatLong not found', { stationName });
  }

  return record;
};

/**
 * Create new station
 * StopDetail model: StopName (PK), Reg1StopName, Reg2StopName, Latitude, Longitude, ...
 * No RouteName field - stations are global stop definitions
 */
export const createStation = async (stationData) => {
  const { StopName } = stationData;

  // Check if stop already exists
  const existing = await stationRepository.exists(StopName);
  if (existing) {
    throw new ApiError(409, `Stop '${StopName}' already exists`);
  }

  // Validate coordinates; keep original string to preserve trailing zeros
  if (stationData.Latitude !== undefined && stationData.Latitude !== null) {
    const lat = Number(stationData.Latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      throw new ApiError(400, 'Invalid latitude (-90 to 90)');
    }
  }

  if (stationData.Longitude !== undefined && stationData.Longitude !== null) {
    const lon = Number(stationData.Longitude);
    if (isNaN(lon) || lon < -180 || lon > 180) {
      throw new ApiError(400, 'Invalid longitude (-180 to 180)');
    }
  }

  logger.debug("Creating station", stationData);

  const station = await stationRepository.create(stationData);

  // Also save GPS coordinates to BusStopLatLong table if provided
  if (stationData.Latitude && stationData.Longitude) {
    await saveBusStopLatLong(station.StopName, stationData.Latitude, stationData.Longitude);
  }

  logger.info('Station created successfully', {
    stationId: station.StopName
  });

  return station;
};


/**
 * Update station
 */
export const updateStation = async (id, stationData) => {
  const existingStation = await stationRepository.findById(id);

  if (!existingStation) {
    throw new ApiError(404, 'Station not found');
  }

  // Validate coordinates; keep original string to preserve trailing zeros
  if (stationData.Latitude !== undefined && stationData.Latitude !== null) {
    const lat = Number(stationData.Latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      throw new ApiError(400, 'Invalid latitude');
    }
  }

  if (stationData.Longitude !== undefined && stationData.Longitude !== null) {
    const lon = Number(stationData.Longitude);
    if (isNaN(lon) || lon < -180 || lon > 180) {
      throw new ApiError(400, 'Invalid longitude');
    }
  }

  const station = await stationRepository.update(id, stationData);

  // Also update GPS coordinates to BusStopLatLong table if provided
  if (stationData.Latitude && stationData.Longitude) {
    await saveBusStopLatLong(existingStation.StopName, stationData.Latitude, stationData.Longitude);
  }

  logger.info('Station updated successfully', {
    stationId: id,
    changes: Object.keys(stationData)
  });

  return station;
};


/**
 * Delete station
 */
export const deleteStation = async (id) => {
  const existingStation = await stationRepository.findById(id);

  if (!existingStation) {
    throw new ApiError(404, 'Station not found');
  }

  await stationRepository.remove(id);

  logger.info('Station deleted successfully', {
    stationId: id,
    StopName: existingStation.StopName
  });

  return { message: 'Station deleted successfully' };
};


/**
 * Reorder stations (DISABLED until DB supports Sequence)
 */
export const reorderStations = async () => {
  throw new ApiError(
    400,
    'Sequence feature not enabled in database. Add Sequence column first.'
  );
};


/**
 * Export
 */
export default {
  getAllStations,
  getStationById,
  getStationByStationId,
  getStationsByRoute,
  getBusStopLatLong,
  createStation,
  updateStation,
  deleteStation,
  reorderStations
};