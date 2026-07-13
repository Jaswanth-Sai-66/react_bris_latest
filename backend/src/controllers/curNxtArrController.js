import * as curNxtArrService from '../services/curNxtArrService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get current/next/arriving stop label data
 * @route   GET /api/v1/settings/cur-nxt-arr
 * @access  Private
 */
export const getCurNxtArrData = asyncHandler(async (req, res) => {
  logger.debug('Fetching CurNxtArrStop data');

  const data = await curNxtArrService.getCurNxtArrData();

  res.status(200).json({
    success: true,
    message: 'Stop labels retrieved successfully',
    data: data || {},
  });
});

/**
 * @desc    Save current/next/arriving stop label data
 * @route   POST /api/v1/settings/cur-nxt-arr
 * @access  Private/Admin or Operator
 */
export const saveCurNxtArrData = asyncHandler(async (req, res) => {
  logger.info('Saving CurNxtArrStop data');

  const data = await curNxtArrService.saveCurNxtArrData(req.body);

  res.status(200).json({
    success: true,
    message: 'Stop labels saved successfully',
    data,
  });
});

export default {
  getCurNxtArrData,
  saveCurNxtArrData,
};
