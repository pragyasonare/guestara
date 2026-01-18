// src/models/Pricing/StaticPricing.js
const mongoose = require('mongoose');
const { Schema } = mongoose;
const Pricing = require('./PricingBase');

const staticPricingSchema = new Schema({
  price: {
    type: Number,
    required: [true, 'Price is required for static pricing'],
    min: 0
  }
});

// Don't set pricing_type in the schema - let Mongoose handle it
const StaticPricing = Pricing.discriminator('static', staticPricingSchema);
module.exports = StaticPricing;