/**
 * Route Repository
 * Database operations for routes
 */

import prisma from '../config/database.js';

/**
 * Find route by RouteName
 */
export const findByRouteName = async (routeName) => {
  return await prisma.routeDetail.findUnique({
    where: { RouteName: routeName }
  });
};

/**
 * Find route by ID
 */
export const findById = async (id) => {
  return await prisma.routeDetail.findUnique({
    where: { RouteName: id }
  });
};

/**
 * Create new route
 */
export const create = async (routeData) => {
  console.log('PRISMA INSERT START:', routeData);

  const result = await prisma.routeDetail.create({
    data: routeData
  });

  console.log('PRISMA INSERT RESULT:', result);

  return result;
};

/**
 * Update route
 */
export const update = async (routeName, routeData) => {
  return await prisma.routeDetail.update({
    where: { RouteName: routeName },
    data: routeData
  });
};

/**
 * Delete route
 */
export const remove = async (routeName) => {
  return await prisma.routeDetail.delete({
    where: { RouteName: routeName }
  });
};

/**
 * Get all routes with pagination and filtering
 */
export const findAll = async (skip = 0, take = 10, filters = {}) => {
  const where = {};

  if (filters.search) {
    where.OR = [
      { RouteName: { contains: filters.search, mode: 'insensitive' } },
      { Reg1RouteName: { contains: filters.search, mode: 'insensitive' } },
      { Reg2RouteName: { contains: filters.search, mode: 'insensitive' } },
      { SrcName: { contains: filters.search, mode: 'insensitive' } },
      { DesName: { contains: filters.search, mode: 'insensitive' } }
    ];
  }

  const [routes, total] = await Promise.all([
    prisma.routeDetail.findMany({
      where,
      skip,
      take,
      orderBy: {
        RouteName: 'asc'
      }
    }),

    prisma.routeDetail.count({
      where
    })
  ]);

  return { routes, total };
};

export default {
  findByRouteName,
  findById,
  create,
  update,
  remove,
  findAll
};