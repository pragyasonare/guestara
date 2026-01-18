// src/models/Pricing/DynamicPricing.js
const mongoose = require('mongoose');
const { Schema } = mongoose;
const Pricing = require('./PricingBase');

const dynamicPricingSchema = new Schema({
  time_windows: [{
    day_of_week: {
      type: Number,
      min: 0, // 0 = Sunday, 1 = Monday, etc.
      max: 6
    },
    start_time: {
      type: String, // "HH:mm"
      required: true,
      match: /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/
    },
    end_time: {
      type: String,
      required: true,
      match: /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/,
      validate: {
        validator: function(v) {
          return v > this.start_time;
        },
        message: 'End time must be after start time'
      }
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    is_available: {
      type: Boolean,
      default: true
    }
  }],
  default_price: {
    type: Number,
    required: true,
    min: 0
  },
  default_available: {
    type: Boolean,
    default: true
  }
});

// // Validate non-overlapping time windows for same day
// dynamicPricingSchema.pre('save', function(next) {
//   const windowsByDay = {};
  
//   this.time_windows.forEach(window => {
//     if (!windowsByDay[window.day_of_week]) {
//       windowsByDay[window.day_of_week] = [];
//     }
//     windowsByDay[window.day_of_week].push(window);
//   });
  
//   // Check each day for overlaps
//   for (const day in windowsByDay) {
//     const windows = windowsByDay[day].sort((a, b) => 
//       a.start_time.localeCompare(b.start_time)
//     );
    
//     for (let i = 1; i < windows.length; i++) {
//       if (windows[i].start_time < windows[i-1].end_time) {
//         next(new Error(`Overlapping time windows on day ${day}`));
//         return;
//       }
//     }
//   }
  
//   next();
// });

// Instance method to get price for a specific time
dynamicPricingSchema.methods.getPriceForTime = function(dateTime) {
  const date = new Date(dateTime);
  const dayOfWeek = date.getDay(); // 0 = Sunday
  const timeStr = date.toTimeString().slice(0, 5); // "HH:mm"
  
  const window = this.time_windows.find(w => 
    w.day_of_week === dayOfWeek && 
    timeStr >= w.start_time && 
    timeStr <= w.end_time
  );
  
  if (window && window.is_available) {
    return window.price;
  }
  
  return this.default_available ? this.default_price : null;
};

const DynamicPricing = Pricing.discriminator('dynamic', dynamicPricingSchema);
module.exports = DynamicPricing;