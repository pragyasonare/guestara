// src/controllers/itemController.js
const mongoose = require('mongoose');
const Item = require('../models/Item');
const pricingService = require('../services/pricingService');
const taxService = require('../services/taxService');

class ItemController {
  /**
   * Create a new item
   */
  async createItem(req, res, next) {
    try {
      const itemData = req.body;
      
      // Validate either category or subcategory
      if (itemData.category_id && itemData.subcategory_id) {
        return res.status(400).json({
          error: 'Item cannot belong to both category and subcategory'
        });
      }
      
      if (!itemData.category_id && !itemData.subcategory_id) {
        return res.status(400).json({
          error: 'Item must belong to either category or subcategory'
        });
      }
      
      // Create item
      const item = new Item(itemData);
      await item.save();
      
      // Populate related fields
      const populatedItem = await Item.findById(item._id)
        .populate('category_id', 'name')
        .populate('subcategory_id', 'name')
        .populate('pricing_id');
      
      res.status(201).json({
        message: 'Item created successfully',
        data: populatedItem
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get item by ID
   */
  async getItem(req, res, next) {
    try {
      const { id } = req.params;
      
      const item = await Item.findById(id)
        .populate('category_id', 'name image description')
        .populate('subcategory_id', 'name image description')
        .populate('pricing_id')
        .populate('addons.addon_id')
        .populate('addon_groups');
      
      if (!item) {
        return res.status(404).json({ error: 'Item not found' });
      }
      
      res.json({ data: item });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get items with pagination, sorting, and filtering
   */
  async getItems(req, res, next) {
    try {
      const {
        page = 1,
        limit = 10,
        sort_by = 'name',
        sort_order = 'asc',
        category_id,
        subcategory_id,
        is_active,
        tax_applicable,
        min_price,
        max_price,
        search,
        restaurant_id
      } = req.query;
      
      const query = {};
      
      // Filter by restaurant
      if (restaurant_id) {
        query.restaurant_id = restaurant_id;
      }
      
      // Filter by category
      if (category_id) {
        query.category_id = category_id;
      }
      
      // Filter by subcategory
      if (subcategory_id) {
        query.subcategory_id = subcategory_id;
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
          { description: { $regex: search, $options: 'i' } },
          { tags: { $regex: search, $options: 'i' } }
        ];
      }
      
      // Price filtering would require joining with pricing models
      // This is simplified for now
      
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
      
      const [items, total] = await Promise.all([
        Item.find(query)
          .populate('category_id', 'name')
          .populate('subcategory_id', 'name')
          .sort(sort)
          .skip(skip)
          .limit(parseInt(limit))
          .lean(),
        Item.countDocuments(query)
      ]);
      
      res.json({
        data: items,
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
   * Update item
   */
  async updateItem(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      const item = await Item.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      )
        .populate('category_id', 'name')
        .populate('subcategory_id', 'name')
        .populate('pricing_id');
      
      if (!item) {
        return res.status(404).json({ error: 'Item not found' });
      }
      
      res.json({
        message: 'Item updated successfully',
        data: item
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Soft delete item (deactivate)
   */
  async deleteItem(req, res, next) {
    try {
      const { id } = req.params;
      
      const item = await Item.findByIdAndUpdate(
        id,
        { is_active: false },
        { new: true }
      );
      
      if (!item) {
        return res.status(404).json({ error: 'Item not found' });
      }
      
      res.json({
        message: 'Item deactivated successfully',
        data: item
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get price for item
   */
  async getItemPrice(req, res, next) {
    try {
      const { id } = req.params;
      const { units, requestTime, addons } = req.query;
      
      const options = {};
      
      if (units) {
        options.units = parseInt(units);
      }
      
      if (requestTime) {
        options.requestTime = new Date(requestTime);
      }
      
      if (addons) {
        try {
          options.addons = JSON.parse(addons);
        } catch (e) {
          return res.status(400).json({ error: 'Invalid addons format' });
        }
      }
      
      const priceDetails = await pricingService.getPrice(id, options);
      
      res.json({
        data: priceDetails
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Search items with advanced filtering
   */
  async searchItems(req, res, next) {
    try {
      const {
        q: searchText,
        category,
        min_price,
        max_price,
        is_bookable,
        has_addons,
        page = 1,
        limit = 10
      } = req.query;
      
      const query = { is_active: true };
      
      // Text search
      if (searchText) {
        query.$text = { $search: searchText };
      }
      
      // Category filter
      if (category) {
        query.$or = [
          { 'category_id.name': { $regex: category, $options: 'i' } },
          { 'subcategory_id.name': { $regex: category, $options: 'i' } }
        ];
      }
      
      // Bookable filter
      if (is_bookable !== undefined) {
        query.is_bookable = is_bookable === 'true';
      }
      
      // Addons filter
      if (has_addons === 'true') {
        query.$or = [
          { 'addons.0': { $exists: true } },
          { 'addon_groups.0': { $exists: true } }
        ];
      } else if (has_addons === 'false') {
        query.addons = { $size: 0 };
        query.addon_groups = { $size: 0 };
      }
      
      // Price filtering is complex due to different pricing types
      // This would require aggregation pipeline
      
      const skip = (parseInt(page) - 1) * parseInt(limit);
      
      const [items, total] = await Promise.all([
        Item.find(query)
          .populate('category_id', 'name')
          .populate('subcategory_id', 'name')
          .skip(skip)
          .limit(parseInt(limit))
          .lean(),
        Item.countDocuments(query)
      ]);
      
      res.json({
        data: items,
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
   * Get item availability
   */
  async getItemAvailability(req, res, next) {
    try {
      const { id } = req.params;
      const { date } = req.query;
      
      const bookingService = require('../services/bookingService');
      const availableSlots = await bookingService.getAvailableSlots(
        id,
        date || new Date()
      );
      
      res.json({
        data: {
          item_id: id,
          date: date || new Date().toISOString().split('T')[0],
          available_slots: availableSlots
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ItemController();