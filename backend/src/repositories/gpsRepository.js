/**
 * GPS Data Repository
 * Database operations for GPS distance information
 */

import prisma from '../config/database.js';

/**
 * Find all GPS data with pagination and filtering
 */
export const findAll = async (skip = 0, take = 10, filters = {}) => {
  const where = {};

  if (filters.routeName) {
    where.RouteName = filters.routeName;
  }

  if (filters.stopName) {
    where.StopName = { contains: filters.stopName, mode: 'insensitive' };
  }

  const [gpsData, total] = await Promise.all([
    prisma.gpsDataInfo.findMany({
      where,
      skip,
      take,
      orderBy: filters.sortBy ? { [filters.sortBy]: filters.sortOrder || 'asc' } : { id: 'asc' }
    }),
    prisma.gpsDataInfo.count({ where })
  ]);

  return { gpsData, total };
};

/**
 * Find GPS data by ID
 */
export const findById = async (id) => {
  return await prisma.gpsDataInfo.findUnique({
    where: { id: parseInt(id) }
  });
};

/**
 * Find GPS data by route name
 */
export const findByRouteName = async (routeName) => {
  return await prisma.gpsDataInfo.findMany({
    where: { RouteName: routeName },
    orderBy: { id: 'asc' }
  });
};

/**
 * Create GPS data
 */
export const create = async (gpsData) => {
  return await prisma.gpsDataInfo.create({
    data: gpsData
  });
};

/**
 * Update GPS data
 */
export const update = async (id, gpsData) => {
  return await prisma.gpsDataInfo.update({
    where: { id: parseInt(id) },
    data: gpsData
  });
};

/**
 * Delete GPS data
 */
export const remove = async (id) => {
  return await prisma.gpsDataInfo.delete({
    where: { id: parseInt(id) }
  });
};

/**
 * Delete all GPS data for a route
 */
export const deleteByRoute = async (routeName) => {
  return await prisma.gpsDataInfo.deleteMany({
    where: { RouteName: routeName }
  });
};

/**
 * Bulk create GPS data
 */
export const bulkCreate = async (gpsDataArray) => {
  return await prisma.gpsDataInfo.createMany({
    data: gpsDataArray,
    skipDuplicates: true
  });
};

export default {
  findAll,
  findById,
  findByRouteName,
  create,
  update,
  remove,
  deleteByRoute,
  bulkCreate
};