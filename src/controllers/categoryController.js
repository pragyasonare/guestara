// src/controllers/categoryController.js
const mongoose = require('mongoose');
const Category = require('../models/Category');
const taxService = require('../services/taxService');

class CategoryController {
  /**
   * Create a new category
   */
  async createCategory(req, res, next) {
    try {
      const categoryData = req.body;
      
      // Check if category with same name exists for restaurant
      const existingCategory = await Category.findOne({
        name: categoryData.name,
        restaurant_id: categoryData.restaurant_id
      });
      
      if (existingCategory) {
        return res.status(400).json({
          error: 'Category with this name already exists for this restaurant'
        });
      }
      
      // Validate tax fields
      if (categoryData.tax_applicable && !categoryData.tax_percentage) {
        return res.status(400).json({
          error: 'Tax percentage is required when tax is applicable'
        });
      }
      
      const category = new Category(categoryData);
      await category.save();
      
      res.status(201).json({
        message: 'Category created successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get category by ID
   */
  async getCategory(req, res, next) {
    try {
      const { id } = req.params;
      
      const category = await Category.findById(id)
        .populate('subcategories')
        .populate('items');
      
      if (!category) {
        return res.status(404).json({ error: 'Category not found' });
      }
      
      res.json({ data: category });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get categories with pagination and filtering
   */
  async getCategories(req, res, next) {
    try {
      const {
        page = 1,
        limit = 10,
        sort_by = 'name',
        sort_order = 'asc',
        is_active,
        tax_applicable,
        restaurant_id,
        search
      } = req.query;
      
      const query = {};
      
      // Filter by restaurant
      if (restaurant_id) {
        query.restaurant_id = restaurant_id;
      }
      
      // Filter by active status
      if (is_active !== undefined) {
        query.is_active = is_active === 'true';
      }
      
      // Filter by tax applicable
      if (tax_applicable !== undefined) {
        query.tax_applicable = tax_applicable === 'true';
      }
      
      // Search
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ];
      }
      
      // Pagination
      const skip = (parseInt(page) - 1) * parseInt(limit);
      
      // Sorting
      const sort = {};
      const validSortFields = ['name', 'createdAt', 'updatedAt'];
      if (validSortFields.includes(sort_by)) {
        sort[sort_by] = sort_order === 'desc' ? -1 : 1;
      } else {
        sort.name = 1;
      }
      
      const [categories, total] = await Promise.all([
        Category.find(query)
          .sort(sort)
          .skip(skip)
          .limit(parseInt(limit))
          .lean(),
        Category.countDocuments(query)
      ]);
      
      res.json({
        data: categories,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Update category
   */
  async updateCategory(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      // Check if updating tax, then update inheritance
      const oldCategory = await Category.findById(id);
      let updateTaxInheritance = false;
      
      if (oldCategory && (
        (updateData.tax_applicable !== undefined && 
         updateData.tax_applicable !== oldCategory.tax_applicable) ||
        (updateData.tax_percentage !== undefined && 
         updateData.tax_percentage !== oldCategory.tax_percentage)
      )) {
        updateTaxInheritance = true;
      }
      
      const category = await Category.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      );
      
      if (!category) {
        return res.status(404).json({ error: 'Category not found' });
      }
      
      // Update tax inheritance if tax changed
      if (updateTaxInheritance) {
        await taxService.updateTaxInheritance('category', id);
      }
      
      res.json({
        message: 'Category updated successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Soft delete category (deactivate)
   */
  async deleteCategory(req, res, next) {
    try {
      const { id } = req.params;
      
      const category = await Category.findByIdAndUpdate(
        id,
        { is_active: false },
        { new: true }
      );
      
      if (!category) {
        return res.status(404).json({ error: 'Category not found' });
      }
      
      res.json({
        message: 'Category deactivated successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get category with all items and subcategories
   */
  async getCategoryTree(req, res, next) {
    try {
      const { id } = req.params;
      
      const category = await Category.findById(id)
        .populate({
          path: 'subcategories',
          match: { is_active: true },
          populate: {
            path: 'items',
            match: { is_active: true },
            populate: 'pricing_id'
          }
        })
        .populate({
          path: 'items',
          match: { is_active: true },
          populate: 'pricing_id'
        });
      
      if (!category) {
        return res.status(404).json({ error: 'Category not found' });
      }
      
      res.json({ data: category });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CategoryController();