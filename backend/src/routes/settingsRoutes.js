/**
 * Settings Routes
 * Application settings, bus service types, and language details endpoints
 */

import express from 'express';
import * as settingsController from '../controllers/settingsController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET /api/v1/settings - Get all settings
router.get('/', settingsController.getSettings);

// POST /api/v1/settings - Update settings (admin only)
router.post('/', authorize('admin', 'operator'), settingsController.saveSettings);

// ==================== BUS SERVICE TYPE ROUTES ====================

// GET /api/v1/settings/bus-service-types - List all service types
router.get('/bus-service-types', settingsController.getBusServiceTypes);

// POST /api/v1/settings/bus-service-types - Add service type
router.post('/bus-service-types', authorize('admin', 'operator'), settingsController.createBusServiceType);

// PUT /api/v1/settings/bus-service-types/:id - Update service type
router.put('/bus-service-types/:id', authorize('admin', 'operator'), settingsController.updateBusServiceType);

// DELETE /api/v1/settings/bus-service-types/:id - Delete service type
router.delete('/bus-service-types/:id', authorize('admin'), settingsController.deleteBusServiceType);

// ==================== LANGUAGE DETAIL ROUTES ====================

// GET /api/v1/settings/languages - Get language details
router.get('/languages', settingsController.getLanguageDetails);

// POST /api/v1/settings/languages - Save language details (writeLanguageDetails)
router.post('/languages', authorize('admin', 'operator'), settingsController.saveLanguageDetails);

// POST /api/v1/settings/languages/single - Add single language
router.post('/languages/single', authorize('admin', 'operator'), settingsController.addLanguage);

// PUT /api/v1/settings/languages/:languageName - Update language
router.put('/languages/:languageName', authorize('admin', 'operator'), settingsController.updateLanguage);

// DELETE /api/v1/settings/languages/:languageName - Remove language
router.delete('/languages/:languageName', authorize('admin'), settingsController.removeLanguage);

// ==================== STOP LABELS ROUTES ====================

// GET /api/v1/settings/stop-labels - Get all stop labels
router.get('/stop-labels', settingsController.getStopLabels);

// POST /api/v1/settings/stop-labels - Save stop labels
router.post('/stop-labels', authorize('admin', 'operator'), settingsController.saveStopLabels);

// ==================== FONT CONFIG ROUTES ====================

// GET /api/v1/settings/font-config - Get font configuration
router.get('/font-config', settingsController.getFontConfig);

// POST /api/v1/settings/font-config - Save font configuration
router.post('/font-config', authorize('admin', 'operator'), settingsController.saveFontConfig);

// ==================== MAINTENANCE ROUTES ====================

// POST /api/v1/settings/cleanup-language-records - Clean up duplicate language records
router.post('/cleanup-language-records', authorize('admin'), settingsController.cleanupLanguageRecords);

export default router;