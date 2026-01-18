// src/models/AddonGroup.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const addonGroupSchema = new Schema({
  name: {
    type: String,
    required: [true, 'Group name is required'],
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  selection_type: {
    type: String,
    enum: ['single', 'multiple'],
    default: 'single'
  },
  min_selection: {
    type: Number,
    default: 0,
    min: 0
  },
  max_selection: {
    type: Number,
    default: 1,
    min: 1,
    validate: {
      validator: function(v) {
        return v >= this.min_selection;
      },
      message: 'Max selection must be greater than or equal to min selection'
    }
  },
  is_mandatory: {
    type: Boolean,
    default: false
  },
  addons: [{
    addon_id: {
      type: Schema.Types.ObjectId,
      ref: 'Addon',
      required: true
    },
    default_selected: {
      type: Boolean,
      default: false
    }
  }],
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

const AddonGroup = mongoose.model('AddonGroup', addonGroupSchema);
module.exports = AddonGroup;