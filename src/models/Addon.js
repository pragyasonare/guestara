// src/models/Addon.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const addonSchema = new Schema({
  name: {
    type: String,
    required: [true, 'Addon name is required'],
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  price: {
    type: Number,
    required: true,
    min: 0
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
  is_mandatory: {
    type: Boolean,
    default: false
  },
  max_quantity: {
    type: Number,
    default: null,
    min: 1
  },
  item_id: {
    type: Schema.Types.ObjectId,
    ref: 'Item',
    required: true
  },
  created_by: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

const Addon = mongoose.model('Addon', addonSchema);
module.exports = Addon;