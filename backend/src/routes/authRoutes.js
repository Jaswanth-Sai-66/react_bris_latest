/**
 * Authentication Routes
 * All authentication-related endpoints
 */

import express from 'express';
import rateLimit from 'express-rate-limit';
import * as authController from '../controllers/authController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../validators/authValidator.js';
import { registerSchema, loginSchema, passwordChangeSchema, updateProfileSchema } from '../validators/authValidator.js';

const router = express.Router();

// Rate limiter for login endpoint (prevent brute force)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: {
    success: false,
    error: {
      message: 'Too many login attempts, please try again after 15 minutes'
    }
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Public routes
router.post('/register', validate(registerSchema), authController.register);
router.post('/login', loginLimiter, validate(loginSchema), authController.login);
router.post('/refresh', authController.refreshToken);

// Protected routes (require authentication)
router.post('/logout', authenticate, authController.logout);
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, validate(updateProfileSchema), authController.updateProfile);
router.put('/change-password', authenticate, validate(passwordChangeSchema), authController.changePassword);

// Admin-only routes
router.get('/users', authenticate, authorize('admin'), authController.getAllUsers);
router.delete('/users/:id', authenticate, authorize('admin'), authController.deleteUser);

export default router;