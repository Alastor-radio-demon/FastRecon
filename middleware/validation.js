const Joi = require('joi');

// Scan request validation schema
const scanRequestSchema = Joi.object({
  target: Joi.string()
    .required()
    .messages({
      'string.empty': 'Target is required',
      'any.required': 'Target is required'
    }),
  tags: Joi.string()
    .optional()
    .default('default'),
  excludeTags: Joi.string()
    .optional(),
  timeout: Joi.number()
    .integer()
    .min(1)
    .max(86400) // 24 hours
    .optional(),
  targetTimeout: Joi.number()
    .integer()
    .min(1)
    .max(3600) // 1 hour
    .optional(),
  verbosity: Joi.number()
    .integer()
    .min(0)
    .max(3)
    .optional()
    .default(1),
  portScans: Joi.boolean()
    .optional()
    .default(true),
  serviceScans: Joi.boolean()
    .optional()
    .default(true),
  nmapOptions: Joi.string()
    .optional()
});

// Scan ID parameter validation
const scanIdSchema = Joi.object({
  scanId: Joi.string()
    .uuid()
    .required()
    .messages({
      'string.uuid': 'Invalid scan ID format',
      'any.required': 'Scan ID is required'
    })
});

// Query parameters for history
const historyQuerySchema = Joi.object({
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional()
    .default(10),
  offset: Joi.number()
    .integer()
    .min(0)
    .optional()
    .default(0)
});

module.exports = {
  scanRequestSchema,
  scanIdSchema,
  historyQuerySchema
};