// src/routes/categoryRoutes.js
const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');

// Create category
router.post('/', categoryController.createCategory);

// Get category by ID
router.get('/:id', categoryController.getCategory);

// Get categories with pagination
router.get('/', categoryController.getCategories);

// Update category
router.put('/:id', categoryController.updateCategory);

// Soft delete category
router.delete('/:id', categoryController.deleteCategory);

// Get category tree
router.get('/:id/tree', categoryController.getCategoryTree);

module.exports = router;