// src/services/pricingService.js
const mongoose = require('mongoose');
const StaticPricing = require('../models/Pricing/StaticPricing');
const TieredPricing = require('../models/Pricing/TieredPricing');
const ComplimentaryPricing = require('../models/Pricing/ComplimentaryPricing');
const DiscountedPricing = require('../models/Pricing/DiscountedPricing');
const DynamicPricing = require('../models/Pricing/DynamicPricing');

class PricingService {
  /**
   * Get price for an item based on its pricing type
   */
  async getPrice(itemId, options = {}) {
    const Item = mongoose.model('Item');
    const item = await Item.findById(itemId).populate('pricing');
    
    if (!item) {
      throw new Error('Item not found');
    }
    
    if (!item.is_active) {
      throw new Error('Item is not active');
    }
    
    let basePrice = 0;
    let pricingDetails = {
      type: item.pricing_type,
      name: item.pricing.name,
      description: item.pricing.description
    };
    
    // Calculate base price based on pricing type
    // switch (item.pricing_type) {
    //   case 'StaticPricing':
    //     basePrice = await this.getStaticPrice(item.pricing_id);
    //     pricingDetails.base_price = basePrice;
    //     break;
        
    //   case 'TieredPricing':
    //     if (!options.units) {
    //       throw new Error('Units required for tiered pricing');
    //     }
    //     basePrice = await this.getTieredPrice(item.pricing_id, options.units);
    //     pricingDetails.base_price = basePrice;
    //     pricingDetails.units = options.units;
    //     pricingDetails.applied_tier = await this.getAppliedTier(item.pricing_id, options.units);
    //     break;

    switch (item.pricing_type) {
  case 'static':
    basePrice = await this.getStaticPrice(item.pricing_id);
    break;
    
  case 'tiered':
    if (!options.units) {
      throw new Error('Units required for tiered pricing');
    }
    basePrice = await this.getTieredPrice(item.pricing_id, options.units);
    break;
        
      case 'complimentary':
        basePrice = await this.getComplimentaryPrice(item.pricing_id);
        pricingDetails.base_price = basePrice;
        pricingDetails.complimentary = true;
        break;
        
      case 'discounted':
        basePrice = await this.getDiscountedPrice(item.pricing_id);
        pricingDetails.base_price = basePrice;
        pricingDetails.discount_details = await this.getDiscountDetails(item.pricing_id);
        break;
        
      case 'dynamic':
        const requestTime = options.requestTime || new Date();
        basePrice = await this.getDynamicPrice(item.pricing_id, requestTime);
        pricingDetails.base_price = basePrice;
        pricingDetails.request_time = requestTime;
        pricingDetails.time_window = await this.getTimeWindow(item.pricing_id, requestTime);
        break;
        
      default:
        throw new Error('Unsupported pricing type');
    }
    
    // Calculate addons if provided
    let addonTotal = 0;
    let addonDetails = [];
    
    if (options.addons && Array.isArray(options.addons)) {
      const addonResult = await this.calculateAddons(itemId, options.addons);
      addonTotal = addonResult.total;
      addonDetails = addonResult.details;
    }
    
    // Get tax
    const taxService = require('./taxService');
    const taxInfo = await taxService.calculateTax(item, basePrice + addonTotal);
    
    const total = basePrice + addonTotal + taxInfo.amount;
    
    return {
      item: {
        id: item._id,
        name: item.name,
        description: item.description
      },
      pricing: pricingDetails,
      base_price: parseFloat(basePrice.toFixed(2)),
      addons: {
        total: parseFloat(addonTotal.toFixed(2)),
        details: addonDetails
      },
      tax: {
        applicable: taxInfo.applicable,
        percentage: taxInfo.percentage,
        amount: taxInfo.amount,
        source: taxInfo.source
      },
      grand_total: parseFloat(total.toFixed(2)),
      currency: item.pricing?.currency || 'INR'
    };
  }
  
  /**
   * Get static price
   */
  async getStaticPrice(pricingId) {
    const pricing = await StaticPricing.findById(pricingId);
    if (!pricing) {
      throw new Error('Static pricing not found');
    }
    return pricing.price;
  }
  
  /**
   * Get tiered price
   */
  async getTieredPrice(pricingId, units) {
    const pricing = await TieredPricing.findById(pricingId);
    if (!pricing) {
      throw new Error('Tiered pricing not found');
    }
    return pricing.getPriceForUnits(units);
  }
  
  /**
   * Get applied tier for tiered pricing
   */
  async getAppliedTier(pricingId, units) {
    const pricing = await TieredPricing.findById(pricingId);
    if (!pricing) {
      return null;
    }
    
    const tier = pricing.tiers.find(t => 
      units >= t.min_units && (t.max_units === null || units <= t.max_units)
    );
    
    return tier ? {
      min_units: tier.min_units,
      max_units: tier.max_units,
      unit_type: tier.unit_type,
      price: tier.price
    } : {
      type: 'default',
      price: pricing.default_price
    };
  }
  
  /**
   * Get complimentary price (always 0)
   */
  async getComplimentaryPrice(pricingId) {
    const pricing = await ComplimentaryPricing.findById(pricingId);
    if (!pricing) {
      throw new Error('Complimentary pricing not found');
    }
    return pricing.price; // Should always be 0
  }
  
  /**
   * Get discounted price
   */
  async getDiscountedPrice(pricingId) {
    const pricing = await DiscountedPricing.findById(pricingId);
    if (!pricing) {
      throw new Error('Discounted pricing not found');
    }
    
    if (!pricing.isValid()) {
      // If discount is expired, return base price
      return pricing.base_price;
    }
    
    return pricing.final_price;
  }
  
  /**
   * Get discount details
   */
  async getDiscountDetails(pricingId) {
    const pricing = await DiscountedPricing.findById(pricingId);
    if (!pricing) {
      return null;
    }
    
    const isValid = pricing.isValid();
    const finalPrice = pricing.final_price;
    const discountAmount = pricing.base_price - finalPrice;
    
    return {
      base_price: pricing.base_price,
      discount_type: pricing.discount_type,
      discount_value: pricing.discount_value,
      max_discount: pricing.max_discount,
      discount_amount: discountAmount,
      final_price: finalPrice,
      is_valid: isValid,
      valid_from: pricing.valid_from,
      valid_until: pricing.valid_until
    };
  }
  
  /**
   * Get dynamic price
   */
  async getDynamicPrice(pricingId, requestTime) {
    const pricing = await DynamicPricing.findById(pricingId);
    if (!pricing) {
      throw new Error('Dynamic pricing not found');
    }
    
    const price = pricing.getPriceForTime(requestTime);
    if (price === null) {
      throw new Error('Item not available at requested time');
    }
    
    return price;
  }
  
  /**
   * Get time window for dynamic pricing
   */
  async getTimeWindow(pricingId, requestTime) {
    const pricing = await DynamicPricing.findById(pricingId);
    if (!pricing) {
      return null;
    }
    
    const date = new Date(requestTime);
    const dayOfWeek = date.getDay();
    const timeStr = date.toTimeString().slice(0, 5);
    
    const window = pricing.time_windows.find(w => 
      w.day_of_week === dayOfWeek && 
      timeStr >= w.start_time && 
      timeStr <= w.end_time
    );
    
    return window ? {
      day_of_week: window.day_of_week,
      start_time: window.start_time,
      end_time: window.end_time,
      price: window.price,
      is_available: window.is_available
    } : null;
  }
  
  /**
   * Calculate addons total
   */
  async calculateAddons(itemId, selectedAddons) {
    const Addon = mongoose.model('Addon');
    const item = await mongoose.model('Item').findById(itemId);
    
    let total = 0;
    const details = [];
    
    for (const selected of selectedAddons) {
      const addon = await Addon.findById(selected.addon_id);
      
      if (!addon) {
        throw new Error(`Addon ${selected.addon_id} not found`);
      }
      
      if (!addon.is_active) {
        throw new Error(`Addon ${addon.name} is not active`);
      }
      
      // Validate quantity
      const quantity = selected.quantity || 1;
      if (addon.max_quantity && quantity > addon.max_quantity) {
        throw new Error(`Quantity exceeds maximum for addon ${addon.name}`);
      }
      
      const addonTotal = addon.price * quantity;
      total += addonTotal;
      
      details.push({
        addon_id: addon._id,
        name: addon.name,
        price_per_unit: addon.price,
        quantity: quantity,
        total: addonTotal
      });
    }
    
    return {
      total: parseFloat(total.toFixed(2)),
      details: details
    };
  }
}

module.exports = new PricingService();