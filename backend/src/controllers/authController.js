/**
 * Authentication Controller
 * Handles user authentication requests
 */

import authService from '../services/authService.js';
import userRepository from '../repositories/userRepository.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Register new user
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
export const register = asyncHandler(async (req, res) => {
  const { username, email, password, role } = req.body;
  
  logger.info('Registration attempt', { username, email, role });
  
  const result = await authService.register(username, email, password, role);
  
  logger.info('User registered successfully', { userId: result.id, username });
  
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: result
  });
});

/**
 * @desc    Login user
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
export const login = asyncHandler(async (req, res) => {
  console.log("🔥 LOGIN CONTROLLER HIT");
  console.log("Body:, req.body");

  const { login, password } = req.body;
  
  logger.info('Login attempt', { login });
  
  const result = await authService.login(login, password);
  
  logger.info('User logged in successfully', { userId: result.user.id, username: result.user.username });
  
  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: result
  });
});

/**
 * @desc    Logout user
 * @route   POST /api/v1/auth/logout
 * @access  Private
 */
export const logout = asyncHandler(async (req, res) => {
  logger.info('Logout request', { userId: req.user.userId, username: req.user.username });
  
  // In a stateless JWT system, logout is handled client-side by removing the token
  // For more advanced scenarios, you could implement token blacklisting
  
  res.status(200).json({
    success: true,
    message: 'Logout successful'
  });
});

/**
 * @desc    Get current user profile
 * @route   GET /api/v1/auth/profile
 * @access  Private
 */
export const getProfile = asyncHandler(async (req, res) => {
  const user = await userRepository.findById(req.user.userId);
  
  if (!user) {
    return res.status(404).json({
      success: false,
      error: { message: 'User not found' }
    });
  }
  
  res.status(200).json({
    success: true,
    data: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt
    }
  });
});

/**
 * @desc    Update user profile
 * @route   PUT /api/v1/auth/profile
 * @access  Private
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const { username, email } = req.body;
  
  const updateData = {};
  if (username) updateData.username = username;
  if (email) updateData.email = email;
  
  const user = await userRepository.update(req.user.userId, updateData);
  
  logger.info('Profile updated', { userId: user.id, username: user.username });
  
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    }
  });
});

/**
 * @desc    Change user password
 * @route   PUT /api/v1/auth/change-password
 * @access  Private
 */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  
  await authService.changePassword(req.user.userId, currentPassword, newPassword);
  
  logger.info('Password changed', { userId: req.user.userId, username: req.user.username });
  
  res.status(200).json({
    success: true,
    message: 'Password changed successfully'
  });
});

/**
 * @desc    Refresh JWT token
 * @route   POST /api/v1/auth/refresh
 * @access  Private
 */
export const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  
  if (!refreshToken) {
    return res.status(400).json({
      success: false,
      error: { message: 'Refresh token required' }
    });
  }
  
  const result = await authService.refreshToken(refreshToken);
  
  res.status(200).json({
    success: true,
    data: result
  });
});

/**
 * @desc    Get all users (Admin only)
 * @route   GET /api/v1/auth/users
 * @access  Private/Admin
 */
export const getAllUsers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;
  
  const result = await userRepository.findAll(skip, limit);
  
  res.status(200).json({
    success: true,
    data: {
      users: result.users,
      pagination: {
        page,
        limit,
        total: result.total,
        pages: Math.ceil(result.total / limit)
      }
    }
  });
});

/**
 * @desc    Delete user (Admin only)
 * @route   DELETE /api/v1/auth/users/:id
 * @access  Private/Admin
 */
export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  await userRepository.deleteUser(id);
  
  logger.info('User deleted', { userId: id, deletedBy: req.user.userId });
  
  res.status(200).json({
    success: true,
    message: 'User deleted successfully'
  });
});

export default {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  changePassword,
  refreshToken,
  getAllUsers,
  deleteUser
};