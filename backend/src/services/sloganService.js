/**
 * Slogan Service
 * Business logic for multi-language slogan management
 */

import sloganRepository from '../repositories/sloganRepository.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';

/**
 * Get all slogans with pagination and filtering
 */
export const getAllSlogans = async (filters = {}, pagination = {}) => {
  const { page = 1, limit = 10, sortBy, sortOrder } = pagination;
  const skip = (page - 1) * limit;

  logger.debug('Fetching slogans', { filters, pagination });

  const result = await sloganRepository.findAll(skip, parseInt(limit), {
    ...filters,
    sortBy,
    sortOrder
  });

  logger.info('Slogans fetched successfully', {
    total: result.total,
    page,
    limit
  });

  return {
    slogans: result.slogans,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: result.total,
      pages: Math.ceil(result.total / limit)
    }
  };
};

/**
 * Get slogan by ID
 */
export const getSloganById = async (id) => {
  const slogan = await sloganRepository.findById(id);

  if (!slogan) {
    throw new ApiError(404, `Slogan with ID '${id}' not found`);
  }

  logger.debug('Slogan fetched successfully', { sloganId: id });

  return slogan;
};

/**
 * Get slogans by group ID
 */
export const getSlogansByGroupId = async (groupId) => {
  const slogans = await sloganRepository.findByGroupId(groupId);

  logger.debug('Slogans fetched by group', { groupId, count: slogans.length });

  return slogans;
};

/**
 * Create new slogan
 * SloganInternalDetail uses Line1Data (English), Reg1data (Regional 1), Reg2Data (Regional 2)
 */
export const createSlogan = async (sloganData) => {
  // Map legacy field names to SloganInternalDetail fields
  const { EnglishSlogan, Reg1Slogan, Reg2Slogan } = sloganData;
  const { Line1Data, Line2data, Reg1data, Reg2Data } = sloganData;

  const hasContent = EnglishSlogan || Reg1Slogan || Reg2Slogan ||
                     Line1Data || Line2data || Reg1data || Reg2Data;

  if (!hasContent) {
    throw new ApiError(
      400,
      'At least one language slogan must be provided (English, Reg1, or Reg2)'
    );
  }

  const slogan = await sloganRepository.create(sloganData);

  logger.info('Slogan created successfully', { sloganId: slogan.SloganIDName });

  return slogan;
};

/**
 * Update existing slogan
 */
export const updateSlogan = async (id, sloganData) => {
  const existingSlogan = await sloganRepository.findById(id);
  if (!existingSlogan) {
    throw new ApiError(404, `Slogan with ID '${id}' not found`);
  }

  const updatedSlogan = await sloganRepository.update(id, sloganData);

  logger.info('Slogan updated successfully', { sloganId: id });

  return updatedSlogan;
};

/**
 * Delete slogan
 */
export const deleteSlogan = async (id) => {
  const existingSlogan = await sloganRepository.findById(id);
  if (!existingSlogan) {
    throw new ApiError(404, `Slogan with ID '${id}' not found`);
  }

  await sloganRepository.remove(id);

  logger.info('Slogan deleted successfully', { sloganId: id });

  return { message: 'Slogan deleted successfully' };
};

/**
 * Bulk create slogans
 */
export const bulkCreate = async (slogans) => {
  if (!Array.isArray(slogans) || slogans.length === 0) {
    throw new ApiError(400, 'Slogans must be a non-empty array');
  }

  const result = await sloganRepository.bulkCreate(slogans);

  logger.info('Bulk slogans created successfully', {
    total: slogans.length,
    created: result.count
  });

  return result;
};

export default {
  getAllSlogans,
  getSloganById,
  getSlogansByGroupId,
  createSlogan,
  updateSlogan,
  deleteSlogan,
  bulkCreate
};