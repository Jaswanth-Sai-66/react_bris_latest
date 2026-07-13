/**
 * Slogan Repository
 * Database operations for multi-language slogans (SloganInternalDetail)
 */

import prisma from '../config/database.js';

/**
 * Find all slogans with pagination and filtering
 */
export const findAll = async (skip = 0, take = 10, filters = {}) => {
  const where = {};

  if (filters.sloganIdName) {
    where.SloganIDName = filters.sloganIdName;
  }

  if (filters.search) {
    where.OR = [
      { Line1Data: { contains: filters.search, mode: 'insensitive' } },
      { Reg1data: { contains: filters.search, mode: 'insensitive' } },
      { Reg2Data: { contains: filters.search, mode: 'insensitive' } }
    ];
  }

  const [slogans, total] = await Promise.all([
    prisma.sloganInternalDetail.findMany({
      where,
      skip,
      take,
      orderBy: { SloganIDName: 'asc' }
    }),
    prisma.sloganInternalDetail.count({ where })
  ]);

  return { slogans, total };
};

/**
 * Find slogan by ID
 */
export const findById = async (id) => {
  return await prisma.sloganInternalDetail.findUnique({
    where: { SloganIDName: String(id) }
  });
};

/**
 * Find slogans by group ID (SloganInternalDetail uses DisplayBoardType)
 */
export const findByGroupId = async (groupId) => {
  return await prisma.sloganInternalDetail.findMany({
    where: { DisplayBoardType: Number(groupId) },
    orderBy: { SloganIDName: 'asc' }
  });
};

/**
 * Create new slogan
 */
export const create = async (sloganData) => {
  return await prisma.sloganInternalDetail.create({
    data: sloganData
  });
};

/**
 * Update slogan
 */
export const update = async (id, sloganData) => {
  return await prisma.sloganInternalDetail.update({
    where: { SloganIDName: String(id) },
    data: sloganData
  });
};

/**
 * Delete slogan
 */
export const remove = async (id) => {
  return await prisma.sloganInternalDetail.delete({
    where: { SloganIDName: String(id) }
  });
};

/**
 * Bulk create slogans
 */
export const bulkCreate = async (slogans) => {
  return await prisma.sloganInternalDetail.createMany({
    data: slogans,
    skipDuplicates: true
  });
};

export default {
  findAll,
  findById,
  findByGroupId,
  create,
  update,
  remove,
  bulkCreate
};