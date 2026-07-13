/**
 * Route Service
 * Business logic for route management
 */

import routeRepository from '../repositories/routeRepository.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';
import { setSrcDesViaType } from '../utils/srcDesVia.js';

/**
 * Get all routes with pagination and filtering
 */
export const getAllRoutes = async (filters = {}, pagination = {}) => {
  const { page = 1, limit = 10, sortBy, sortOrder } = pagination;
  const skip = (page - 1) * limit;

  logger.debug('Fetching routes', { filters, pagination });

  const result = await routeRepository.findAll(skip, parseInt(limit), filters);

  logger.info('Routes fetched successfully', {
    total: result.total,
    page,
    limit
  });

  return {
    routes: result.routes,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: result.total,
      pages: Math.ceil(result.total / limit)
    }
  };
};

/**
 * Get route by RouteName
 */
export const getRouteByRouteName = async (routeName) => {
  const route = await routeRepository.findByRouteName(routeName);

  if (!route) {
    throw new ApiError(404, 'Route not found');
  }

  logger.info('Route fetched by RouteName', { routeName });

  return route;
};

/**
 * Get route by ID (RouteName)
 */
export const getRouteById = async (id) => {
  const route = await routeRepository.findById(id);

  if (!route) {
    throw new ApiError(404, 'Route not found');
  }

  logger.info('Route fetched by ID', { routeId: id });

  return route;
};

/**
 * Create new route
 */
export const createRoute = async (routeData) => {
  const { RouteName, SrcDesViaType } = routeData;

  // Check if route already exists
  const existingRoute = await routeRepository.findByRouteName(RouteName);
  if (existingRoute) {
    throw new ApiError(409, `Route '${RouteName}' already exists`);
  }

  // Validate required fields
  if (!RouteName || RouteName.trim() === '') {
    throw new ApiError(400, 'Route name is required');
  }

  // Store SrcDesViaType in Extra field
  if (SrcDesViaType) {
    routeData.Extra = setSrcDesViaType({ Extra: routeData.Extra || null }, SrcDesViaType);
  }
  // Remove SrcDesViaType from data since it's stored in Extra
  delete routeData.SrcDesViaType;

  const route = await routeRepository.create(routeData);

  logger.info('Route created successfully', {
    routeName: route.RouteName,
    SrcName: route.SrcName,
    DesName: route.DesName
  });

  return route;
};

/**
 * Update route
 */
export const updateRoute = async (routeName, routeData) => {
  // Check if route exists
  const existingRoute = await routeRepository.findByRouteName(routeName);
  if (!existingRoute) {
    throw new ApiError(404, 'Route not found');
  }

  // If changing RouteName, check if new name is available
  if (routeData.RouteName && routeData.RouteName !== routeName) {
    const duplicateRoute = await routeRepository.findByRouteName(routeData.RouteName);
    if (duplicateRoute) {
      throw new ApiError(409, `Route '${routeData.RouteName}' already exists`);
    }
  }

  // Store SrcDesViaType in Extra field
  if (routeData.SrcDesViaType) {
    routeData.Extra = setSrcDesViaType({ Extra: existingRoute.Extra || null }, routeData.SrcDesViaType);
  }
  // Remove SrcDesViaType from data since it's stored in Extra
  delete routeData.SrcDesViaType;

  const route = await routeRepository.update(routeName, routeData);

  logger.info('Route updated successfully', {
    routeName: route.RouteName,
    changes: Object.keys(routeData)
  });

  return route;
};

/**
 * Delete route
 */
export const deleteRoute = async (routeName) => {
  // Check if route exists
  const existingRoute = await routeRepository.findByRouteName(routeName);
  if (!existingRoute) {
    throw new ApiError(404, 'Route not found');
  }

  await routeRepository.remove(routeName);

  logger.info('Route deleted successfully', {
    routeName
  });

  return { message: 'Route deleted successfully' };
};

/**
 * Bulk create routes
 */
export const bulkCreateRoutes = async (routesData) => {
  if (!Array.isArray(routesData) || routesData.length === 0) {
    throw new ApiError(400, 'Invalid data. Must be a non-empty array of routes.');
  }

  const createdRoutes = [];
  const errors = [];

  for (const routeData of routesData) {
    try {
      const route = await createRoute(routeData);
      createdRoutes.push(route);
    } catch (error) {
      errors.push({
        RouteName: routeData.RouteName,
        error: error.message
      });
    }
  }

  logger.info('Bulk route creation completed', {
    total: routesData.length,
    success: createdRoutes.length,
    failed: errors.length
  });

  return {
    created: createdRoutes,
    errors: errors.length > 0 ? errors : undefined
  };
};

export default {
  getAllRoutes,
  getRouteByRouteName,
  getRouteById,
  createRoute,
  updateRoute,
  deleteRoute,
  bulkCreateRoutes
};