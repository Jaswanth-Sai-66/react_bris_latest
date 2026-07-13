/**
 * Display Repository
 * Database operations for display board configurations
 */

import prisma from '../config/database.js';

/**
 * Find front display config by route name
 */
export const findFrontByRoute = async (routeName) => {
  return await prisma.frontDisplayBoard.findFirst({
    where: { RouteNo: routeName }
  });
};

/**
 * Find rear display config by route name
 */
export const findRearByRoute = async (routeName) => {
  return await prisma.rearDisplayBoard.findFirst({
    where: { RouteNo: routeName }
  });
};

/**
 * Find side display config by route name
 */
export const findSideByRoute = async (routeName) => {
  return await prisma.sideDisplayBoard.findFirst({
    where: { RouteNo: routeName }
  });
};

/**
 * Find internal display config by route name
 */
export const findInternalByRoute = async (routeName) => {
  return await prisma.internalDisplayBoard.findFirst({
    where: { GroupId: routeName }
  });
};

/**
 * Find front display config by groupId
 */
export const findFrontByGroup = async (groupId) => {
  return await prisma.frontDisplayBoard.findFirst({
    where: { GroupId: groupId }
  });
};

/**
 * Find rear display config by groupId
 */
export const findRearByGroup = async (groupId) => {
  return await prisma.rearDisplayBoard.findFirst({
    where: { GroupId: groupId }
  });
};

/**
 * Find side display config by groupId
 */
export const findSideByGroup = async (groupId) => {
  return await prisma.sideDisplayBoard.findFirst({
    where: { GroupId: groupId }
  });
};

/**
 * Find internal display config by groupId
 */
export const findInternalByGroup = async (groupId) => {
  return await prisma.internalDisplayBoard.findFirst({
    where: { GroupId: groupId }
  });
};

/**
 * Upsert front display config by GroupId
 */
export const upsertFrontByGroup = async (groupId, configData) => {
  const existing = await findFrontByGroup(groupId);
  if (existing) {
    return await prisma.frontDisplayBoard.update({
      where: { id: existing.id },
      data: configData
    });
  }
  return await prisma.frontDisplayBoard.create({ data: configData });
};

/**
 * Upsert rear display config by GroupId
 */
export const upsertRearByGroup = async (groupId, configData) => {
  const existing = await findRearByGroup(groupId);
  if (existing) {
    return await prisma.rearDisplayBoard.update({
      where: { id: existing.id },
      data: configData
    });
  }
  return await prisma.rearDisplayBoard.create({ data: configData });
};

/**
 * Upsert side display config by GroupId
 */
export const upsertSideByGroup = async (groupId, configData) => {
  const existing = await findSideByGroup(groupId);
  if (existing) {
    return await prisma.sideDisplayBoard.update({
      where: { id: existing.id },
      data: configData
    });
  }
  return await prisma.sideDisplayBoard.create({ data: configData });
};

/**
 * Upsert internal display config by GroupId
 */
export const upsertInternalByGroup = async (groupId, configData) => {
  const existing = await findInternalByGroup(groupId);
  if (existing) {
    return await prisma.internalDisplayBoard.update({
      where: { id: existing.id },
      data: configData
    });
  }
  return await prisma.internalDisplayBoard.create({ data: configData });
};

/**
 * Create front display config
 */
export const createFront = async (configData) => {
  return await prisma.frontDisplayBoard.create({
    data: configData
  });
};

/**
 * Create rear display config
 */
export const createRear = async (configData) => {
  return await prisma.rearDisplayBoard.create({
    data: configData
  });
};

/**
 * Create side display config
 */
export const createSide = async (configData) => {
  return await prisma.sideDisplayBoard.create({
    data: configData
  });
};

/**
 * Create internal display config
 */
export const createInternal = async (configData) => {
  return await prisma.internalDisplayBoard.create({
    data: configData
  });
};

/**
 * Update front display config
 */
export const updateFront = async (routeName, configData) => {
  return await prisma.frontDisplayBoard.updateMany({
    where: { RouteNo: routeName },
    data: configData
  });
};

/**
 * Update rear display config
 */
export const updateRear = async (routeName, configData) => {
  return await prisma.rearDisplayBoard.updateMany({
    where: { RouteNo: routeName },
    data: configData
  });
};

/**
 * Update side display config
 */
export const updateSide = async (routeName, configData) => {
  return await prisma.sideDisplayBoard.updateMany({
    where: { RouteNo: routeName },
    data: configData
  });
};

/**
 * Update internal display config
 */
export const updateInternal = async (routeName, configData) => {
  return await prisma.internalDisplayBoard.updateMany({
    where: { GroupId: routeName },
    data: configData
  });
};

/**
 * Delete all display configs for a route
 */
export const deleteByRoute = async (routeName) => {
  await Promise.all([
    prisma.frontDisplayBoard.deleteMany({ where: { RouteNo: routeName } }),
    prisma.rearDisplayBoard.deleteMany({ where: { RouteNo: routeName } }),
    prisma.sideDisplayBoard.deleteMany({ where: { RouteNo: routeName } }),
    prisma.internalDisplayBoard.deleteMany({ where: { GroupId: routeName } })
  ]);
};

export default {
  findFrontByRoute,
  findRearByRoute,
  findSideByRoute,
  findInternalByRoute,
  findFrontByGroup,
  findRearByGroup,
  findSideByGroup,
  findInternalByGroup,
  upsertFrontByGroup,
  upsertRearByGroup,
  upsertSideByGroup,
  upsertInternalByGroup,
  createFront,
  createRear,
  createSide,
  createInternal,
  updateFront,
  updateRear,
  updateSide,
  updateInternal,
  deleteByRoute
};