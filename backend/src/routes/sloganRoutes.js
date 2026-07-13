/**
 * Slogan Routes
 * All multi-language slogan management endpoints
 */

import express from 'express';
import * as sloganController from '../controllers/sloganController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/authMiddleware.js';
import { validate } from '../validators/sloganValidator.js';
import { createSloganSchema, updateSloganSchema, bulkCreateSchema } from '../validators/sloganValidator.js';

const router = express.Router();

// GET routes (read operations) - NO authentication required
router.get('/', sloganController.getSlogans);
router.get('/:id', sloganController.getSlogan);
router.get('/group/:groupId', sloganController.getSlogansByGroup);

// POST routes (create - admin/operator only)
router.post('/', authenticate, authorize('admin', 'operator'), validate(createSloganSchema), sloganController.createSlogan);
router.post('/bulk', authenticate, authorize('admin', 'operator'), validate(bulkCreateSchema), sloganController.bulkCreate);

// PUT routes (update - admin/operator only)
router.put('/:id', authenticate, authorize('admin', 'operator'), validate(updateSloganSchema), sloganController.updateSlogan);

// DELETE routes (delete - admin only)
router.delete('/:id', authenticate, authorize('admin'), sloganController.deleteSlogan);

export default router;