// src/controllers/bookingController.js
const bookingService = require('../services/bookingService');

class BookingController {
  /**
   * Create a new booking
   */
  async createBooking(req, res, next) {
    try {
      const bookingData = req.body;
      
      // Add user ID from auth middleware
      if (!bookingData.user_id) {
        bookingData.user_id = req.user?._id || req.body.user_id;
      }
      
      if (!bookingData.user_id) {
        return res.status(400).json({ error: 'User ID is required' });
      }
      
      const result = await bookingService.createBooking(bookingData);
      
      res.status(201).json({
        message: 'Booking created successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get booking by ID
   */
  async getBooking(req, res, next) {
    try {
      const { id } = req.params;
      
      const Booking = require('../models/Booking');
      const booking = await Booking.findById(id)
        .populate('item', 'name description image')
        .populate('user', 'name email');
      
      if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
      }
      
      res.json({ data: booking });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get available slots for an item
   */
  async getAvailableSlots(req, res, next) {
    try {
      const { item_id } = req.params;
      const { date } = req.query;
      
      const availableSlots = await bookingService.getAvailableSlots(item_id, date);
      
      res.json({
        data: {
          item_id,
          date: date || new Date().toISOString().split('T')[0],
          available_slots: availableSlots
        }
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Cancel booking
   */
  async cancelBooking(req, res, next) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      
      const booking = await bookingService.cancelBooking(id, reason);
      
      res.json({
        message: 'Booking cancelled successfully',
        data: booking
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get user bookings
   */
  async getUserBookings(req, res, next) {
    try {
      const { user_id } = req.params;
      const filters = req.query;
      
      const result = await bookingService.getUserBookings(user_id, filters);
      
      res.json({
        data: result.bookings,
        pagination: result.pagination
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Update booking status
   */
  async updateBookingStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed', 'no_show'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      
      const Booking = require('../models/Booking');
      const booking = await Booking.findByIdAndUpdate(
        id,
        { status, updated_at: new Date() },
        { new: true }
      );
      
      if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
      }
      
      res.json({
        message: 'Booking status updated successfully',
        data: booking
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new BookingController();