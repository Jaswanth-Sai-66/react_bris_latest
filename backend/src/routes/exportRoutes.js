/**
 * Export Routes
 * All export and display board file generation endpoints
 */

import express from 'express';
import * as exportController from '../controllers/exportController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validateExportGenerate } from '../validators/exportValidator.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET routes (read operations - accessible by all authenticated users)
router.get('/groups', exportController.getExportableGroups);
router.get('/diagnostics/:groupId/:routeName', exportController.getExportDataDiagnostics);

// POST routes (generate export - admin/operator only)
router.post('/generate', authorize('admin', 'operator'), validateExportGenerate, exportController.generateExport);
router.post('/files', authorize('admin', 'operator'), validateExportGenerate, exportController.generateExportFiles);

export default router;