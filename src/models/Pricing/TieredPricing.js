// // src/models/Pricing/TieredPricing.js
// const mongoose = require('mongoose');
// const { Schema } = mongoose;
// const Pricing = require('./PricingBase');

// const tieredPricingSchema = new Schema({
//   tiers: [{
//     min_units: {
//       type: Number,
//       required: true,
//       min: 0
//     },
//     max_units: {
//       type: Number,
//       min: 0,
//       validate: {
//         validator: function(v) {
//           return v > this.min_units;
//         },
//         message: 'Max units must be greater than min units'
//       }
//     },
//     price: {
//       type: Number,
//       required: true,
//       min: 0
//     },
//     unit_type: {
//       type: String,
//       enum: ['hours', 'days', 'persons', 'units'],
//       default: 'hours'
//     }
//   }],
//   default_price: {
//     type: Number,
//     required: true,
//     min: 0
//   }
// });

// // Validate non-overlapping tiers
// tieredPricingSchema.pre('save', function(next) {
//   const tiers = this.tiers.sort((a, b) => a.min_units - b.min_units);
  
//   for (let i = 1; i < tiers.length; i++) {
//     if (tiers[i].min_units <= tiers[i-1].max_units) {
//       next(new Error('Tiers cannot overlap'));
//       return;
//     }
//   }
  
//   next();
// });

// // Instance method to get price for units
// tieredPricingSchema.methods.getPriceForUnits = function(units) {
//   const tier = this.tiers.find(t => 
//     units >= t.min_units && (t.max_units === null || units <= t.max_units)
//   );
  
//   return tier ? tier.price : this.default_price;
// };

// const TieredPricing = Pricing.discriminator('tiered', tieredPricingSchema);
// module.exports = TieredPricing;

// src/models/Pricing/TieredPricing.js
const mongoose = require('mongoose');
const { Schema } = mongoose;
const Pricing = require('./PricingBase');

const tieredPricingSchema = new Schema({
  tiers: [{
    min_units: {
      type: Number,
      required: true,
      min: 0
    },
    max_units: {
      type: Number,
      min: 0,
      validate: {
        validator: function(v) {
          return v >= this.min_units;  // CHANGED: > to >=
        },
        message: 'Max units must be greater than or equal to min units'  // UPDATED MESSAGE
      }
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    unit_type: {
      type: String,
      enum: ['hours', 'days', 'persons', 'units'],
      default: 'hours'
    }
  }],
  default_price: {
    type: Number,
    required: true,
    min: 0
  }
});

// // Validate non-overlapping tiers
// tieredPricingSchema.pre('save', function(next) {
//   const tiers = this.tiers.sort((a, b) => a.min_units - b.min_units);
  
//   for (let i = 1; i < tiers.length; i++) {
//     if (tiers[i].min_units <= tiers[i-1].max_units) {
//       // next(new Error('Tiers cannot overlap'));
//       // return;

//       return next(new Error('Tiers cannot overlap'));
//     }
//   }
  
//   next();
// });

// Instance method to get price for units
tieredPricingSchema.methods.getPriceForUnits = function(units) {
  const tier = this.tiers.find(t => 
    units >= t.min_units && (t.max_units === null || units <= t.max_units)
  );
  
  return tier ? tier.price : this.default_price;
};

const TieredPricing = Pricing.discriminator('tiered', tieredPricingSchema);
module.exports = TieredPricing;