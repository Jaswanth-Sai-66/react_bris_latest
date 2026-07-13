/**
 * Display Validation Schemas
 * Joi validation for display configuration endpoints
 */

import Joi from 'joi';

// Common display field validators
const positionValidator = Joi.number().min(0).max(10).optional();
const fontValidator = Joi.number().min(0).max(17).optional();
const speedValidator = Joi.number().min(1).max(10).optional();
const booleanValidator = Joi.boolean().optional();

/**
 * Create/Update display configuration schema
 */
export const displayConfigSchema = Joi.object({
  // Common fields
  RouteNo: Joi.string().max(100).optional(),
  GroupId: Joi.alternatives().try(Joi.string().max(100), Joi.number().integer()).required(),
  boardType: Joi.alternatives().try(
    Joi.string().valid('front', 'rear', 'side', 'internal', 'FRONT', 'REAR', 'SIDE', 'INTERNAL'),
    Joi.number().valid(0, 1, 2, 3)
  ).optional(),
  BoardType: Joi.alternatives().try(
    Joi.string(),
    Joi.number()
  ).optional(),
  Language: Joi.string().optional(),
}).unknown(true);

/**
 * Board type parameter schema
 */
export const boardTypeParamSchema = Joi.object({
  boardType: Joi.number().valid(0, 1, 2, 3).required().messages({
    'any.only': 'BoardType must be 0 (Front), 1 (Rear), 2 (Side), or 3 (Internal)'
  })
});

/**
 * Route name parameter schema
 */
export const routeNameParamSchema = Joi.object({
  routeName: Joi.string().min(1).max(100).required().messages({
    'string.empty': 'Route name is required',
    'string.max': 'Route name must not exceed 100 characters'
  })
});

/**
 * Validate middleware factory
 */
export const validate = (schema) => {
  return (req, res, next) => {
    console.log('=== VALIDATOR DEBUG ===');
    console.log('Validating body:', JSON.stringify(req.body, null, 2));
    
    const { error, value } = schema.validate(req.body, { abortEarly: false, convert: true, stripUnknown: true });
    
    if (error) {
      console.log('VALIDATION FAILED:', error.details.map(d => d.message));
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
    
    console.log('Validation passed');
    next();
  };
};

export default {
  displayConfigSchema,
  boardTypeParamSchema,
  routeNameParamSchema,
  validate
};