/**
 * Route Management Routes
 * CRUD operations for bus routes
 */

import express from 'express';
import * as routeController from '../controllers/routeController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

console.log("routeRoutes loaded");

// Public routes (read-only) - NO authentication required
router.get('/', routeController.getRoutes);
router.get('/route-name/:routeName', routeController.getRouteByRouteName);
router.get('/:id', routeController.getRoute);

// Protected routes (require authentication)
router.post('/', authenticate, authorize('admin', 'operator'), async (req, res, next) => {
  try {
    console.log("POST /routes HIT", req.body);
    
    const { RouteName, SrcName, DesName, ViaName, SrcDesViaType } = req.body;
    const displayMode = SrcDesViaType || 'src';
    
    // RouteName is always required
    if (!RouteName || !RouteName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'RouteName is required'
      });
    }
    
    // Validate based on display mode
    if (displayMode === 'src') {
      // Src mode: separate Source and Destination
      if (!SrcName || !SrcName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'SrcName is required for Src display mode'
        });
      }
      if (!DesName || !DesName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'DesName is required for Src display mode'
        });
      }
    } else if (displayMode === 'src-dest') {
      // Src-Dest mode: combined Source-Destination
      if (!SrcName || !SrcName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'SrcName (Source-Destination) is required'
        });
      }
    } else if (displayMode === 'src-dest-via') {
      // Src-Dest-Via mode: everything in Via
      if (!ViaName || !ViaName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'ViaName is required for Src-Dest-Via display mode'
        });
      }
    }
    
    // Call the controller and await the result
    await routeController.createRoute(req, res, next);
  } catch (error) {
    console.error("ROUTE CREATION ERROR:", error);
    next(error);
  }
});
router.put('/:id', authenticate, authorize('admin', 'operator'), routeController.updateRoute);
router.delete('/:id', authenticate, authorize('admin'), routeController.deleteRoute);

// Bulk operations
// router.post('/bulk', authenticate, authorize('admin', 'operator'), routeController.bulkCreateRoutes);
router.post('/bulk', routeController.bulkCreateRoutes);

export default router;