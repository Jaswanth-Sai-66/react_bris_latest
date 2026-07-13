/**
 * User Repository
 * Database operations for users
 */

import prisma from '../config/database.js';

/**
 * Find user by email
 */
export const findByEmail = async (email) => {
  return await prisma.user.findUnique({
    where: { email }
  });
};

/**
 * Find user by username
 */
export const findByUsername = async (username) => {
  return await prisma.user.findUnique({
    where: { username }
  });
};

/**
 * Find user by login identifier (email or username)
 * Automatically detects if the input is an email or username
 * @param {string} login - Email or username
 * @returns {Promise<Object|null>} User object or null
 */
export const findByLogin = async (login) => {
  if (!login) {
    return null;
  }

  // Check if login is an email (simple validation)
  const isEmail = login.includes('@');
  
  if (isEmail) {
    return await prisma.user.findUnique({
      where: { email: login.toLowerCase() }
    });
  } else {
    return await prisma.user.findUnique({
      where: { username: login }
    });
  }
};

/**
 * Find user by ID
 */
export const findById = async (id) => {
  return await prisma.user.findUnique({
    where: { id }
  });
};

/**
 * Create new user
 */
export const create = async (userData) => {
  return await prisma.user.create({
    data: userData
  });
};

/**
 * Update user
 */
export const update = async (id, userData) => {
  return await prisma.user.update({
    where: { id },
    data: userData
  });
};

/**
 * Delete user
 */
export const remove = async (id) => {
  return await prisma.user.delete({
    where: { id }
  });
};

/**
 * Get all users with pagination
 */
export const findAll = async (skip = 0, take = 10) => {
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      skip,
      take,
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true
      }
    }),
    prisma.user.count()
  ]);

  return { users, total };
};

export default {
  findByEmail,
  findByUsername,
  findByLogin,
  findById,
  create,
  update,
  remove,
  findAll
};