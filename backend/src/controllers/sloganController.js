/**
 * Slogan Controller
 * Handles multi-language slogan management requests
 */

import sloganService from '../services/sloganService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get all slogans with pagination and filtering
 * @route   GET /api/v1/slogans
 * @access  Private
 */
export const getSlogans = asyncHandler(async (req, res) => {
  const { page, limit, sortBy, sortOrder, search } = req.query;

  logger.debug('Fetching slogans list', { page, limit, search });

  const filters = {};
  if (search) filters.search = search;

  const pagination = {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 10,
    sortBy: sortBy || 'SloganIDName',
    sortOrder: sortOrder || 'asc'
  };

  const result = await sloganService.getAllSlogans(filters, pagination);

  res.status(200).json({
    success: true,
    message: 'Slogans fetched successfully',
    data: result
  });
});

/**
 * @desc    Get slogan by ID
 * @route   GET /api/v1/slogans/:id
 * @access  Private
 */
export const getSlogan = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.debug('Fetching slogan by ID', { sloganId: id });

  const slogan = await sloganService.getSloganById(id);

  res.status(200).json({
    success: true,
    message: 'Slogan fetched successfully',
    data: slogan
  });
});

/**
 * @desc    Get slogans by group ID
 * @route   GET /api/v1/slogans/group/:groupId
 * @access  Private
 */
export const getSlogansByGroup = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  logger.debug('Fetching slogans by group', { groupId });

  const slogans = await sloganService.getSlogansByGroupId(groupId);

  res.status(200).json({
    success: true,
    message: 'Slogans fetched successfully',
    data: slogans
  });
});

/**
 * @desc    Create new slogan
 * @route   POST /api/v1/slogans
 * @access  Private/Admin or Operator
 */
export const createSlogan = asyncHandler(async (req, res) => {
  const sloganData = req.body;

  logger.info('Creating new slogan', {
    hasEnglish: !!sloganData.EnglishSlogan,
    hasReg1: !!sloganData.Reg1Slogan,
    hasReg2: !!sloganData.Reg2Slogan
  });

  const slogan = await sloganService.createSlogan(sloganData);

  res.status(201).json({
    success: true,
    message: 'Slogan created successfully',
    data: slogan
  });
});

/**
 * @desc    Update existing slogan
 * @route   PUT /api/v1/slogans/:id
 * @access  Private/Admin or Operator
 */
export const updateSlogan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const sloganData = req.body;

  logger.info('Updating slogan', { sloganId: id });

  const updatedSlogan = await sloganService.updateSlogan(id, sloganData);

  res.status(200).json({
    success: true,
    message: 'Slogan updated successfully',
    data: updatedSlogan
  });
});

/**
 * @desc    Delete slogan
 * @route   DELETE /api/v1/slogans/:id
 * @access  Private/Admin
 */
export const deleteSlogan = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.info('Deleting slogan', { sloganId: id });

  await sloganService.deleteSlogan(id);

  res.status(200).json({
    success: true,
    message: 'Slogan deleted successfully'
  });
});

/**
 * @desc    Bulk create slogans
 * @route   POST /api/v1/slogans/bulk
 * @access  Private/Admin or Operator
 */
export const bulkCreate = asyncHandler(async (req, res) => {
  const { slogans } = req.body;

  logger.info('Bulk creating slogans', { count: slogans?.length });

  const result = await sloganService.bulkCreate(slogans);

  res.status(201).json({
    success: true,
    message: 'Slogans created successfully',
    data: result
  });
});

export default {
  getSlogans,
  getSlogan,
  getSlogansByGroup,
  createSlogan,
  updateSlogan,
  deleteSlogan,
  bulkCreate
};