// src/models/Pricing/DiscountedPricing.js
const mongoose = require('mongoose');
const { Schema } = mongoose;
const Pricing = require('./PricingBase');

const discountedPricingSchema = new Schema({
  base_price: {
    type: Number,
    required: [true, 'Base price is required for discounted pricing'],
    min: 0
  },
  discount_type: {
    type: String,
    required: true,
    enum: ['percentage', 'fixed']
  },
  discount_value: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: function(v) {
        if (this.discount_type === 'percentage') {
          return v <= 100;
        }
        return v <= this.base_price;
      },
      message: 'Invalid discount value'
    }
  },
  max_discount: {
    type: Number,
    min: 0
  },
  valid_from: {
    type: Date,
    default: Date.now
  },
  valid_until: {
    type: Date,
    default: null
  }
});

// Virtual for final price
discountedPricingSchema.virtual('final_price').get(function() {
  let discount = this.discount_value;
  
  if (this.discount_type === 'percentage') {
    discount = (this.base_price * discount) / 100;
  }
  
  // Apply max discount if set
  if (this.max_discount && discount > this.max_discount) {
    discount = this.max_discount;
  }
  
  const finalPrice = this.base_price - discount;
  return Math.max(0, finalPrice); // Ensure price is not negative
});

// Check if discount is valid
discountedPricingSchema.methods.isValid = function() {
  const now = new Date();
  
  if (this.valid_from && now < this.valid_from) {
    return false;
  }
  
  if (this.valid_until && now > this.valid_until) {
    return false;
  }
  
  return true;
};

const DiscountedPricing = Pricing.discriminator('discounted', discountedPricingSchema);
module.exports = DiscountedPricing;