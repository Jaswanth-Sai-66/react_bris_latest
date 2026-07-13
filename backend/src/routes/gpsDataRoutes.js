/**
 * GPS Data Routes
 * GPS data management endpoints
 */

import express from 'express';
import * as gpsDataController from '../controllers/gpsDataController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Public routes (read-only)
router.get('/', authorize('admin', 'operator'), gpsDataController.getGPSData);
router.get('/route/:routeName', authorize('admin', 'operator'), gpsDataController.getGPSDataByRoute);

// Protected routes (require authentication)
router.post('/', authorize('admin', 'operator'), gpsDataController.createGPSData);
router.put('/:id', authorize('admin', 'operator'), gpsDataController.updateGPSData);
router.delete('/:id', authorize('admin'), gpsDataController.deleteGPSData);

// Bulk operations
router.post('/bulk', authorize('admin', 'operator'), gpsDataController.bulkCreateGPSData);

export default router;