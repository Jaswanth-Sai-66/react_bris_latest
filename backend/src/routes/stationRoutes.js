/**
 * Station Routes
 * All station management endpoints
 */

import express from 'express';
import * as stationController from '../controllers/stationController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/authMiddleware.js';
import { validate } from '../validators/stationValidator.js';
import { createStationSchema, updateStationSchema, reorderStationsSchema } from '../validators/stationValidator.js';

const router = express.Router();

// GET routes (read operations) - NO authentication required
router.get('/', stationController.getStations);
router.get('/:id', stationController.getStation);
router.get('/station-id/:stationId', stationController.getStationByStationId);
router.get('/route/:routeName', stationController.getStationsByRoute);
router.get('/bus-stop-lat-long/:stationName', stationController.getBusStopLatLong);

// POST routes (create - admin/operator only)
router.post('/', authenticate, authorize('admin', 'operator'), validate(createStationSchema), stationController.createStation);

// PUT routes (update - admin/operator only)
router.put('/:id', authenticate, authorize('admin', 'operator'), validate(updateStationSchema), stationController.updateStation);
router.put('/reorder', authenticate, authorize('admin', 'operator'), validate(reorderStationsSchema), stationController.reorderStations);

// DELETE routes (delete - admin only)
router.delete('/:id', authenticate, authorize('admin'), stationController.deleteStation);

export default router;