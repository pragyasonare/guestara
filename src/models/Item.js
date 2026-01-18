// src/models/Item.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const itemSchema = new Schema({
  name: {
    type: String,
    required: [true, 'Item name is required'],
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  image: {
    type: String,
    default: null
  },
  is_active: {
    type: Boolean,
    default: true
  },
  // Either category_id OR subcategory_id, not both
  category_id: {
    type: Schema.Types.ObjectId,
    ref: 'Category',
    default: null
  },
  subcategory_id: {
    type: Schema.Types.ObjectId,
    ref: 'Subcategory',
    default: null
  },
  restaurant_id: {
    type: Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true
  },
  // Tax inheritance tracking
  tax_applicable: {
    type: Boolean,
    default: null // null means inherit
  },
  tax_percentage: {
    type: Number,
    default: null, // null means inherit
    min: 0,
    max: 100
  },
  tax_inheritance_chain: {
    type: {
      source: {
        type: String,
        enum: ['item', 'subcategory', 'category'],
        default: 'item'
      },
      category_id: Schema.Types.ObjectId,
      subcategory_id: Schema.Types.ObjectId
    },
    default: null
  },
  // Pricing reference
  pricing_id: {
    type: Schema.Types.ObjectId,
    required: true,
    refPath: 'pricing_type'
  },
//   pricing_type: {
//     type: String,
//     required: true,
//     enum: ['StaticPricing', 'TieredPricing', 'ComplimentaryPricing', 'DiscountedPricing', 'DynamicPricing']
//   },

// In Item.js, update the pricing_type enum:
pricing_type: {
  type: String,
  required: true,
  enum: ['static', 'tiered', 'complimentary', 'discounted', 'dynamic']
},
  // Booking availability
  is_bookable: {
    type: Boolean,
    default: false
  },
  availability: {
    days: [{
      type: String,
      enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
    }],
    time_slots: [{
      start_time: String, // Format: "HH:mm"
      end_time: String,
      max_capacity: {
        type: Number,
        default: 1
      }
    }]
  },
  // Add-ons
  addons: [{
    addon_id: {
      type: Schema.Types.ObjectId,
      ref: 'Addon'
    },
    is_mandatory: {
      type: Boolean,
      default: false
    },
    default_quantity: {
      type: Number,
      default: 0,
      min: 0
    }
  }],
  addon_groups: [{
    type: Schema.Types.ObjectId,
    ref: 'AddonGroup'
  }],
  // Metadata
  tags: [String],
  preparation_time: Number, // in minutes
  created_by: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound unique index for name + parent
itemSchema.index({ name: 1, category_id: 1, subcategory_id: 1 }, { 
  unique: true,
  partialFilterExpression: {
    $or: [
      { category_id: { $ne: null } },
      { subcategory_id: { $ne: null } }
    ]
  }
});

// itemSchema.pre('validate', function(next) {
//   if (this.category_id && this.subcategory_id) {
//     return next(new Error('Item cannot belong to both a category and subcategory'));
//   } else if (!this.category_id && !this.subcategory_id) {
//     return next(new Error('Item must belong to either a category or subcategory'));
//   }
//   next();
// });

// Virtual populate for parent
itemSchema.virtual('parent', {
  ref: doc => doc.category_id ? 'Category' : 'Subcategory',
  localField: doc => doc.category_id ? 'category_id' : 'subcategory_id',
  foreignField: '_id',
  justOne: true
});

// Virtual for pricing
itemSchema.virtual('pricing', {
  ref: 'Pricing',
  localField: 'pricing_id',
  foreignField: '_id',
  justOne: true
});

// Virtual for bookings
itemSchema.virtual('bookings', {
  ref: 'Booking',
  localField: '_id',
  foreignField: 'item_id',
  justOne: false
});

// Instance method to get effective tax
itemSchema.methods.getEffectiveTax = async function() {
  // If item has its own tax settings
  if (this.tax_applicable !== null && this.tax_percentage !== null) {
    this.tax_inheritance_chain = { source: 'item' };
    return {
      tax_applicable: this.tax_applicable,
      tax_percentage: this.tax_percentage,
      source: 'item'
    };
  }
  
  let parent;
  let source = 'item';
  
  // Try to inherit from subcategory
  if (this.subcategory_id) {
    parent = await mongoose.model('Subcategory').findById(this.subcategory_id);
    source = 'subcategory';
    
    // If subcategory has tax settings
    if (parent.tax_applicable !== null && parent.tax_percentage !== null) {
      this.tax_inheritance_chain = {
        source: 'subcategory',
        subcategory_id: this.subcategory_id
      };
      return {
        tax_applicable: parent.tax_applicable,
        tax_percentage: parent.tax_percentage,
        source: 'subcategory'
      };
    }
    
    // Subcategory inherits from category
    const category = await mongoose.model('Category').findById(parent.category_id);
    this.tax_inheritance_chain = {
      source: 'category',
      category_id: category._id,
      subcategory_id: this.subcategory_id
    };
    return {
      tax_applicable: category.tax_applicable,
      tax_percentage: category.tax_percentage,
      source: 'category'
    };
  }
  
  // Inherit directly from category
  if (this.category_id) {
    parent = await mongoose.model('Category').findById(this.category_id);
    source = 'category';
    
    this.tax_inheritance_chain = {
      source: 'category',
      category_id: this.category_id
    };
    return {
      tax_applicable: parent.tax_applicable,
      tax_percentage: parent.tax_percentage,
      source: 'category'
    };
  }
  
  // Default: no tax
  return {
    tax_applicable: false,
    tax_percentage: 0,
    source: 'default'
  };
};

// itemSchema.pre('save', async function(next) {
//   try {
//     if (this.isNew || this.isModified('tax_applicable') || 
//         this.isModified('tax_percentage') || this.isModified('category_id') || 
//         this.isModified('subcategory_id')) {
      
//       const taxInfo = await this.getEffectiveTax();
//       this.tax_applicable = taxInfo.tax_applicable;
//       this.tax_percentage = taxInfo.tax_percentage;
      
//       // Save the item to update tax fields
//       this.markModified('tax_applicable');
//       this.markModified('tax_percentage');
//       this.markModified('tax_inheritance_chain');
//     }
//     next();
//   } catch (error) {
//     next(error);
//   }
// });
const Item = mongoose.model('Item', itemSchema);
module.exports = Item;