/**
 * Hardware Routes
 * LED display board communication endpoints
 */

import express from 'express';
import * as hardwareController from '../controllers/hardwareController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET /api/v1/hardware/status
router.get('/status', hardwareController.getStatus);

// POST /api/v1/hardware/connect
router.post('/connect', authorize('admin', 'operator'), hardwareController.connect);

// POST /api/v1/hardware/disconnect
router.post('/disconnect', authorize('admin', 'operator'), hardwareController.disconnect);

// POST /api/v1/hardware/send-route-file
router.post('/send-route-file', authorize('admin', 'operator'), hardwareController.sendRouteFile);

// POST /api/v1/hardware/sync-data
router.post('/sync-data', authorize('admin', 'operator'), hardwareController.syncData);

// POST /api/v1/hardware/test
router.post('/test', authorize('admin', 'operator'), hardwareController.testConnection);

// POST /api/v1/hardware/send-data
router.post('/send-data', authorize('admin', 'operator'), hardwareController.sendData);

// POST /api/v1/hardware/send-route-packet
router.post('/send-route-packet', authorize('admin', 'operator'), hardwareController.sendRoutePacket);

// POST /api/v1/hardware/send-slogan-packet
router.post('/send-slogan-packet', authorize('admin', 'operator'), hardwareController.sendSloganPacket);

// POST /api/v1/hardware/send-current-packet
router.post('/send-current-packet', authorize('admin', 'operator'), hardwareController.sendCurrentPacket);

// POST /api/v1/hardware/read-packets
router.post('/read-packets', authorize('admin', 'operator'), hardwareController.readPackets);

// POST /api/v1/hardware/send-with-ack
router.post('/send-with-ack', authorize('admin', 'operator'), hardwareController.sendWithAck);

// POST /api/v1/hardware/send-group-to-display
router.post('/send-group-to-display', authorize('admin', 'operator'), hardwareController.sendGroupToDisplay);

export default router;