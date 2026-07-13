/**
 * Voice File Routes
 * All voice file management endpoints
 * Port of WriteVoiceFile, ReadVoiceFile, ReadVoiceFileName, FindReadVoiceFileName
 */

import express from 'express';
import * as voiceController from '../controllers/voiceController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET routes (read operations)
router.get('/', voiceController.getVoiceFiles);
router.get('/names', voiceController.getVoiceFileNames);
router.get('/station/:stationName', voiceController.getVoiceFileByStation);
router.get('/:id', voiceController.getVoiceFile);

// POST routes (create - admin/operator only)
router.post('/', authenticate, authorize('admin', 'operator'), voiceController.createOrUpdateVoiceFile);

// PUT routes (update - admin/operator only)
router.put('/:id', authenticate, authorize('admin', 'operator'), voiceController.updateVoiceFile);

// DELETE routes (delete - admin only)
router.delete('/station/:stationName', authenticate, authorize('admin'), voiceController.deleteVoiceFileByStation);
router.delete('/:id', authenticate, authorize('admin'), voiceController.deleteVoiceFile);

export default router;
