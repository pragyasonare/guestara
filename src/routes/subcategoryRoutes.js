// src/routes/subcategoryRoutes.js
const express = require('express');
const router = express.Router();
const subcategoryController = require('../controllers/subcategoryController');
const { validate } = require('../middleware/validation');
const { body, param, query, validationResult } = require('express-validator');

// Create subcategory
router.post('/', 
  validate([
    body('name').notEmpty().trim(),
    body('category_id').isMongoId(),
    body('restaurant_id').isMongoId()
  ]),
  subcategoryController.createSubcategory
);

// Get subcategory by ID
router.get('/:id', 
  validate([param('id').isMongoId()]),
  subcategoryController.getSubcategory
);

// Get all subcategories (with pagination and filtering)
router.get('/', 
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('category_id').optional().isMongoId(),
    query('is_active').optional().isBoolean()
  ]),
  subcategoryController.getSubcategories
);

// Update subcategory
router.put('/:id', 
  validate([
    param('id').isMongoId(),
    body('name').optional().notEmpty().trim(),
    body('tax_applicable').optional().isBoolean(),
    body('tax_percentage').optional().isFloat({ min: 0, max: 100 })
  ]),
  subcategoryController.updateSubcategory
);

// Soft delete subcategory (deactivate)
router.delete('/:id', 
  validate([param('id').isMongoId()]),
  subcategoryController.deleteSubcategory
);

// Get items under subcategory
router.get('/:id/items', 
  validate([param('id').isMongoId()]),
  subcategoryController.getSubcategoryItems
);

// Get subcategory with inheritance details
router.get('/:id/inheritance', 
  validate([param('id').isMongoId()]),
  subcategoryController.getInheritanceDetails
);

module.exports = router;