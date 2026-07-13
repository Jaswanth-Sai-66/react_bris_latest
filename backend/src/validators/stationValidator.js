/**
 * Station Validation Schemas
 * Joi validation for station endpoints
 */

import Joi from 'joi';

/**
 * GPS coordinate validation helpers
 */
const latitudeValidator = Joi.alternatives().try(
  Joi.string(),
  Joi.number()
).custom((value) => {
  const lat = parseFloat(value);
  if (isNaN(lat) || lat < -90 || lat > 90) {
    throw new Error('Latitude must be between -90 and 90 degrees');
  }
  return String(lat);
}, 'GPS latitude validator');

const longitudeValidator = Joi.alternatives().try(
  Joi.string(),
  Joi.number()
).custom((value) => {
  const lon = parseFloat(value);
  if (isNaN(lon) || lon < -180 || lon > 180) {
    throw new Error('Longitude must be between -180 and 180 degrees');
  }
  return String(lon);
}, 'GPS longitude validator');

/**
 * Create station validation schema
 * Matches StopDetail model: StopName (PK), Reg1StopName, Reg2StopName, Latitude, Longitude
 */
export const createStationSchema = Joi.object({
  StopName: Joi.string()
    .min(1)
    .max(200)
    .required()
    .messages({
      'string.empty': 'Stop name is required',
      'string.min': 'Stop name must be at least 1 character',
      'string.max': 'Stop name must not exceed 200 characters'
    }),

  Reg1StopName: Joi.string()
    .max(200)
    .optional()
    .allow(null, '')
    .messages({
      'string.max': 'Regional 1 stop name must not exceed 200 characters'
    }),

  Reg2StopName: Joi.string()
    .max(200)
    .optional()
    .allow(null, '')
    .messages({
      'string.max': 'Regional 2 stop name must not exceed 200 characters'
    }),

  Latitude: latitudeValidator.optional().allow(null),

  Longitude: longitudeValidator.optional().allow(null)
});

/**
 * Update station validation schema
 * StopName is the PK, used in URL (:id). Can also be included in body to rename.
 */
export const updateStationSchema = Joi.object({
  StopName: Joi.string()
    .min(1)
    .max(200)
    .optional()
    .messages({
      'string.max': 'Stop name must not exceed 200 characters'
    }),

  Reg1StopName: Joi.string()
    .max(200)
    .optional()
    .allow(null, ''),

  Reg2StopName: Joi.string()
    .max(200)
    .optional()
    .allow(null, ''),

  Latitude: latitudeValidator.optional().allow(null),

  Longitude: longitudeValidator.optional().allow(null)
});

/**
 * Reorder stations validation schema
 */
export const reorderStationsSchema = Joi.object({
  routeName: Joi.string()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.empty': 'Route name is required',
      'string.max': 'Route name must not exceed 100 characters'
    }),
  
  stations: Joi.array()
    .items(
      Joi.object({
        StopName: Joi.string().required(),
        Sequence: Joi.number().integer().min(1).required()
      })
    )
    .min(1)
    .required()
    .messages({
      'array.min': 'At least one station is required',
      'array.base': 'Stations must be an array'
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
  createStationSchema,
  updateStationSchema,
  reorderStationsSchema,
  validate
};