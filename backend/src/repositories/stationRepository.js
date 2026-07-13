/**
 * Station Repository
 * Database operations for bus stations/stops
 * Maps to tbl_stopdetails (.NET: StopDetail model)
 */

import prisma from '../config/database.js';

/**
 * Find all stations with pagination and filtering
 */
export const findAll = async (skip = 0, take = 10, filters = {}) => {
  const where = {};

  if (filters.search) {
    where.OR = [
      { StopName: { contains: filters.search, mode: 'insensitive' } },
      { Reg1StopName: { contains: filters.search, mode: 'insensitive' } },
      { Reg2StopName: { contains: filters.search, mode: 'insensitive' } }
    ];
  }

  const [stations, total] = await Promise.all([
    prisma.stopDetail.findMany({
      where,
      skip,
      take,
      orderBy: filters.sortBy ? { [filters.sortBy]: filters.sortOrder || 'asc' } : { StopName: 'asc' }
    }),
    prisma.stopDetail.count({ where })
  ]);

  return { stations, total };
};

/**
 * Find station by StopName (primary key)
 */
export const findById = async (stopName) => {
  return await prisma.stopDetail.findUnique({
    where: { StopName: stopName }
  });
};

/**
 * Create new station
 */
export const create = async (stationData) => {
  return await prisma.stopDetail.create({
    data: stationData
  });
};

/**
 * Update station
 */
export const update = async (stopName, stationData) => {
  return await prisma.stopDetail.update({
    where: { StopName: stopName },
    data: stationData
  });
};

/**
 * Delete station
 */
export const remove = async (stopName) => {
  return await prisma.stopDetail.delete({
    where: { StopName: stopName }
  });
};

/**
 * Update station sequence/order
 */
export const updateSequence = async () => {
  return [];
};

/**
 * Check if station exists by StopName
 */
export const exists = async (stopName) => {
  const station = await prisma.stopDetail.findUnique({
    where: { StopName: stopName }
  });
  return !!station;
};

export default {
  findAll,
  findById,
  create,
  update,
  remove,
  updateSequence,
  exists
};