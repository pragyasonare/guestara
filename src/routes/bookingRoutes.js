// src/routes/bookingRoutes.js
const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');

// Create booking
router.post('/', bookingController.createBooking);

// Get booking by ID
router.get('/:id', bookingController.getBooking);

// Get available slots
router.get('/items/:item_id/slots', bookingController.getAvailableSlots);

// Cancel booking
router.post('/:id/cancel', bookingController.cancelBooking);

// Get user bookings
router.get('/user/:user_id', bookingController.getUserBookings);

// Update booking status
router.put('/:id/status', bookingController.updateBookingStatus);

module.exports = router;