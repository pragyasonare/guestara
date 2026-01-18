// src/models/Pricing/PricingBase.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const pricingBaseSchema = new Schema({
  pricing_type: {
    type: String,
    required: true,
    enum: ['static', 'tiered', 'complimentary', 'discounted', 'dynamic']
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  currency: {
    type: String,
    default: 'INR',
    uppercase: true
  },
  is_active: {
    type: Boolean,
    default: true
  },
  created_by: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  discriminatorKey: 'pricing_type',
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

const Pricing = mongoose.model('Pricing', pricingBaseSchema);
module.exports = Pricing;