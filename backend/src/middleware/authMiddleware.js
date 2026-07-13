/**
 * Authentication Middleware
 * JWT token verification and authorization
 */

import { ApiError } from './errorHandler.js';
import authService from '../services/authService.js';
import { logger } from '../utils/logger.js';

/**
 * Authenticate middleware
 * Verifies JWT token and attaches user to request
 */
export const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new ApiError(401, 'Authorization header missing');
    }

    if (!authHeader.startsWith('Bearer ')) {  
      throw new ApiError(401, 'Invalid auth format. Use Bearer token');
    }

    
    
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    // Verify token
    const decoded = authService.validateToken(token);
    
    // Attach user info to request
    req.user = {
      userId: decoded.userId,
      username: decoded.username,
      email: decoded.email,
      role: decoded.role
    };
    
    next();
  } catch (error) {
    if (error instanceof ApiError) {
      next(error);
    } else {
      logger.error('Authentication error:', { error: error.message });
      next(new ApiError(401, 'Invalid or expired token'));
    }
  }
};

/**
 * Authorize middleware
 * Check if user has required role
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    
    if (!roles.includes(req.user.role)) {
      logger.warn('Unauthorized access attempt', {
        userId: req.user.userId,
        userRole: req.user.role,
        requiredRoles: roles,
        path: req.path
      });
      
      return next(new ApiError(403, 'Insufficient permissions'));
    }
    
    next();
  };
};

/**
 * Optional authentication
 * Attaches user if token is present, but doesn't require it
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = authService.validateToken(token);
      
      req.user = {
        userId: decoded.userId,
        username: decoded.username,
        email: decoded.email,
        role: decoded.role
      };
    }
    
    next();
  } catch (error) {
    // Ignore errors, continue without user
    next();
  }
};

/**
 * Rate limit exceeded handler
 */
export const rateLimitHandler = (req, res, next) => {
  logger.warn('Rate limit exceeded', {
    ip: req.ip,
    path: req.path,
    method: req.method
  });
  
  next(new ApiError(429, 'Too many requests, please try again later'));
};

export default {
  authenticate,
  authorize,
  optionalAuth,
  rateLimitHandler
};