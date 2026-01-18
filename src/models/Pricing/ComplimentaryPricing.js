// src/models/Pricing/ComplimentaryPricing.js
const mongoose = require('mongoose');
const { Schema } = mongoose;
const Pricing = require('./PricingBase');

const complimentaryPricingSchema = new Schema({
  price: {
    type: Number,
    default: 0,
    validate: {
      validator: function(v) {
        return v === 0;
      },
      message: 'Complimentary items must have price 0'
    }
  },
  complimentary_reason: {
    type: String,
    default: 'Complimentary item'
  }
});

const ComplimentaryPricing = Pricing.discriminator('complimentary', complimentaryPricingSchema);
module.exports = ComplimentaryPricing;