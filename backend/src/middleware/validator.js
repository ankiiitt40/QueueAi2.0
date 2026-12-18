import Joi from 'joi';
import logger from '../utils/logger.js';

/**
 * 🛡️ SCHEMA VALIDATION MIDDLEWARE
 */
export const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });

  if (error) {
    const details = error.details.map(d => d.message).join(', ');
    logger.warn(`[Validation Failure] Path: ${req.path} | Reason: ${details}`);
    return res.status(400).json({ status: 'fail', message: details });
  }

  req.body = value; // Replace with sanitized version
  next();
};

// 🎯 CORE SCHEMAS
export const schemas = {
  account: {
    updateContext: Joi.object({
      niche: Joi.string().max(100).required(),
      strategy: Joi.string().max(500).optional(),
      preferences: Joi.object().optional()
    })
  },
  post: {
    generate: Joi.object({
      accountId: Joi.string().hex().length(24).required(),
      topic: Joi.string().min(5).max(1000).required(),
      tone: Joi.string().valid('Professional', 'Sarcastic', 'Educational', 'Hype').required(),
      contentType: Joi.string().valid('single', 'thread').optional()
    })
  }
};
