// src/models/Booking.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const bookingSchema = new Schema({
  item_id: {
    type: Schema.Types.ObjectId,
    ref: 'Item',
    required: true
  },
  user_id: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  booking_date: {
    type: Date,
    required: true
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
  units: {
    type: Number,
    default: 1,
    min: 1
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed', 'no_show'],
    default: 'pending'
  },
  pricing_details: {
    base_price: Number,
    discount_amount: Number,
    tax_amount: Number,
    total_amount: Number,
    pricing_type: String,
    applied_tier: String,
    time_window: String
  },
  addons: [{
    addon_id: {
      type: Schema.Types.ObjectId,
      ref: 'Addon'
    },
    quantity: {
      type: Number,
      default: 1,
      min: 1
    },
    price: {
      type: Number,
      required: true,
      min: 0
    }
  }],
  total_addon_price: {
    type: Number,
    default: 0
  },
  notes: {
    type: String,
    default: ''
  },
  cancellation_reason: {
    type: String,
    default: ''
  },
  booked_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound index for checking availability
bookingSchema.index({ 
  item_id: 1, 
  booking_date: 1, 
  start_time: 1, 
  end_time: 1,
  status: 1 
});

// Virtual populate for item
bookingSchema.virtual('item', {
  ref: 'Item',
  localField: 'item_id',
  foreignField: '_id',
  justOne: true
});

// Virtual for user
bookingSchema.virtual('user', {
  ref: 'User',
  localField: 'user_id',
  foreignField: '_id',
  justOne: true
});

// // Pre-save to validate booking availability
// bookingSchema.pre('save', async function(next) {
//   if (this.isNew || this.isModified(['booking_date', 'start_time', 'end_time'])) {
//     await this.validateAvailability();
//   }
//   next();
// });

// Instance method to validate availability
bookingSchema.methods.validateAvailability = async function() {
  const Item = mongoose.model('Item');
  const Booking = mongoose.model('Booking');
  
  // Get the item
  const item = await Item.findById(this.item_id);
  if (!item) {
    throw new Error('Item not found');
  }
  
  if (!item.is_bookable) {
    throw new Error('Item is not bookable');
  }
  
  // Check if booking date is in item's available days
  const bookingDate = new Date(this.booking_date);
  const dayOfWeek = bookingDate.getDay();
  const dayMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const dayStr = dayMap[dayOfWeek];
  
  if (!item.availability.days.includes(dayStr)) {
    throw new Error('Item not available on this day');
  }
  
  // Check if time slot is available in item's time slots
  const timeSlot = item.availability.time_slots.find(slot => 
    this.start_time >= slot.start_time && this.end_time <= slot.end_time
  );
  
  if (!timeSlot) {
    throw new Error('Time slot not available');
  }
  
  // Check for overlapping bookings
  const overlappingBookings = await Booking.find({
    item_id: this.item_id,
    booking_date: this.booking_date,
    status: { $in: ['pending', 'confirmed'] },
    $or: [
      {
        start_time: { $lt: this.end_time },
        end_time: { $gt: this.start_time }
      }
    ]
  });
  
  if (overlappingBookings.length > 0) {
    // Check capacity
    const totalBookedUnits = overlappingBookings.reduce((sum, booking) => 
      sum + booking.units, 0);
    
    if (totalBookedUnits + this.units > timeSlot.max_capacity) {
      throw new Error('Time slot at full capacity');
    }
  }
  
  return true;
};

const Booking = mongoose.model('Booking', bookingSchema);
module.exports = Booking;