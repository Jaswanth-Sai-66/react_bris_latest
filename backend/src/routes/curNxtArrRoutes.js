/**
 * CurNxtArrStop Routes
 * Current/Next/Arriving stop label configuration endpoints
 */

import express from 'express';
import * as curNxtArrController from '../controllers/curNxtArrController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET - Get stop label data
router.get('/', curNxtArrController.getCurNxtArrData);

// POST - Save stop label data (admin/operator only)
router.post('/', authorize('admin', 'operator'), curNxtArrController.saveCurNxtArrData);

export default router;
