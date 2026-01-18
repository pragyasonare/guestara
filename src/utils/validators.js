// src/utils/validators.js
const Joi = require('joi');

const schemas = {
  item: Joi.object({
    name: Joi.string().required().trim(),
    description: Joi.string().optional().default(''),
    image: Joi.string().optional().uri(),
    is_active: Joi.boolean().optional().default(true),
    category_id: Joi.string().optional(),
    subcategory_id: Joi.string().optional(),
    restaurant_id: Joi.string().required(),
    pricing_id: Joi.string().required(),
    pricing_type: Joi.string().valid(
      'StaticPricing',
      'TieredPricing',
      'ComplimentaryPricing',
      'DiscountedPricing',
      'DynamicPricing'
    ).required(),
    is_bookable: Joi.boolean().optional().default(false),
    availability: Joi.object({
      days: Joi.array().items(
        Joi.string().valid('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')
      ),
      time_slots: Joi.array().items(
        Joi.object({
          start_time: Joi.string().pattern(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
          end_time: Joi.string().pattern(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
          max_capacity: Joi.number().integer().min(1).default(1)
        })
      )
    }).optional(),
    addons: Joi.array().items(
      Joi.object({
        addon_id: Joi.string().required(),
        is_mandatory: Joi.boolean().default(false),
        default_quantity: Joi.number().integer().min(0).default(0)
      })
    ).optional(),
    tags: Joi.array().items(Joi.string()).optional(),
    preparation_time: Joi.number().integer().min(0).optional()
  }).xor('category_id', 'subcategory_id'),

  category: Joi.object({
    name: Joi.string().required().trim(),
    image: Joi.string().optional().uri(),
    description: Joi.string().optional().default(''),
    tax_applicable: Joi.boolean().optional().default(false),
    tax_percentage: Joi.when('tax_applicable', {
      is: true,
      then: Joi.number().min(0).max(100).required(),
      otherwise: Joi.number().min(0).max(100).optional().default(0)
    }),
    is_active: Joi.boolean().optional().default(true),
    restaurant_id: Joi.string().required()
  }),

  booking: Joi.object({
    item_id: Joi.string().required(),
    user_id: Joi.string().required(),
    booking_date: Joi.date().iso().required(),
    start_time: Joi.string().pattern(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
    end_time: Joi.string().pattern(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
    units: Joi.number().integer().min(1).default(1),
    addons: Joi.array().items(
      Joi.object({
        addon_id: Joi.string().required(),
        quantity: Joi.number().integer().min(1).default(1)
      })
    ).optional(),
    notes: Joi.string().optional().default('')
  })
};

const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  
  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));
    
    return res.status(400).json({ errors });
  }
  
  next();
};

module.exports = {
  schemas,
  validate
};