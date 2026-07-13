/**
 * 404 Not Found Handler
 * Handles requests to non-existent routes
 */

import { logger } from '../utils/logger.js';

/**
 * 404 Not Found Handler Middleware
 */
export const notFoundHandler = (req, res, next) => {
  const message = `Route ${req.originalUrl} not found`;
  
  logger.warn('Route not found:', {
    method: req.method,
    path: req.originalUrl,
    ip: req.ip
  });

  res.status(404).json({
    success: false,
    error: {
      message: 'Route not found',
      statusCode: 404,
      path: req.originalUrl,
      method: req.method
    }
  });
};

export default notFoundHandler;