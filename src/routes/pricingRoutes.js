// src/routes/pricingRoutes.js
const express = require('express');
const router = express.Router();
const pricingController = require('../controllers/pricingController');

// Create pricing by type
router.post('/static', pricingController.createStaticPricing);
router.post('/tiered', pricingController.createTieredPricing);
router.post('/discounted', pricingController.createDiscountedPricing);
router.post('/dynamic', pricingController.createDynamicPricing);
router.post('/complimentary', pricingController.createComplimentaryPricing);

// Get pricing by type and ID
router.get('/:type/:id', pricingController.getPricing);

// Calculate price for item
router.post('/calculate/:item_id', pricingController.calculatePrice);

module.exports = router;