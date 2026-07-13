/**
 * Translate Routes
 * Translation API endpoints
 */

import express from 'express';
import * as translateController from '../controllers/translateController.js';

const router = express.Router();

// POST /api/v1/translate - Translate text to Hindi and Telugu
router.post('/', translateController.translate);

// GET /api/v1/translate/stats - Get cache statistics
router.get('/stats', translateController.getStats);

// DELETE /api/v1/translate/cache - Clear translation cache
router.delete('/cache', translateController.clearTranslationCache);

export default router;
