import express from 'express';
import * as displayController from '../controllers/displayController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../validators/displayValidator.js';
import { displayConfigSchema } from '../validators/displayValidator.js';

const router = express.Router();

/**
 * =========================
 * READ ROUTES
 * =========================
 */
router.get('/', displayController.getAllDisplays);

// Board address presets (before parameterized routes)
router.get('/board-address-presets', displayController.getBoardAddressPresets);
router.get('/board-addresses', displayController.getAllBoardAddresses);
router.get('/board-address/:groupId', displayController.getBoardAddress);

// Get displays by groupId
router.get('/group/:groupId', displayController.getDisplaysByGroup);
router.get('/:routeName', displayController.getDisplays);
router.get('/:routeName/:boardType', displayController.getDisplay);

/**
 * =========================
 * WRITE ROUTES
 * =========================
 */

// CREATE or UPDATE (upsert) by boardType in body
router.post(
  '/',
  authenticate,
  authorize('admin', 'operator'),
  displayController.saveDisplay
);

// GET by groupId and boardType
router.get('/:groupId/:boardType', displayController.getDisplay);

// ✅ UPDATE by routeName and boardType
router.put(
  '/:routeName/:boardType',
  authenticate,
  authorize('admin', 'operator'),
  displayController.updateDisplay
);

// ✅ DELETE
router.delete(
  '/:routeName/:boardType',
  authenticate,
  authorize('admin'),
  displayController.deleteDisplay
);

/**
 * =========================
 * SPECIAL ROUTES
 * =========================
 */

// Board address CRUD
router.post(
  '/board-address',
  authenticate,
  authorize('admin', 'operator'),
  displayController.saveBoardAddress
);

router.delete(
  '/board-address/:groupId',
  authenticate,
  authorize('admin'),
  displayController.deleteBoardAddress
);

router.post(
  '/:type/preview',
  authenticate,
  authorize('admin', 'operator'),
  displayController.previewDisplay
);

router.post(
  '/sync/:groupId',
  authenticate,
  authorize('admin', 'operator'),
  displayController.syncDisplays
);

export default router;