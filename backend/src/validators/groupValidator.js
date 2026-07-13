/**
 * Group Validation Schemas
 * Joi validation for group endpoints
 */

import Joi from 'joi';

/**
 * Create group validation schema
 */
export const createGroupSchema = Joi.object({
  GroupName: Joi.string()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.empty': 'Group name is required',
      'string.min': 'Group name must be at least 1 character',
      'string.max': 'Group name must not exceed 100 characters'
    }),

  RouteNames: Joi.alternatives().try(
    Joi.string().max(600),
    Joi.array().items(Joi.string().max(100))
  ).optional().messages({
    'string.max': 'Route names must not exceed 600 characters',
    'array.max': 'Too many routes'
  }),

  VersionNo: Joi.string()
    .max(50)
    .optional()
    .messages({
      'string.max': 'Version number must not exceed 50 characters'
    }),

  SideSloganIds: Joi.alternatives().try(
    Joi.string().max(500),
    Joi.array().items(Joi.number().integer())
  ).optional().messages({
    'string.max': 'Side slogan IDs must not exceed 500 characters'
  }),

  RearSloganIds: Joi.alternatives().try(
    Joi.string().max(500),
    Joi.array().items(Joi.number().integer())
  ).optional().messages({
    'string.max': 'Rear slogan IDs must not exceed 500 characters'
  }),

  FrontSloganIds: Joi.alternatives().try(
    Joi.string().max(500),
    Joi.array().items(Joi.number().integer())
  ).optional().messages({
    'string.max': 'Front slogan IDs must not exceed 500 characters'
  }),

  InternalSloganIds: Joi.alternatives().try(
    Joi.string().max(500),
    Joi.array().items(Joi.number().integer())
  ).optional().messages({
    'string.max': 'Internal slogan IDs must not exceed 500 characters'
  })
});

/**
 * Update group validation schema
 */
export const updateGroupSchema = Joi.object({
  GroupName: Joi.string()
    .min(1)
    .max(100)
    .optional()
    .messages({
      'string.min': 'Group name must be at least 1 character',
      'string.max': 'Group name must not exceed 100 characters'
    }),

  RouteNames: Joi.alternatives().try(
    Joi.string().max(600),
    Joi.array().items(Joi.string().max(100))
  ).optional(),

  VersionNo: Joi.string()
    .max(50)
    .optional(),

  SideSloganIds: Joi.alternatives().try(
    Joi.string().max(500),
    Joi.array().items(Joi.number().integer())
  ).optional(),

  RearSloganIds: Joi.alternatives().try(
    Joi.string().max(500),
    Joi.array().items(Joi.number().integer())
  ).optional(),

  FrontSloganIds: Joi.alternatives().try(
    Joi.string().max(500),
    Joi.array().items(Joi.number().integer())
  ).optional(),

  InternalSloganIds: Joi.alternatives().try(
    Joi.string().max(500),
    Joi.array().items(Joi.number().integer())
  ).optional()
});

/**
 * Add route to group schema
 */
export const addRouteSchema = Joi.object({
  routeName: Joi.string()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.empty': 'Route name is required',
      'string.max': 'Route name must not exceed 100 characters'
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
  createGroupSchema,
  updateGroupSchema,
  addRouteSchema,
  validate
};