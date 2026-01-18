// src/models/Category.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const categorySchema = new Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    unique: true,
    trim: true,
    index: true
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
    default: false
  },
  tax_percentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
    validate: {
      validator: function(v) {
        if (this.tax_applicable) {
          return v > 0 && v <= 100;
        }
        return true;
      },
      message: 'Tax percentage must be between 0 and 100 when tax is applicable'
    }
  },
  is_active: {
    type: Boolean,
    default: true
  },
  restaurant_id: {
    type: Schema.Types.ObjectId,
    ref: 'Restaurant',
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

// Virtual for subcategories
categorySchema.virtual('subcategories', {
  ref: 'Subcategory',
  localField: '_id',
  foreignField: 'category_id',
  justOne: false
});

// Virtual for items directly under category
categorySchema.virtual('items', {
  ref: 'Item',
  localField: '_id',
  foreignField: 'category_id',
  justOne: false
});

// // Middleware to handle cascading deactivation
// categorySchema.pre('findOneAndUpdate', async function(next) {
//   const update = this.getUpdate();
  
//   if (update.is_active === false) {
//     // Get the category ID
//     const categoryId = this.getQuery()._id;
    
//     // Deactivate all subcategories
//     await mongoose.model('Subcategory').updateMany(
//       { category_id: categoryId },
//       { is_active: false }
//     );
    
//     // Deactivate all items under this category
//     await mongoose.model('Item').updateMany(
//       { category_id: categoryId },
//       { is_active: false }
//     );
//   }
  
//   next();
// });

const Category = mongoose.model('Category', categorySchema);
module.exports = Category;