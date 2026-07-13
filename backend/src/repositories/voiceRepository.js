/**
 * Voice File Repository
 * Database operations for voice file management
 * Maps stations to voice audio files (port of WriteVoiceFile, ReadVoiceFile, ReadVoiceFileName, FindReadVoiceFileName)
 */

import prisma from '../config/database.js';

/**
 * Find all voice files with pagination and filtering
 */
export const findAll = async (skip = 0, take = 50, filters = {}) => {
  const where = { IsActive: true };

  if (filters.stationName) {
    where.StationName = { contains: filters.stationName, mode: 'insensitive' };
  }

  if (filters.voiceFileName) {
    where.VoiceFileName = { contains: filters.voiceFileName, mode: 'insensitive' };
  }

  if (filters.routeName) {
    where.RouteName = filters.routeName;
  }

  if (filters.language) {
    where.Language = filters.language;
  }

  const [voiceFiles, total] = await Promise.all([
    prisma.voiceFile.findMany({
      where,
      skip,
      take,
      orderBy: { CreatedAt: 'desc' }
    }),
    prisma.voiceFile.count({ where })
  ]);

  return { voiceFiles, total };
};

/**
 * Find voice file by ID
 */
export const findById = async (id) => {
  return await prisma.voiceFile.findUnique({
    where: { Id: parseInt(id) }
  });
};

/**
 * Find voice file by station name (port of ReadVoiceFile)
 * @param {string} stationName
 * @returns {VoiceFile|null}
 */
export const findByStationName = async (stationName) => {
  return await prisma.voiceFile.findFirst({
    where: {
      StationName: { contains: stationName, mode: 'insensitive' },
      IsActive: true
    }
  });
};

/**
 * Find if voice filename exists for a different station (port of ReadVoiceFileName)
 * Checks if a voice file is already used by another station
 */
export const findByVoiceFileName = async (voiceFileName, excludeStationName) => {
  const where = {
    VoiceFileName: voiceFileName,
    IsActive: true
  };
  if (excludeStationName) {
    where.StationName = { not: { contains: excludeStationName, mode: 'insensitive' } };
  }
  return await prisma.voiceFile.findFirst({ where });
};

/**
 * Find if station already has a voice file entry (port of FindReadVoiceFileName)
 */
export const findStationExists = async (stationName) => {
  const where = {
    StationName: { contains: stationName, mode: 'insensitive' },
    IsActive: true
  };
  const record = await prisma.voiceFile.findFirst({ where });
  return { found: !!record };
};

/**
 * Create new voice file mapping (port of WriteVoiceFile for new entries)
 */
export const create = async (voiceFileData) => {
  return await prisma.voiceFile.create({
    data: voiceFileData
  });
};

/**
 * Update voice file mapping (port of WriteVoiceFile for existing entries)
 */
export const update = async (id, voiceFileData) => {
  return await prisma.voiceFile.update({
    where: { Id: parseInt(id) },
    data: voiceFileData
  });
};

/**
 * Update voice file by station name
 */
export const updateByStationName = async (stationName, voiceFileData) => {
  return await prisma.voiceFile.updateMany({
    where: {
      StationName: { contains: stationName, mode: 'insensitive' },
      IsActive: true
    },
    data: voiceFileData
  });
};

/**
 * Delete voice file mapping (soft delete)
 */
export const remove = async (id) => {
  return await prisma.voiceFile.update({
    where: { Id: parseInt(id) },
    data: { IsActive: false }
  });
};

/**
 * Delete voice file by station name (soft delete)
 */
export const removeByStationName = async (stationName) => {
  return await prisma.voiceFile.updateMany({
    where: {
      StationName: { contains: stationName, mode: 'insensitive' },
      IsActive: true
    },
    data: { IsActive: false }
  });
};

/**
 * Get all voice file names (for dropdown/selection)
 */
export const findAllVoiceFileNames = async () => {
  return await prisma.voiceFile.findMany({
    where: { IsActive: true },
    select: { VoiceFileName: true, StationName: true },
    orderBy: { VoiceFileName: 'asc' },
    distinct: ['VoiceFileName']
  });
};

/**
 * Get count of voice files by filter
 */
export const count = async (filters = {}) => {
  const where = { IsActive: true };
  if (filters.routeName) where.RouteName = filters.routeName;
  if (filters.language) where.Language = filters.language;
  return await prisma.voiceFile.count({ where });
};

export default {
  findAll,
  findById,
  findByStationName,
  findByVoiceFileName,
  findStationExists,
  create,
  update,
  updateByStationName,
  remove,
  removeByStationName,
  findAllVoiceFileNames,
  count
};
