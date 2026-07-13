/**
 * Authentication Service
 * Handles user authentication and authorization
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import userRepository from '../repositories/userRepository.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';
import config from '../config/app.js';

// Extract config values
const JWT_SECRET = config.jwt.secret;
const JWT_EXPIRES_IN = config.jwt.expiresIn;
const JWT_REFRESH_EXPIRES_IN = config.jwt.refreshExpiresIn;
const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS) || 10;

/**
 * Register new user
 */
export const register = async (username, email, password, role = 'user') => {
  // Check if user already exists
  const existingUser = await userRepository.findByEmail(email);
  if (existingUser) {
    throw new ApiError(409, 'Email already registered');
  }

  const existingUsername = await userRepository.findByUsername(username);
  if (existingUsername) {
    throw new ApiError(409, 'Username already taken');
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, parseInt(BCRYPT_ROUNDS) || 10);

  // Create user
  const user = await userRepository.create({
    username,
    email,
    password: hashedPassword,
    role: role || 'user',
    isActive: true
  });

  // Generate tokens
  const token = generateToken(user);
  const refreshToken = generateRefreshToken(user);

  logger.info('User registered successfully', { userId: user.id, username });

  return {
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    },
    token,
    refreshToken
  };
};

/**
 * Login user with email or username
 * @param {string} login - Email or username
 * @param {string} password - User password
 * @returns {Promise<Object>} User data and tokens
 */
export const login = async (login, password) => {
  // Find user by email or username
  console.log("🔐 AUTH SERVICE LOGIN START");
  console.log("LOGIN INPUT:", login);
  console.log("PASSWORD RECEIVED:", password);

  const user = await userRepository.findByLogin(login);
  if (!user) {
    throw new ApiError(401, 'Invalid email/username or password');
  }
  console.log("👤 USER FOUND:", user);

  // Check if user is active
  if (!user.isActive) {
    throw new ApiError(401, 'Account is deactivated. Please contact support.');
  }

  // Verify password

  console.log("🔐 PASSWORD CHECK START");
  console.log("RAW PASSWORD:", password);
  console.log("HASH FROM DB:", user.password);
  const isPasswordValid = await bcrypt.compare(password, user.password);
  console.log("BCRYPT RESULT:", isPasswordValid);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email/username or password');
  }
  console.log("🔑 PASSWORD MATCH:", isPasswordValid);

  // Generate tokens
  const token = generateToken(user);
  const refreshToken = generateRefreshToken(user);

  logger.info('User logged in successfully', { userId: user.id, username: user.username });

  return {
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    },
    token,
    refreshToken
  };
};

/**
 * Change user password
 */
export const changePassword = async (userId, currentPassword, newPassword) => {
  // Find user
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Verify current password
  const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  // Hash new password
  const hashedPassword = await bcrypt.hash(newPassword, parseInt(BCRYPT_ROUNDS) || 10);

  // Update password
  await userRepository.update(userId, { password: hashedPassword });

  logger.info('Password changed successfully', { userId });

  return { message: 'Password changed successfully' };
};

/**
 * Generate JWT access token
 */
export const generateToken = (user) => {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * Generate JWT refresh token
 */
export const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email
    },
    JWT_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN || '30d' }
  );
};

/**
 * Validate JWT token
 */
export const validateToken = (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Token expired');
    }
    throw new ApiError(401, 'Invalid token');
  }
};

/**
 * Refresh access token using refresh token
 */
export const refreshToken = async (refreshToken) => {
  try {
    const decoded = jwt.verify(refreshToken, JWT_SECRET);
    
    // Find user
    const user = await userRepository.findById(decoded.userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    if (!user.isActive) {
      throw new ApiError(401, 'Account is deactivated');
    }

    // Generate new tokens
    const newToken = generateToken(user);
    const newRefreshToken = generateRefreshToken(user);

    return {
      token: newToken,
      refreshToken: newRefreshToken
    };
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Refresh token expired');
    }
    throw new ApiError(401, 'Invalid refresh token');
  }
};

export default {
  register,
  login,
  changePassword,
  generateToken,
  validateToken,
  refreshToken
};