/**
 * Authentication Validation Schemas
 * Joi validation for authentication endpoints
 */

import Joi from 'joi';

/**
 * Registration validation schema
 */
export const registerSchema = Joi.object({
  username: Joi.string()
    .min(3)
    .max(50)
    .alphanum()
    .required()
    .messages({
      'string.empty': 'Username is required',
      'string.min': 'Username must be at least 3 characters',
      'string.max': 'Username must not exceed 50 characters',
      'string.alphanum': 'Username must contain only letters and numbers'
    }),
  
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.empty': 'Email is required',
      'string.email': 'Invalid email format'
    }),
  
  password: Joi.string()
    .min(6)
    .max(100)
    .required()
    .messages({
      'string.empty': 'Password is required',
      'string.min': 'Password must be at least 6 characters',
      'string.max': 'Password must not exceed 100 characters'
    }),
  
  role: Joi.string()
    .valid('user', 'admin', 'operator')
    .default('user')
    .messages({
      'any.only': 'Role must be one of: user, admin, operator'
    })
});

/**
 * Login validation schema
 * Supports both email and username login
 */
export const loginSchema = Joi.object({
  login: Joi.string()
    .required()
    .messages({
      'string.empty': 'Email or username is required'
    }),
  
  password: Joi.string()
    .required()
    .messages({
      'string.empty': 'Password is required'
    })
});

/**
 * Password change validation schema
 */
export const passwordChangeSchema = Joi.object({
  currentPassword: Joi.string()
    .required()
    .messages({
      'string.empty': 'Current password is required'
    }),
  
  newPassword: Joi.string()
    .min(6)
    .max(100)
    .required()
    .messages({
      'string.empty': 'New password is required',
      'string.min': 'New password must be at least 6 characters',
      'string.max': 'New password must not exceed 100 characters'
    })
});

/**
 * Profile update validation schema
 */
export const updateProfileSchema = Joi.object({
  username: Joi.string()
    .min(3)
    .max(50)
    .alphanum()
    .optional()
    .messages({
      'string.min': 'Username must be at least 3 characters',
      'string.max': 'Username must not exceed 50 characters',
      'string.alphanum': 'Username must contain only letters and numbers'
    }),
  
  email: Joi.string()
    .email()
    .optional()
    .messages({
      'string.email': 'Invalid email format'
    })
});

/**
 * Validate middleware factory
 */
export const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      return res.status(400).json({
        success: false,
        error: {
          message: 'Validation failed',
          details: errors
        }
      });
    }
    
    next();
  };
};

export default {
  registerSchema,
  loginSchema,
  passwordChangeSchema,
  updateProfileSchema,
  validate
};