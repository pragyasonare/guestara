// src/utils/helpers.js
const mongoose = require('mongoose');

/**
 * Format pagination response
 */
const formatPagination = (data, page, limit, total) => ({
  data,
  pagination: {
    page: parseInt(page),
    limit: parseInt(limit),
    total,
    pages: Math.ceil(total / limit),
    has_next: page * limit < total,
    has_prev: page > 1
  }
});

/**
 * Sanitize object for response
 */
const sanitizeObject = (obj, fieldsToRemove = ['__v', 'password']) => {
  const sanitized = { ...obj };
  
  fieldsToRemove.forEach(field => {
    if (sanitized[field] !== undefined) {
      delete sanitized[field];
    }
  });
  
  // Convert Mongoose documents to plain objects
  if (sanitized._id && sanitized._id instanceof mongoose.Types.ObjectId) {
    sanitized._id = sanitized._id.toString();
  }
  
  return sanitized;
};

/**
 * Parse boolean from query string
 */
const parseBoolean = (value, defaultValue = null) => {
  if (value === undefined || value === null) {
    return defaultValue;
  }
  
  if (typeof value === 'boolean') {
    return value;
  }
  
  if (typeof value === 'string') {
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;
  }
  
  return defaultValue;
};

/**
 * Generate unique slug
 */
const generateSlug = (text) => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

/**
 * Calculate tax amount
 */
const calculateTax = (amount, taxPercentage) => {
  return parseFloat(((amount * taxPercentage) / 100).toFixed(2));
};

module.exports = {
  formatPagination,
  sanitizeObject,
  parseBoolean,
  generateSlug,
  calculateTax
};