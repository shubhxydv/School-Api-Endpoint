// src/validators/schoolValidator.js
const Joi = require('joi');

// Schema for adding a new school
const addSchoolSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .max(255)
    .required()
    .messages({
      'string.empty': 'School name is required',
      'string.min': 'School name must be at least 2 characters long',
      'string.max': 'School name cannot exceed 255 characters',
      'any.required': 'School name is required'
    }),
    
  address: Joi.string()
    .trim()
    .min(5)
    .max(500)
    .required()
    .messages({
      'string.empty': 'Address is required',
      'string.min': 'Address must be at least 5 characters long',
      'string.max': 'Address cannot exceed 500 characters',
      'any.required': 'Address is required'
    }),
    
  latitude: Joi.number()
    .min(-90)
    .max(90)
    .precision(8)
    .required()
    .messages({
      'number.base': 'Latitude must be a number',
      'number.min': 'Latitude must be between -90 and 90 degrees',
      'number.max': 'Latitude must be between -90 and 90 degrees',
      'any.required': 'Latitude is required'
    }),
    
  longitude: Joi.number()
    .min(-180)
    .max(180)
    .precision(8)
    .required()
    .messages({
      'number.base': 'Longitude must be a number',
      'number.min': 'Longitude must be between -180 and 180 degrees',
      'number.max': 'Longitude must be between -180 and 180 degrees',
      'any.required': 'Longitude is required'
    }),
    
  // Optional fields
  phone: Joi.string()
    .trim()
    .pattern(/^[\+]?[0-9\-\(\)\s]{10,20}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Phone number format is invalid'
    }),
    
  email: Joi.string()
    .email()
    .trim()
    .lowercase()
    .optional()
    .messages({
      'string.email': 'Email format is invalid'
    }),
    
  website: Joi.string()
    .uri()
    .optional()
    .messages({
      'string.uri': 'Website URL format is invalid'
    }),
    
  established_year: Joi.number()
    .integer()
    .min(1800)
    .max(new Date().getFullYear())
    .optional()
    .messages({
      'number.min': 'Established year cannot be before 1800',
      'number.max': `Established year cannot be after ${new Date().getFullYear()}`
    }),
    
  school_type: Joi.string()
    .valid('public', 'private', 'charter', 'international')
    .optional()
    .messages({
      'any.only': 'School type must be one of: public, private, charter, international'
    }),
    
  student_capacity: Joi.number()
    .integer()
    .min(1)
    .max(10000)
    .optional()
    .messages({
      'number.min': 'Student capacity must be at least 1',
      'number.max': 'Student capacity cannot exceed 10,000'
    }),
    
  grade_levels: Joi.string()
    .trim()
    .max(50)
    .optional()
    .messages({
      'string.max': 'Grade levels cannot exceed 50 characters'
    })
});

// Schema for listing schools with proximity
const listSchoolsSchema = Joi.object({
  latitude: Joi.number()
    .min(-90)
    .max(90)
    .required()
    .messages({
      'number.base': 'User latitude must be a number',
      'number.min': 'User latitude must be between -90 and 90 degrees',
      'number.max': 'User latitude must be between -90 and 90 degrees',
      'any.required': 'User latitude is required'
    }),
    
  longitude: Joi.number()
    .min(-180)
    .max(180)
    .required()
    .messages({
      'number.base': 'User longitude must be a number',
      'number.min': 'User longitude must be between -180 and 180 degrees',
      'number.max': 'User longitude must be between -180 and 180 degrees',
      'any.required': 'User longitude is required'
    }),
    
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(10)
    .optional()
    .messages({
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),
    
  offset: Joi.number()
    .integer()
    .min(0)
    .default(0)
    .optional()
    .messages({
      'number.min': 'Offset cannot be negative'
    }),
    
  radius: Joi.number()
    .min(0.1)
    .max(1000)
    .optional()
    .messages({
      'number.min': 'Radius must be at least 0.1 km',
      'number.max': 'Radius cannot exceed 1000 km'
    }),
    
  school_type: Joi.string()
    .valid('public', 'private', 'charter', 'international')
    .optional()
});

// Schema for updating school information
const updateSchoolSchema = Joi.object({
  name: Joi.string().trim().min(2).max(255).optional(),
  address: Joi.string().trim().min(5).max(500).optional(),
  latitude: Joi.number().min(-90).max(90).precision(8).optional(),
  longitude: Joi.number().min(-180).max(180).precision(8).optional(),
  phone: Joi.string().trim().pattern(/^[\+]?[0-9\-\(\)\s]{10,20}$/).optional(),
  email: Joi.string().email().trim().lowercase().optional(),
  website: Joi.string().uri().optional(),
  established_year: Joi.number().integer().min(1800).max(new Date().getFullYear()).optional(),
  school_type: Joi.string().valid('public', 'private', 'charter', 'international').optional(),
  student_capacity: Joi.number().integer().min(1).max(10000).optional(),
  grade_levels: Joi.string().trim().max(50).optional(),
  is_active: Joi.boolean().optional()
}).min(1).messages({
  'object.min': 'At least one field must be provided for update'
});

// Schema for school search
const searchSchoolsSchema = Joi.object({
  query: Joi.string()
    .trim()
    .min(1)
    .max(255)
    .required()
    .messages({
      'string.empty': 'Search query is required',
      'string.min': 'Search query must be at least 1 character long',
      'any.required': 'Search query is required'
    }),
    
  limit: Joi.number().integer().min(1).max(50).default(10).optional(),
  offset: Joi.number().integer().min(0).default(0).optional(),
  school_type: Joi.string().valid('public', 'private', 'charter', 'international').optional()
});

// Schema for ID parameter validation
const idParamSchema = Joi.object({
  id: Joi.number()
    .integer()
    .min(1)
    .required()
    .messages({
      'number.base': 'School ID must be a number',
      'number.integer': 'School ID must be an integer',
      'number.min': 'School ID must be a positive number',
      'any.required': 'School ID is required'
    })
});

module.exports = {
  addSchoolSchema,
  listSchoolsSchema,
  updateSchoolSchema,
  searchSchoolsSchema,
  idParamSchema
};