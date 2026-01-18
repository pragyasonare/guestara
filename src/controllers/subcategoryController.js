// src/controllers/subcategoryController.js
const mongoose = require('mongoose');
const Subcategory = require('../models/Subcategory');
const Item = require('../models/Item');
const Category = require('../models/Category');
const taxService = require('../services/taxService');
const { formatPagination } = require('../utils/helpers');

class SubcategoryController {
  /**
   * Create a new subcategory
   */
  async createSubcategory(req, res, next) {
    try {
      const subcategoryData = req.body;
      
      // Check if category exists
      const category = await Category.findById(subcategoryData.category_id);
      if (!category) {
        return res.status(404).json({ error: 'Category not found' });
      }
      
      // Check if subcategory with same name exists under same category
      const existingSubcategory = await Subcategory.findOne({
        name: subcategoryData.name,
        category_id: subcategoryData.category_id
      });
      
      if (existingSubcategory) {
        return res.status(400).json({
          error: 'Subcategory with this name already exists under this category'
        });
      }
      
      // Validate tax inheritance
      if (subcategoryData.tax_applicable === false && subcategoryData.tax_percentage > 0) {
        return res.status(400).json({
          error: 'Tax percentage must be 0 when tax is not applicable'
        });
      }
      
      // If tax not provided, inherit from category
      if (subcategoryData.tax_applicable === undefined || subcategoryData.tax_applicable === null) {
        subcategoryData.tax_applicable = null; // Will inherit from category
      }
      
      if (subcategoryData.tax_percentage === undefined || subcategoryData.tax_percentage === null) {
        subcategoryData.tax_percentage = null; // Will inherit from category
      }
      
      const subcategory = new Subcategory(subcategoryData);
      await subcategory.save();
      
      // Populate category details
      const populatedSubcategory = await Subcategory.findById(subcategory._id)
        .populate('category_id', 'name tax_applicable tax_percentage');
      
      res.status(201).json({
        message: 'Subcategory created successfully',
        data: populatedSubcategory
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get subcategory by ID
   */
  async getSubcategory(req, res, next) {
    try {
      const { id } = req.params;
      
      const subcategory = await Subcategory.findById(id)
        .populate('category_id', 'name description tax_applicable tax_percentage')
        .populate('items');
      
      if (!subcategory) {
        return res.status(404).json({ error: 'Subcategory not found' });
      }
      
      // Get effective tax details
      const effectiveTax = await subcategory.getEffectiveTax();
      
      res.json({
        data: {
          ...subcategory.toObject(),
          effective_tax: effectiveTax
        }
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get all subcategories with pagination and filtering
   */
  async getSubcategories(req, res, next) {
    try {
      const {
        page = 1,
        limit = 10,
        sort_by = 'name',
        sort_order = 'asc',
        category_id,
        is_active,
        restaurant_id,
        search
      } = req.query;
      
      const query = {};
      
      // Filter by restaurant (via category)
      if (restaurant_id) {
        // Get categories for this restaurant first
        const categories = await Category.find({ restaurant_id }).select('_id');
        const categoryIds = categories.map(cat => cat._id);
        query.category_id = { $in: categoryIds };
      }
      
      // Filter by category
      if (category_id) {
        query.category_id = category_id;
      }
      
      // Filter by active status
      if (is_active !== undefined) {
        query.is_active = is_active === 'true';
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
      
      const [subcategories, total] = await Promise.all([
        Subcategory.find(query)
          .populate('category_id', 'name is_active')
          .sort(sort)
          .skip(skip)
          .limit(parseInt(limit))
          .lean(),
        Subcategory.countDocuments(query)
      ]);
      
      // Add effective tax to each subcategory
      const subcategoriesWithTax = await Promise.all(
        subcategories.map(async (subcat) => {
          const subcategoryDoc = new Subcategory(subcat);
          const effectiveTax = await subcategoryDoc.getEffectiveTax();
          return {
            ...subcat,
            effective_tax: effectiveTax
          };
        })
      );
      
      res.json({
        data: subcategoriesWithTax,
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
   * Update subcategory
   */
  async updateSubcategory(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      // Check if subcategory exists
      const existingSubcategory = await Subcategory.findById(id);
      if (!existingSubcategory) {
        return res.status(404).json({ error: 'Subcategory not found' });
      }
      
      // Check for duplicate name if name is being updated
      if (updateData.name && updateData.name !== existingSubcategory.name) {
        const duplicate = await Subcategory.findOne({
          name: updateData.name,
          category_id: existingSubcategory.category_id,
          _id: { $ne: id }
        });
        
        if (duplicate) {
          return res.status(400).json({
            error: 'Subcategory with this name already exists under this category'
          });
        }
      }
      
      // Check if updating tax, then update inheritance
      let updateTaxInheritance = false;
      
      if (updateData.tax_applicable !== undefined || updateData.tax_percentage !== undefined) {
        updateTaxInheritance = true;
      }
      
      const subcategory = await Subcategory.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      ).populate('category_id', 'name tax_applicable tax_percentage');
      
      // Update tax inheritance if tax changed
      if (updateTaxInheritance) {
        await taxService.updateTaxInheritance('subcategory', id);
      }
      
      // Get effective tax
      const effectiveTax = await subcategory.getEffectiveTax();
      
      res.json({
        message: 'Subcategory updated successfully',
        data: {
          ...subcategory.toObject(),
          effective_tax: effectiveTax
        }
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Soft delete subcategory (deactivate)
   */
  async deleteSubcategory(req, res, next) {
    try {
      const { id } = req.params;
      
      const subcategory = await Subcategory.findByIdAndUpdate(
        id,
        { is_active: false },
        { new: true }
      ).populate('category_id', 'name');
      
      if (!subcategory) {
        return res.status(404).json({ error: 'Subcategory not found' });
      }
      
      res.json({
        message: 'Subcategory deactivated successfully',
        data: subcategory
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get items under subcategory
   */
  async getSubcategoryItems(req, res, next) {
    try {
      const { id } = req.params;
      const {
        page = 1,
        limit = 10,
        is_active,
        search,
        min_price,
        max_price
      } = req.query;
      
      // Check if subcategory exists
      const subcategory = await Subcategory.findById(id);
      if (!subcategory) {
        return res.status(404).json({ error: 'Subcategory not found' });
      }
      
      const query = { subcategory_id: id };
      
      // Filter by active status
      if (is_active !== undefined) {
        query.is_active = is_active === 'true';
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
      
      const [items, total] = await Promise.all([
        Item.find(query)
          .populate('pricing_id')
          .populate('addons.addon_id')
          .sort({ name: 1 })
          .skip(skip)
          .limit(parseInt(limit))
          .lean(),
        Item.countDocuments(query)
      ]);
      
      // Add effective tax to each item
      const itemsWithTax = await Promise.all(
        items.map(async (itemData) => {
          const item = new Item(itemData);
          const effectiveTax = await item.getEffectiveTax();
          return {
            ...itemData,
            effective_tax: effectiveTax
          };
        })
      );
      
      res.json({
        data: itemsWithTax,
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
   * Get inheritance details for subcategory
   */
  async getInheritanceDetails(req, res, next) {
    try {
      const { id } = req.params;
      
      const subcategory = await Subcategory.findById(id)
        .populate('category_id', 'name tax_applicable tax_percentage');
      
      if (!subcategory) {
        return res.status(404).json({ error: 'Subcategory not found' });
      }
      
      // Get effective tax
      const effectiveTax = await subcategory.getEffectiveTax();
      
      // Get items that inherit tax from this subcategory
      const inheritingItems = await Item.find({
        subcategory_id: id,
        tax_applicable: null,
        tax_percentage: null
      }).select('name description is_active');
      
      res.json({
        data: {
          subcategory: {
            _id: subcategory._id,
            name: subcategory.name,
            tax_applicable: subcategory.tax_applicable,
            tax_percentage: subcategory.tax_percentage,
            is_active: subcategory.is_active
          },
          parent_category: {
            _id: subcategory.category_id._id,
            name: subcategory.category_id.name,
            tax_applicable: subcategory.category_id.tax_applicable,
            tax_percentage: subcategory.category_id.tax_percentage
          },
          effective_tax: effectiveTax,
          inheritance_chain: effectiveTax.source === 'category' ? 
            ['category'] : ['subcategory'],
          inheriting_items: inheritingItems,
          total_inheriting_items: inheritingItems.length
        }
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get subcategories by category ID
   */
  async getSubcategoriesByCategory(req, res, next) {
    try {
      const { category_id } = req.params;
      const { is_active = true } = req.query;
      
      // Check if category exists
      const category = await Category.findById(category_id);
      if (!category) {
        return res.status(404).json({ error: 'Category not found' });
      }
      
      const query = { category_id, is_active: is_active === 'true' };
      
      const subcategories = await Subcategory.find(query)
        .populate('category_id', 'name')
        .sort({ name: 1 })
        .lean();
      
      // Add effective tax to each subcategory
      const subcategoriesWithTax = await Promise.all(
        subcategories.map(async (subcat) => {
          const subcategoryDoc = new Subcategory(subcat);
          const effectiveTax = await subcategoryDoc.getEffectiveTax();
          return {
            ...subcat,
            effective_tax: effectiveTax
          };
        })
      );
      
      res.json({
        data: subcategoriesWithTax,
        category: {
          _id: category._id,
          name: category.name,
          is_active: category.is_active
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new SubcategoryController();