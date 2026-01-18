// src/models/Subcategory.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const subcategorySchema = new Schema({
  name: {
    type: String,
    required: [true, 'Subcategory name is required'],
    trim: true
  },
  category_id: {
    type: Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  image: {
    type: String,
    default: null
  },
  description: {
    type: String,
    default: ''
  },
  tax_applicable: {
    type: Boolean,
    default: null // null means inherit from category
  },
  tax_percentage: {
    type: Number,
    default: null, // null means inherit from parent
    min: 0,
    max: 100
  },
  is_active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound unique index for name + category
subcategorySchema.index({ name: 1, category_id: 1 }, { unique: true });

// Virtual for items under subcategory
subcategorySchema.virtual('items', {
  ref: 'Item',
  localField: '_id',
  foreignField: 'subcategory_id',
  justOne: false
});

// Virtual populate for category
subcategorySchema.virtual('category', {
  ref: 'Category',
  localField: 'category_id',
  foreignField: '_id',
  justOne: true
});

// Middleware to handle cascading deactivation
subcategorySchema.pre('findOneAndUpdate', async function(next) {
  const update = this.getUpdate();
  
  if (update.is_active === false) {
    const subcategoryId = this.getQuery()._id;
    
    // Deactivate all items under this subcategory
    await mongoose.model('Item').updateMany(
      { subcategory_id: subcategoryId },
      { is_active: false }
    );
  }
  
  next();
});

// Instance method to get effective tax
subcategorySchema.methods.getEffectiveTax = async function() {
  if (this.tax_applicable !== null && this.tax_percentage !== null) {
    return {
      tax_applicable: this.tax_applicable,
      tax_percentage: this.tax_percentage
    };
  }
  
  // Inherit from category
  const category = await mongoose.model('Category').findById(this.category_id);
  return {
    tax_applicable: category.tax_applicable,
    tax_percentage: category.tax_percentage
  };
};

const Subcategory = mongoose.model('Subcategory', subcategorySchema);
module.exports = Subcategory;