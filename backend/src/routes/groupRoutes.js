/**
 * Group Routes
 * All route group management endpoints
 */

import express from 'express';
import * as groupController from '../controllers/groupController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../validators/groupValidator.js';
import { createGroupSchema, updateGroupSchema, addRouteSchema } from '../validators/groupValidator.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET routes (read operations - accessible by all authenticated users)
router.get('/', groupController.getGroups);
router.get('/:id', groupController.getGroup);

// POST routes (create - admin/operator only)
router.post('/', authorize('admin', 'operator'), validate(createGroupSchema), groupController.createGroup);
router.post('/:id/routes', authorize('admin', 'operator'), validate(addRouteSchema), groupController.addRoute);

// PUT routes (update - admin/operator only)
router.put('/:id', authorize('admin', 'operator'), validate(updateGroupSchema), groupController.updateGroup);

// DELETE routes (delete - admin only)
router.delete('/:id', authorize('admin'), groupController.deleteGroup);
router.delete('/:id/routes/:routeName', authorize('admin', 'operator'), groupController.removeRoute);

export default router;