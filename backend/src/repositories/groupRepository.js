import prisma from '../config/database.js';

/**
 * Allowed sortable fields (security whitelist)
 */
const ALLOWED_SORT_FIELDS = ['GroupName', 'VersionNo'];

/**
 * Find group by name
 */
export const findByName = async (groupName) => {
  return prisma.groupDetail.findUnique({
    where: { GroupName: groupName }
  });
};

/**
 * Find group by GroupName (primary key)
 */
export const findById = async (groupName) => {
  return prisma.groupDetail.findUnique({
    where: { GroupName: groupName }
  });
};

/**
 * Create group
 */
export const create = async (groupData) => {
  return prisma.groupDetail.create({
    data: groupData
  });
};

/**
 * Update group
 */
export const update = async (groupName, groupData) => {
  return prisma.groupDetail.update({
    where: { GroupName: groupName },
    data: groupData
  });
};

/**
 * Delete group
 */
export const remove = async (groupName) => {
  return prisma.groupDetail.delete({
    where: { GroupName: groupName }
  });
};

/**
 * Get all groups (FIXED SIGNATURE)
 * IMPORTANT: matches service layer properly
 */
export const findAll = async (
  skip = 0,
  take = 10,
  search = '',
  sortBy = 'GroupName',
  sortOrder = 'asc'
) => {
  const safeSortBy = ALLOWED_SORT_FIELDS.includes(sortBy)
    ? sortBy
    : 'GroupName';

  const safeSortOrder = sortOrder === 'desc' ? 'desc' : 'asc';

  const where = search
    ? {
        OR: [
          {
            GroupName: {
              contains: search,
              mode: 'insensitive'
            }
          },
          {
            VersionNo: {
              contains: search,
              mode: 'insensitive'
            }
          }
        ]
      }
    : {};

  const [groups, total] = await Promise.all([
    prisma.groupDetail.findMany({
      skip: Number(skip),
      take: Number(take),
      where,
      orderBy: {
        [safeSortBy]: safeSortOrder
      }
    }),

    prisma.groupDetail.count({ where })
  ]);

  return { groups, total };
};

/**
 * Check existence
 */
export const existsByName = async (groupName) => {
  const group = await prisma.groupDetail.findUnique({
    where: { GroupName: groupName }
  });

  return !!group;
};

export default {
  findByName,
  findById,
  create,
  update,
  remove,
  findAll,
  existsByName
};