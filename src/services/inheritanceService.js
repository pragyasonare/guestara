// src/services/inheritanceService.js
const mongoose = require('mongoose');
const Category = require('../models/Category');
const Subcategory = require('../models/Subcategory');
const Item = require('../models/Item');

class InheritanceService {
  /**
   * Update tax inheritance for all dependent entities when parent tax changes
   */
  async updateTaxInheritance(parentType, parentId) {
    try {
      switch (parentType) {
        case 'category':
          return await this.updateCategoryTaxInheritance(parentId);
        case 'subcategory':
          return await this.updateSubcategoryTaxInheritance(parentId);
        default:
          throw new Error(`Invalid parent type: ${parentType}`);
      }
    } catch (error) {
      console.error('Error updating tax inheritance:', error);
      throw error;
    }
  }
  
  /**
   * Update tax inheritance for category and all its dependents
   */
  async updateCategoryTaxInheritance(categoryId) {
    const category = await Category.findById(categoryId);
    if (!category) {
      throw new Error('Category not found');
    }
    
    const updates = [];
    
    // Update subcategories that inherit tax
    const subcategories = await Subcategory.find({
      category_id: categoryId,
      $or: [
        { tax_applicable: null },
        { tax_percentage: null }
      ]
    });
    
    for (const subcategory of subcategories) {
      // Recalculate effective tax for subcategory
      const effectiveTax = await subcategory.getEffectiveTax();
      
      // Update subcategory's display fields for better query performance
      const update = Subcategory.findByIdAndUpdate(
        subcategory._id,
        {
          $set: {
            tax_applicable: effectiveTax.tax_applicable,
            tax_percentage: effectiveTax.tax_percentage,
            updatedAt: new Date()
          }
        },
        { new: true }
      );
      updates.push(update);
      
      // Update items under this subcategory that inherit tax
      await this.updateItemsBySubcategory(subcategory._id, effectiveTax);
    }
    
    // Update items directly under category that inherit tax
    await this.updateItemsByCategory(categoryId, {
      tax_applicable: category.tax_applicable,
      tax_percentage: category.tax_percentage
    });
    
    // Execute all updates
    await Promise.all(updates);
    
    return {
      category_id: categoryId,
      updated_subcategories: subcategories.length,
      tax_details: {
        applicable: category.tax_applicable,
        percentage: category.tax_percentage
      }
    };
  }
  
  /**
   * Update tax inheritance for subcategory and all its items
   */
  async updateSubcategoryTaxInheritance(subcategoryId) {
    const subcategory = await Subcategory.findById(subcategoryId);
    if (!subcategory) {
      throw new Error('Subcategory not found');
    }
    
    // Get effective tax for subcategory
    const effectiveTax = await subcategory.getEffectiveTax();
    
    // Update subcategory's display fields
    await Subcategory.findByIdAndUpdate(
      subcategoryId,
      {
        $set: {
          tax_applicable: effectiveTax.tax_applicable,
          tax_percentage: effectiveTax.tax_percentage,
          updatedAt: new Date()
        }
      }
    );
    
    // Update items under this subcategory that inherit tax
    await this.updateItemsBySubcategory(subcategoryId, effectiveTax);
    
    return {
      subcategory_id: subcategoryId,
      effective_tax: effectiveTax,
      inheritance_source: effectiveTax.source
    };
  }
  
  /**
   * Update items under a subcategory that inherit tax
   */
  async updateItemsBySubcategory(subcategoryId, subcategoryTax) {
    const items = await Item.find({
      subcategory_id: subcategoryId,
      $or: [
        { tax_applicable: null },
        { tax_percentage: null }
      ]
    });
    
    const updates = items.map(item => {
      // Determine inheritance chain
      let inheritanceChain;
      if (subcategoryTax.source === 'subcategory') {
        inheritanceChain = {
          source: 'subcategory',
          subcategory_id: subcategoryId
        };
      } else {
        inheritanceChain = {
          source: 'category',
          category_id: subcategoryTax.category_id,
          subcategory_id: subcategoryId
        };
      }
      
      return Item.findByIdAndUpdate(
        item._id,
        {
          $set: {
            tax_applicable: subcategoryTax.tax_applicable,
            tax_percentage: subcategoryTax.tax_percentage,
            tax_inheritance_chain: inheritanceChain,
            updatedAt: new Date()
          }
        },
        { new: true }
      );
    });
    
    await Promise.all(updates);
    
    return {
      subcategory_id: subcategoryId,
      updated_items: items.length,
      tax_details: subcategoryTax
    };
  }
  
  /**
   * Update items directly under a category that inherit tax
   */
  async updateItemsByCategory(categoryId, categoryTax) {
    const items = await Item.find({
      category_id: categoryId,
      $or: [
        { tax_applicable: null },
        { tax_percentage: null }
      ]
    });
    
    const updates = items.map(item => {
      const inheritanceChain = {
        source: 'category',
        category_id: categoryId
      };
      
      return Item.findByIdAndUpdate(
        item._id,
        {
          $set: {
            tax_applicable: categoryTax.tax_applicable,
            tax_percentage: categoryTax.tax_percentage,
            tax_inheritance_chain: inheritanceChain,
            updatedAt: new Date()
          }
        },
        { new: true }
      );
    });
    
    await Promise.all(updates);
    
    return {
      category_id: categoryId,
      updated_items: items.length,
      tax_details: categoryTax
    };
  }
  
  /**
   * Get inheritance tree for debugging
   */
  async getInheritanceTree(entityType, entityId) {
    let tree = {};
    
    switch (entityType) {
      case 'category':
        const category = await Category.findById(entityId)
          .populate('subcategories')
          .populate('items');
        
        if (!category) {
          throw new Error('Category not found');
        }
        
        tree = {
          category: {
            _id: category._id,
            name: category.name,
            tax_applicable: category.tax_applicable,
            tax_percentage: category.tax_percentage,
            is_active: category.is_active
          },
          subcategories: [],
          items: []
        };
        
        // Process subcategories
        for (const subcat of category.subcategories) {
          const effectiveTax = await subcat.getEffectiveTax();
          tree.subcategories.push({
            _id: subcat._id,
            name: subcat.name,
            own_tax_applicable: subcat.tax_applicable,
            own_tax_percentage: subcat.tax_percentage,
            effective_tax: effectiveTax,
            is_active: subcat.is_active
          });
        }
        
        // Process direct items
        for (const item of category.items) {
          const effectiveTax = await item.getEffectiveTax();
          tree.items.push({
            _id: item._id,
            name: item.name,
            own_tax_applicable: item.tax_applicable,
            own_tax_percentage: item.tax_percentage,
            effective_tax: effectiveTax,
            inheritance_chain: item.tax_inheritance_chain,
            is_active: item.is_active
          });
        }
        break;
        
      case 'subcategory':
        const subcategory = await Subcategory.findById(entityId)
          .populate('category_id')
          .populate('items');
        
        if (!subcategory) {
          throw new Error('Subcategory not found');
        }
        
        const subEffectiveTax = await subcategory.getEffectiveTax();
        
        tree = {
          subcategory: {
            _id: subcategory._id,
            name: subcategory.name,
            own_tax_applicable: subcategory.tax_applicable,
            own_tax_percentage: subcategory.tax_percentage,
            effective_tax: subEffectiveTax,
            is_active: subcategory.is_active
          },
          parent_category: {
            _id: subcategory.category_id._id,
            name: subcategory.category_id.name,
            tax_applicable: subcategory.category_id.tax_applicable,
            tax_percentage: subcategory.category_id.tax_percentage,
            is_active: subcategory.category_id.is_active
          },
          items: []
        };
        
        // Process items
        for (const item of subcategory.items) {
          const effectiveTax = await item.getEffectiveTax();
          tree.items.push({
            _id: item._id,
            name: item.name,
            own_tax_applicable: item.tax_applicable,
            own_tax_percentage: item.tax_percentage,
            effective_tax: effectiveTax,
            inheritance_chain: item.tax_inheritance_chain,
            is_active: item.is_active
          });
        }
        break;
        
      default:
        throw new Error(`Invalid entity type: ${entityType}`);
    }
    
    return tree;
  }
  
  /**
   * Bulk update inheritance after data migration or batch changes
   */
  async bulkUpdateInheritance(restaurantId) {
    // Find all categories for restaurant
    const categories = await Category.find({ restaurant_id: restaurantId });
    
    const results = [];
    
    for (const category of categories) {
      // Update category inheritance
      const categoryResult = await this.updateCategoryTaxInheritance(category._id);
      results.push(categoryResult);
      
      // Update subcategories
      const subcategories = await Subcategory.find({ category_id: category._id });
      for (const subcategory of subcategories) {
        const subcategoryResult = await this.updateSubcategoryTaxInheritance(subcategory._id);
        results.push(subcategoryResult);
      }
    }
    
    return {
      restaurant_id: restaurantId,
      total_operations: results.length,
      results: results
    };
  }
  
  /**
   * Validate inheritance consistency
   */
  async validateInheritanceConsistency(restaurantId) {
    const issues = [];
    
    // Check all items
    const items = await Item.find({ restaurant_id: restaurantId })
      .populate('category_id', 'name tax_applicable tax_percentage')
      .populate('subcategory_id', 'name tax_applicable tax_percentage');
    
    for (const item of items) {
      const effectiveTax = await item.getEffectiveTax();
      
      // Check if stored tax matches calculated tax
      if (item.tax_applicable !== null && item.tax_applicable !== effectiveTax.tax_applicable) {
        issues.push({
          type: 'item_tax_mismatch',
          entity_type: 'item',
          entity_id: item._id,
          entity_name: item.name,
          stored_tax_applicable: item.tax_applicable,
          calculated_tax_applicable: effectiveTax.tax_applicable,
          source: effectiveTax.source
        });
      }
      
      if (item.tax_percentage !== null && 
          Math.abs(item.tax_percentage - effectiveTax.tax_percentage) > 0.01) {
        issues.push({
          type: 'item_percentage_mismatch',
          entity_type: 'item',
          entity_id: item._id,
          entity_name: item.name,
          stored_tax_percentage: item.tax_percentage,
          calculated_tax_percentage: effectiveTax.tax_percentage,
          source: effectiveTax.source
        });
      }
      
      // Check inheritance chain
      if (item.tax_inheritance_chain) {
        const expectedSource = effectiveTax.source;
        if (item.tax_inheritance_chain.source !== expectedSource) {
          issues.push({
            type: 'inheritance_chain_mismatch',
            entity_type: 'item',
            entity_id: item._id,
            entity_name: item.name,
            stored_source: item.tax_inheritance_chain.source,
            calculated_source: expectedSource
          });
        }
      }
    }
    
    return {
      restaurant_id: restaurantId,
      total_items_checked: items.length,
      issues_found: issues.length,
      issues: issues
    };
  }
}

module.exports = new InheritanceService();