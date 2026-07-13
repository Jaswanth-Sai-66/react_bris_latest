/**
 * Translate Controller
 * Handles translation API requests
 */

import { translateText, getCacheStats, clearCache } from '../services/translationService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Translate text to Hindi and Telugu
 * @route   POST /api/v1/translate
 * @access  Public (no auth required for translation)
 */
export const translate = asyncHandler(async (req, res) => {
  const { text } = req.body;

  if (!text || typeof text !== 'string') {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Text is required and must be a string',
      },
    });
  }

  if (text.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Text cannot be empty',
      },
    });
  }

  logger.info('Translation request', { text: text.trim() });

  const result = await translateText(text);

  res.status(200).json({
    success: true,
    data: {
      english: result.english,
      hindi: result.hindi,
      telugu: result.telugu,
      cached: result.cached,
    },
  });
});

/**
 * @desc    Get translation cache statistics
 * @route   GET /api/v1/translate/stats
 * @access  Public
 */
export const getStats = asyncHandler(async (req, res) => {
  const stats = getCacheStats();

  res.status(200).json({
    success: true,
    data: stats,
  });
});

/**
 * @desc    Clear translation cache
 * @route   DELETE /api/v1/translate/cache
 * @access  Admin only
 */
export const clearTranslationCache = asyncHandler(async (req, res) => {
  clearCache();

  logger.info('Translation cache cleared via API');

  res.status(200).json({
    success: true,
    message: 'Translation cache cleared successfully',
  });
});

export default {
  translate,
  getStats,
  clearTranslationCache,
};
