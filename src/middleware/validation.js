// src/middleware/validation.js
const { body, param, query, validationResult } = require('express-validator');

const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map(validation => validation.run(req)));
    
    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }
    
    res.status(400).json({ errors: errors.array() });
  };
};

// Common validators
const itemValidators = {
  create: validate([
    body('name').notEmpty().trim(),
    body('restaurant_id').isMongoId(),
    body('pricing_id').isMongoId(),
    body('pricing_type').isIn(['StaticPricing', 'TieredPricing', 'ComplimentaryPricing', 'DiscountedPricing', 'DynamicPricing'])
  ]),
  
  update: validate([
    param('id').isMongoId(),
    body('name').optional().notEmpty().trim(),
    body('is_active').optional().isBoolean()
  ])
};

const categoryValidators = {
  create: validate([
    body('name').notEmpty().trim(),
    body('restaurant_id').isMongoId(),
    body('tax_applicable').optional().isBoolean(),
    body('tax_percentage').optional().isFloat({ min: 0, max: 100 })
  ])
};

const bookingValidators = {
  create: validate([
    body('item_id').isMongoId(),
    body('user_id').isMongoId(),
    body('booking_date').isISO8601(),
    body('start_time').matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
    body('end_time').matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
    body('units').optional().isInt({ min: 1 })
  ])
};

module.exports = {
  validate,
  itemValidators,
  categoryValidators,
  bookingValidators
};