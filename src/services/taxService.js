// src/services/taxService.js
class TaxService {
  /**
   * Calculate tax for an item
   */
  async calculateTax(item, basePrice) {
    const taxInfo = await item.getEffectiveTax();
    
    if (!taxInfo.tax_applicable) {
      return {
        applicable: false,
        percentage: 0,
        amount: 0,
        source: taxInfo.source
      };
    }
    
    const taxAmount = (basePrice * taxInfo.tax_percentage) / 100;
    
    return {
      applicable: true,
      percentage: taxInfo.tax_percentage,
      amount: parseFloat(taxAmount.toFixed(2)),
      source: taxInfo.source
    };
  }
  
  /**
   * Update tax inheritance for all items when parent tax changes
   */
  async updateTaxInheritance(parentType, parentId) {
    const mongoose = require('mongoose');
    
    if (parentType === 'category') {
      // Update items directly under category
      await mongoose.model('Item').updateMany(
        { category_id: parentId, tax_applicable: null },
        { $set: { tax_inheritance_chain: null } }
      );
      
      // Update subcategories under this category
      const subcategories = await mongoose.model('Subcategory').find({ 
        category_id: parentId 
      });
      
      for (const subcat of subcategories) {
        // Update subcategory's effective tax
        subcat.markModified('tax_applicable');
        subcat.markModified('tax_percentage');
        await subcat.save();
        
        // Update items under subcategory
        await mongoose.model('Item').updateMany(
          { subcategory_id: subcat._id, tax_applicable: null },
          { $set: { tax_inheritance_chain: null } }
        );
      }
      
    } else if (parentType === 'subcategory') {
      // Update items under subcategory
      await mongoose.model('Item').updateMany(
        { subcategory_id: parentId, tax_applicable: null },
        { $set: { tax_inheritance_chain: null } }
      );
    }
  }
  
  /**
   * Get tax breakdown for display
   */
  getTaxBreakdown(basePrice, taxPercentage) {
    const taxAmount = (basePrice * taxPercentage) / 100;
    const total = basePrice + taxAmount;
    
    return {
      base_price: parseFloat(basePrice.toFixed(2)),
      tax_percentage: taxPercentage,
      tax_amount: parseFloat(taxAmount.toFixed(2)),
      total: parseFloat(total.toFixed(2))
    };
  }
}

module.exports = new TaxService();