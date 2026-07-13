import Joi from 'joi';

/**
 * Validate export generation request
 */
export const validateExportGenerate = (req, res, next) => {
  const schema = Joi.object({
    groupId: Joi.alternatives().try(Joi.string(), Joi.number()).required().messages({
      'any.required': 'Group ID is required',
    }),
    version: Joi.string().optional().allow('').messages({
      'string.empty': 'Version cannot be empty',
    }),
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: {
        message: error.details[0].message,
      },
    });
  }

  next();
};