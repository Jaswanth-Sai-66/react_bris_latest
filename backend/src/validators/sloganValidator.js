/**
 * Slogan Validation Schemas
 * Joi validation for slogan endpoints
 */

import Joi from 'joi';

/**
 * Create slogan validation schema
 */
export const createSloganSchema = Joi.object({
  EnglishSlogan: Joi.string()
    .max(500)
    .allow('')
    .optional()
    .messages({
      'string.max': 'EnglishSlogan must not exceed 500 characters'
    }),

  Reg1Slogan: Joi.string()
    .max(500)
    .allow('')
    .optional()
    .messages({
      'string.max': 'Reg1Slogan must not exceed 500 characters'
    }),

  Reg2Slogan: Joi.string()
    .max(500)
    .allow('')
    .optional()
    .messages({
      'string.max': 'Reg2Slogan must not exceed 500 characters'
    }),

  Reg1Language: Joi.string()
    .max(50)
    .optional()
    .messages({
      'string.max': 'Reg1Language must not exceed 50 characters'
    }),

  Reg2Language: Joi.string()
    .max(50)
    .optional()
    .messages({
      'string.max': 'Reg2Language must not exceed 50 characters'
    }),

  IsActive: Joi.boolean()
    .default(true)
    .optional(),

  GroupId: Joi.string()
    .max(100)
    .optional()
    .messages({
      'string.max': 'GroupId must not exceed 100 characters'
    })
}).custom((value, helpers) => {
  const { EnglishSlogan, Reg1Slogan, Reg2Slogan } = value;
  
  // At least one language slogan must be provided
  if (!EnglishSlogan && !Reg1Slogan && !Reg2Slogan) {
    return helpers.error('any.custom', {
      message: 'At least one language slogan must be provided (English, Reg1, or Reg2)'
    });
  }
  
  return value;
}, 'At least one language slogan required');

/**
 * Update slogan validation schema
 */
export const updateSloganSchema = Joi.object({
  EnglishSlogan: Joi.string()
    .max(500)
    .allow('')
    .optional()
    .messages({
      'string.max': 'EnglishSlogan must not exceed 500 characters'
    }),

  Reg1Slogan: Joi.string()
    .max(500)
    .allow('')
    .optional()
    .messages({
      'string.max': 'Reg1Slogan must not exceed 500 characters'
    }),

  Reg2Slogan: Joi.string()
    .max(500)
    .allow('')
    .optional()
    .messages({
      'string.max': 'Reg2Slogan must not exceed 500 characters'
    }),

  Reg1Language: Joi.string()
    .max(50)
    .optional()
    .messages({
      'string.max': 'Reg1Language must not exceed 50 characters'
    }),

  Reg2Language: Joi.string()
    .max(50)
    .optional()
    .messages({
      'string.max': 'Reg2Language must not exceed 50 characters'
    }),

  IsActive: Joi.boolean()
    .optional(),

  GroupId: Joi.string()
    .max(100)
    .optional()
    .messages({
      'string.max': 'GroupId must not exceed 100 characters'
    })
});

/**
 * Bulk create slogans validation schema
 */
export const bulkCreateSchema = Joi.object({
  slogans: Joi.array()
    .items(
      Joi.object({
        EnglishSlogan: Joi.string().max(500).allow('').optional(),
        Reg1Slogan: Joi.string().max(500).allow('').optional(),
        Reg2Slogan: Joi.string().max(500).allow('').optional(),
        Reg1Language: Joi.string().max(50).optional(),
        Reg2Language: Joi.string().max(50).optional(),
        IsActive: Joi.boolean().default(true),
        GroupId: Joi.string().max(100).optional()
      }).custom((value, helpers) => {
        const { EnglishSlogan, Reg1Slogan, Reg2Slogan } = value;
        
        if (!EnglishSlogan && !Reg1Slogan && !Reg2Slogan) {
          return helpers.error('any.custom', {
            message: 'At least one language slogan must be provided'
          });
        }
        
        return value;
      }, 'At least one language slogan required per item')
    )
    .min(1)
    .required()
    .messages({
      'array.min': 'At least one slogan is required',
      'array.base': 'Slogans must be an array'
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
  createSloganSchema,
  updateSloganSchema,
  bulkCreateSchema,
  validate
};