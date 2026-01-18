// src/routes/itemRoutes.js
const express = require('express');
const router = express.Router();
const itemController = require('../controllers/itemController');

// Create item
router.post('/', itemController.createItem);

// Get item by ID
router.get('/:id', itemController.getItem);

// Get items with pagination and filtering
router.get('/', itemController.getItems);

// Update item
router.put('/:id', itemController.updateItem);

// Soft delete item
router.delete('/:id', itemController.deleteItem);

// Get item price
router.get('/:id/price', itemController.getItemPrice);

// Search items
router.get('/search/advanced', itemController.searchItems);

// Get item availability
router.get('/:id/availability', itemController.getItemAvailability);

module.exports = router;