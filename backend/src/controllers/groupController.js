/**
 * Group Controller
 * Handles route group management requests
 */

import groupService from '../services/groupService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get all groups with pagination and filtering
 * @route   GET /api/v1/groups
 * @access  Private
 */
export const getGroups = asyncHandler(async (req, res) => {
  const { page, limit, sortBy, sortOrder, search } = req.query;

  logger.debug('Fetching groups list', { page, limit, search });

  const filters = {};
  if (search) filters.search = search;

  const pagination = {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 10,
    sortBy: sortBy || 'GroupName',
    sortOrder: sortOrder || 'asc'
  };

  const result = await groupService.getAllGroups(filters, pagination);

  res.status(200).json({
    success: true,
    message: 'Groups fetched successfully',
    data: result
  });
});

/**
 * @desc    Get group by ID
 * @route   GET /api/v1/groups/:id
 * @access  Private
 */
export const getGroup = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.debug('Fetching group by ID', { groupId: id });

  const group = await groupService.getGroupById(id);

  res.status(200).json({
    success: true,
    message: 'Group fetched successfully',
    data: group
  });
});

/**
 * @desc    Create new group
 * @route   POST /api/v1/groups
 * @access  Private/Admin or Operator
 */
export const createGroup = asyncHandler(async (req, res) => {
  const groupData = req.body;

  logger.info('Creating new group', { groupName: groupData.GroupName });

  const group = await groupService.createGroup(groupData);

  logger.info('Group created successfully', {
    groupId: group.id,
    groupName: group.GroupName
  });

  res.status(201).json({
    success: true,
    message: 'Group created successfully',
    data: group
  });
});

/**
 * @desc    Update group
 * @route   PUT /api/v1/groups/:id
 * @access  Private/Admin or Operator
 */
export const updateGroup = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const groupData = req.body;

  logger.info('Updating group', { groupId: id, ...groupData });

  const group = await groupService.updateGroup(id, groupData);

  res.status(200).json({
    success: true,
    message: 'Group updated successfully',
    data: group
  });
});

/**
 * @desc    Delete group
 * @route   DELETE /api/v1/groups/:id
 * @access  Private/Admin
 */
export const deleteGroup = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.info('Deleting group', { groupId: id });

  await groupService.deleteGroup(id);

  res.status(200).json({
    success: true,
    message: 'Group deleted successfully'
  });
});

/**
 * @desc    Add route to group
 * @route   POST /api/v1/groups/:id/routes
 * @access  Private/Admin or Operator
 */
export const addRoute = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { routeName } = req.body;

  logger.info('Adding route to group', { groupId: id, routeName });

  const updatedGroup = await groupService.addRouteToGroup(id, routeName);

  res.status(200).json({
    success: true,
    message: `Route '${routeName}' added to group successfully`,
    data: updatedGroup
  });
});

/**
 * @desc    Remove route from group
 * @route   DELETE /api/v1/groups/:id/routes/:routeName
 * @access  Private/Admin or Operator
 */
export const removeRoute = asyncHandler(async (req, res) => {
  const { id, routeName } = req.params;

  logger.info('Removing route from group', { groupId: id, routeName });

  const updatedGroup = await groupService.removeRouteFromGroup(id, routeName);

  res.status(200).json({
    success: true,
    message: `Route '${routeName}' removed from group successfully`,
    data: updatedGroup
  });
});

export default {
  getGroups,
  getGroup,
  createGroup,
  updateGroup,
  deleteGroup,
  addRoute,
  removeRoute
};