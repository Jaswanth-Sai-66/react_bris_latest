/**
 * Group Service
 * Business logic for route group management
 */

import groupRepository from '../repositories/groupRepository.js';
import routeRepository from '../repositories/routeRepository.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';

/**
 * Get all groups with pagination and filtering
 */
export const getAllGroups = async (filters = {}, pagination = {}) => {
  const {
    page = 1,
    limit = 10,
    sortBy = 'GroupName',
    sortOrder = 'asc'
  } = pagination;

  const skip = (page - 1) * limit;

  // ✅ FIX: ensure search is always string
  const search = typeof filters.search === 'string' ? filters.search : '';

  logger.debug('Fetching groups', { filters, pagination });

  const result = await groupRepository.findAll(
    skip,
    parseInt(limit),
    search,
    sortBy,
    sortOrder
  );

  logger.info('Groups fetched successfully', {
    total: result.total,
    page,
    limit
  });

  return {
    groups: result.groups,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total: result.total,
      pages: Math.ceil(result.total / limit)
    }
  };
};

/**
 * Get group by ID
 */
export const getGroupById = async (id) => {
  const group = await groupRepository.findById(id);

  if (!group) {
    throw new ApiError(404, `Group with ID '${id}' not found`);
  }

  return group;
};

/**
 * Create new group
 */
export const createGroup = async (groupData) => {
  const existingGroup = await groupRepository.findByName(groupData.GroupName);

  if (existingGroup) {
    throw new ApiError(409, `Group '${groupData.GroupName}' already exists`);
  }

  // Validate routes if provided
  if (groupData.RouteNames) {
    const routeNames = Array.isArray(groupData.RouteNames)
      ? groupData.RouteNames
      : groupData.RouteNames.split(',').map(r => r.trim());

    for (const routeName of routeNames) {
      const route = await routeRepository.findByRouteName(routeName);
      if (!route) {
        throw new ApiError(400, `Route '${routeName}' not found`);
      }
    }

    groupData.RouteNames = routeNames.join(',');
  }

  const group = await groupRepository.create(groupData);

  logger.info('Group created successfully', {
    groupId: group.id,
    groupName: group.GroupName
  });

  return group;
};

/**
 * Update group
 */
export const updateGroup = async (id, groupData) => {
  const existingGroup = await groupRepository.findById(id);

  if (!existingGroup) {
    throw new ApiError(404, `Group with ID '${id}' not found`);
  }

  if (
    groupData.GroupName &&
    groupData.GroupName !== existingGroup.GroupName
  ) {
    const nameExists = await groupRepository.findByName(groupData.GroupName);

    if (nameExists) {
      throw new ApiError(409, `Group '${groupData.GroupName}' already exists`);
    }
  }

  if (groupData.RouteNames) {
    const routeNames = Array.isArray(groupData.RouteNames)
      ? groupData.RouteNames
      : groupData.RouteNames.split(',').map(r => r.trim());

    for (const routeName of routeNames) {
      const route = await routeRepository.findByRouteName(routeName);
      if (!route) {
        throw new ApiError(400, `Route '${routeName}' not found`);
      }
    }

    groupData.RouteNames = routeNames.join(',');
  }

  const group = await groupRepository.update(id, groupData);

  logger.info('Group updated successfully', {
    groupId: id,
    groupName: group.GroupName
  });

  return group;
};

/**
 * Delete group
 */
export const deleteGroup = async (id) => {
  const group = await groupRepository.findById(id);

  if (!group) {
    throw new ApiError(404, `Group with ID '${id}' not found`);
  }

  await groupRepository.remove(id);

  logger.info('Group deleted successfully', {
    groupId: id,
    groupName: group.GroupName
  });

  return { message: 'Group deleted successfully' };
};

/**
 * Add route to group
 */
export const addRouteToGroup = async (groupId, routeName) => {
  const group = await groupRepository.findById(groupId);

  if (!group) {
    throw new ApiError(404, `Group with ID '${groupId}' not found`);
  }

  const route = await routeRepository.findByRouteName(routeName);

  if (!route) {
    throw new ApiError(404, `Route '${routeName}' not found`);
  }

  const existingRoutes = group.RouteNames
    ? group.RouteNames.split(',').map(r => r.trim())
    : [];

  if (existingRoutes.includes(routeName)) {
    throw new ApiError(
      409,
      `Route '${routeName}' already in group '${group.GroupName}'`
    );
  }

  existingRoutes.push(routeName);

  const updatedGroup = await groupRepository.update(groupId, {
    RouteNames: existingRoutes.join(',')
  });

  logger.info('Route added to group', {
    groupId,
    routeName
  });

  return updatedGroup;
};

/**
 * Remove route from group
 */
export const removeRouteFromGroup = async (groupId, routeName) => {
  const group = await groupRepository.findById(groupId);

  if (!group) {
    throw new ApiError(404, `Group with ID '${groupId}' not found`);
  }

  const existingRoutes = group.RouteNames
    ? group.RouteNames.split(',').map(r => r.trim())
    : [];

  if (!existingRoutes.includes(routeName)) {
    throw new ApiError(
      400,
      `Route '${routeName}' not in group '${group.GroupName}'`
    );
  }

  const updatedRoutes = existingRoutes.filter(r => r !== routeName);

  const updatedGroup = await groupRepository.update(groupId, {
    RouteNames: updatedRoutes.join(',')
  });

  logger.info('Route removed from group', {
    groupId,
    routeName
  });

  return updatedGroup;
};

export default {
  getAllGroups,
  getGroupById,
  createGroup,
  updateGroup,
  deleteGroup,
  addRouteToGroup,
  removeRouteFromGroup
};