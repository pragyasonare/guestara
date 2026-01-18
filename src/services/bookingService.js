// src/services/bookingService.js
const mongoose = require('mongoose');

class BookingService {
  /**
   * Create a new booking
   */
  async createBooking(bookingData) {
    const Booking = mongoose.model('Booking');
    const Item = mongoose.model('Item');
    const pricingService = require('./pricingService');
    
    // Validate item exists and is bookable
    const item = await Item.findById(bookingData.item_id);
    if (!item) {
      throw new Error('Item not found');
    }
    
    if (!item.is_bookable) {
      throw new Error('Item is not bookable');
    }
    
    if (!item.is_active) {
      throw new Error('Item is not active');
    }
    
    // Calculate pricing
    const priceDetails = await pricingService.getPrice(bookingData.item_id, {
      units: bookingData.units || 1,
      requestTime: bookingData.booking_date,
      addons: bookingData.addons
    });
    
    // Create booking
    const booking = new Booking({
      ...bookingData,
      pricing_details: {
        base_price: priceDetails.base_price,
        discount_amount: priceDetails.pricing.discount_details?.discount_amount || 0,
        tax_amount: priceDetails.tax.amount,
        total_amount: priceDetails.grand_total,
        pricing_type: priceDetails.pricing.type,
        applied_tier: priceDetails.pricing.applied_tier,
        time_window: priceDetails.pricing.time_window
      },
      total_addon_price: priceDetails.addons.total,
      status: 'pending'
    });
    
    await booking.save();
    
    // Populate item and user
    const populatedBooking = await Booking.findById(booking._id)
      .populate('item', 'name description image')
      .populate('user', 'name email');
    
    return {
      booking: populatedBooking.toObject(),
      price_summary: {
        item_total: priceDetails.base_price,
        addons_total: priceDetails.addons.total,
        tax_total: priceDetails.tax.amount,
        grand_total: priceDetails.grand_total,
        currency: priceDetails.currency
      }
    };
  }
  
  /**
   * Get available slots for an item
   */
  async getAvailableSlots(itemId, date) {
    const Item = mongoose.model('Item');
    const Booking = mongoose.model('Booking');
    
    const item = await Item.findById(itemId);
    if (!item) {
      throw new Error('Item not found');
    }
    
    if (!item.is_bookable) {
      throw new Error('Item is not bookable');
    }
    
    // Parse date
    const targetDate = new Date(date);
    const dayOfWeek = targetDate.getDay();
    const dayMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const dayStr = dayMap[dayOfWeek];
    
    // Check if item is available on this day
    if (!item.availability.days.includes(dayStr)) {
      return [];
    }
    
    // Get all time slots for the day
    const timeSlots = item.availability.time_slots;
    const availableSlots = [];
    
    // Get existing bookings for the date
    const existingBookings = await Booking.find({
      item_id: itemId,
      booking_date: targetDate,
      status: { $in: ['pending', 'confirmed'] }
    });
    
    // Calculate booked units per time slot
    const bookedUnitsBySlot = {};
    
    existingBookings.forEach(booking => {
      timeSlots.forEach(slot => {
        if (booking.start_time >= slot.start_time && booking.end_time <= slot.end_time) {
          const key = `${slot.start_time}-${slot.end_time}`;
          bookedUnitsBySlot[key] = (bookedUnitsBySlot[key] || 0) + booking.units;
        }
      });
    });
    
    // Generate available slots
    timeSlots.forEach(slot => {
      const key = `${slot.start_time}-${slot.end_time}`;
      const bookedUnits = bookedUnitsBySlot[key] || 0;
      const availableUnits = slot.max_capacity - bookedUnits;
      
      if (availableUnits > 0) {
        availableSlots.push({
          start_time: slot.start_time,
          end_time: slot.end_time,
          max_capacity: slot.max_capacity,
          booked_units: bookedUnits,
          available_units: availableUnits,
          is_available: availableUnits > 0
        });
      }
    });
    
    return availableSlots;
  }
  
  /**
   * Cancel a booking
   */
  async cancelBooking(bookingId, reason = '') {
    const Booking = mongoose.model('Booking');
    
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      throw new Error('Booking not found');
    }
    
    if (booking.status === 'cancelled') {
      throw new Error('Booking is already cancelled');
    }
    
    // Check if booking can be cancelled (e.g., not too close to start time)
    const bookingDateTime = new Date(
      `${booking.booking_date.toISOString().split('T')[0]}T${booking.start_time}:00`
    );
    const now = new Date();
    const hoursDiff = (bookingDateTime - now) / (1000 * 60 * 60);
    
    // Example: Cannot cancel within 2 hours of booking
    if (hoursDiff < 2) {
      throw new Error('Cannot cancel booking within 2 hours of start time');
    }
    
    booking.status = 'cancelled';
    booking.cancellation_reason = reason;
    booking.updated_at = new Date();
    
    await booking.save();
    
    return booking;
  }
  
  /**
   * Get bookings by user
   */
  async getUserBookings(userId, filters = {}) {
    const Booking = mongoose.model('Booking');
    
    const query = { user_id: userId };
    
    // Apply filters
    if (filters.status) {
      query.status = filters.status;
    }
    
    if (filters.start_date) {
      query.booking_date = { $gte: new Date(filters.start_date) };
    }
    
    if (filters.end_date) {
      if (query.booking_date) {
        query.booking_date.$lte = new Date(filters.end_date);
      } else {
        query.booking_date = { $lte: new Date(filters.end_date) };
      }
    }
    
    // Pagination
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 10;
    const skip = (page - 1) * limit;
    
    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('item', 'name description image')
        .sort({ booking_date: -1, start_time: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Booking.countDocuments(query)
    ]);
    
    return {
      bookings,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }
}

module.exports = new BookingService();