/**
 * Route Controller
 * Handles route management requests
 */

import routeService from '../services/routeService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get all routes with pagination and filtering
 * @route   GET /api/v1/routes
 * @access  Private
 */
export const getRoutes = asyncHandler(async (req, res) => {
  const { page, limit, search } = req.query;

  logger.debug('Fetching routes list', { page, limit, search });

  const filters = {};
  if (search) filters.search = search;

  const pagination = {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 10
  };

  const result = await routeService.getAllRoutes(filters, pagination);

  res.status(200).json({
    success: true,
    message: 'Routes fetched successfully',
    data: result
  });
});

/**
 * @desc    Get route by RouteName
 * @route   GET /api/v1/routes/route-name/:routeName
 * @access  Private
 */
export const getRouteByRouteName = asyncHandler(async (req, res) => {
  const { routeName } = req.params;

  logger.debug('Fetching route by RouteName', { routeName });

  const route = await routeService.getRouteByRouteName(routeName);

  res.status(200).json({
    success: true,
    message: 'Route fetched successfully',
    data: route
  });
});

/**
 * @desc    Get route by ID
 * @route   GET /api/v1/routes/:id
 * @access  Private
 */
export const getRoute = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.debug('Fetching route by ID', { routeId: id });

  const route = await routeService.getRouteById(id);

  res.status(200).json({
    success: true,
    message: 'Route fetched successfully',
    data: route
  });
});

/**
 * @desc    Create new route
 * @route   POST /api/v1/routes
 * @access  Private/Admin or Operator
 */
export const createRoute = asyncHandler(async (req, res) => {
  const routeData = req.body;

  logger.info('Creating new route', {
    RouteName: routeData.RouteName,
    SrcName: routeData.SrcName,
    DesName: routeData.DesName
  });

  const route = await routeService.createRoute(routeData);
  
  // Log the insert result for debugging
  console.log("INSERT RESULT:", route);

  logger.info('Route created successfully', { routeName: route.RouteName });

  res.status(201).json({
    success: true,
    message: 'Route created successfully',
    data: route
  });
});

/**
 * @desc    Update route
 * @route   PUT /api/v1/routes/:id
 * @access  Private/Admin or Operator
 */
export const updateRoute = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const routeData = req.body;

  logger.info('Updating route', { routeId: id });

  const route = await routeService.updateRoute(id, routeData);

  logger.info('Route updated successfully', { routeName: route.RouteName });

  res.status(200).json({
    success: true,
    message: 'Route updated successfully',
    data: route
  });
});

/**
 * @desc    Delete route
 * @route   DELETE /api/v1/routes/:id
 * @access  Private/Admin
 */
export const deleteRoute = asyncHandler(async (req, res) => {
  const { id } = req.params;

  logger.info('Deleting route', { routeId: id });

  await routeService.deleteRoute(id);

  res.status(200).json({
    success: true,
    message: 'Route deleted successfully'
  });
});

/**
 * @desc    Bulk create routes
 * @route   POST /api/v1/routes/bulk
 * @access  Private/Admin or Operator
 */
export const bulkCreateRoutes = asyncHandler(async (req, res) => {
  const routesData = req.body;

  logger.info('Bulk creating routes', { routeCount: routesData?.length });

  const result = await routeService.bulkCreateRoutes(routesData);

  res.status(201).json({
    success: true,
    message: `Created ${result.created.length} routes successfully`,
    data: result
  });
});

export default {
  getRoutes,
  getRoute,
  getRouteByRouteName,
  createRoute,
  updateRoute,
  deleteRoute,
  bulkCreateRoutes
};