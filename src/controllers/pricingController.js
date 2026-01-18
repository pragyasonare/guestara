// src/controllers/pricingController.js
const pricingService = require('../services/pricingService');
const StaticPricing = require('../models/Pricing/StaticPricing');
const TieredPricing = require('../models/Pricing/TieredPricing');
const DiscountedPricing = require('../models/Pricing/DiscountedPricing');
const DynamicPricing = require('../models/Pricing/DynamicPricing');
const ComplimentaryPricing = require('../models/Pricing/ComplimentaryPricing');

class PricingController {
  /**
   * Create static pricing
   */
  async createStaticPricing(req, res, next) {
    try {
      const { price, ...pricingData } = req.body;
      
      const pricing = new StaticPricing({
        ...pricingData,
        price: parseFloat(price),
        pricing_type: 'static'
      });
      
      await pricing.save();
      
      res.status(201).json({
        message: 'Static pricing created successfully',
        data: pricing
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Create tiered pricing
   */
  async createTieredPricing(req, res, next) {
    try {
      const { tiers, default_price, ...pricingData } = req.body;
      
      const pricing = new TieredPricing({
        ...pricingData,
        tiers: tiers.map(tier => ({
          ...tier,
          min_units: parseFloat(tier.min_units),
          max_units: tier.max_units ? parseFloat(tier.max_units) : null,
          price: parseFloat(tier.price)
        })),
        default_price: parseFloat(default_price),
        pricing_type: 'tiered'
      });
      
      await pricing.save();
      
      res.status(201).json({
        message: 'Tiered pricing created successfully',
        data: pricing
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Create discounted pricing
   */
  async createDiscountedPricing(req, res, next) {
    try {
      const { base_price, discount_type, discount_value, ...pricingData } = req.body;
      
      // Validate discount
      if (discount_type === 'percentage' && discount_value > 100) {
        return res.status(400).json({
          error: 'Percentage discount cannot exceed 100%'
        });
      }
      
      if (discount_type === 'fixed' && discount_value > base_price) {
        return res.status(400).json({
          error: 'Fixed discount cannot exceed base price'
        });
      }
      
      const pricing = new DiscountedPricing({
        ...pricingData,
        base_price: parseFloat(base_price),
        discount_type,
        discount_value: parseFloat(discount_value),
        pricing_type: 'discounted'
      });
      
      await pricing.save();
      
      res.status(201).json({
        message: 'Discounted pricing created successfully',
        data: pricing
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Create dynamic pricing
   */
  async createDynamicPricing(req, res, next) {
    try {
      const { time_windows, default_price, ...pricingData } = req.body;
      
      const pricing = new DynamicPricing({
        ...pricingData,
        time_windows: time_windows.map(window => ({
          ...window,
          price: parseFloat(window.price)
        })),
        default_price: parseFloat(default_price),
        pricing_type: 'dynamic'
      });
      
      await pricing.save();
      
      res.status(201).json({
        message: 'Dynamic pricing created successfully',
        data: pricing
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Create complimentary pricing
   */
  async createComplimentaryPricing(req, res, next) {
    try {
      const { complimentary_reason, ...pricingData } = req.body;
      
      const pricing = new ComplimentaryPricing({
        ...pricingData,
        price: 0, // Always 0 for complimentary
        complimentary_reason: complimentary_reason || 'Complimentary item',
        pricing_type: 'complimentary'
      });
      
      await pricing.save();
      
      res.status(201).json({
        message: 'Complimentary pricing created successfully',
        data: pricing
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Calculate price for an item
   */
  async calculatePrice(req, res, next) {
    try {
      const { item_id } = req.params;
      const { units, request_time, addons } = req.body;
      
      const options = {};
      
      if (units) {
        options.units = parseInt(units);
      }
      
      if (request_time) {
        options.requestTime = new Date(request_time);
      }
      
      if (addons) {
        options.addons = addons;
      }
      
      const priceDetails = await pricingService.getPrice(item_id, options);
      
      res.json({
        data: priceDetails
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get pricing by type and ID
   */
  async getPricing(req, res, next) {
    try {
      const { type, id } = req.params;
      
      let PricingModel;
      switch (type) {
        case 'static':
          PricingModel = StaticPricing;
          break;
        case 'tiered':
          PricingModel = TieredPricing;
          break;
        case 'discounted':
          PricingModel = DiscountedPricing;
          break;
        case 'dynamic':
          PricingModel = DynamicPricing;
          break;
        case 'complimentary':
          PricingModel = ComplimentaryPricing;
          break;
        default:
          return res.status(400).json({ error: 'Invalid pricing type' });
      }
      
      const pricing = await PricingModel.findById(id);
      if (!pricing) {
        return res.status(404).json({ error: 'Pricing not found' });
      }
      
      res.json({ data: pricing });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PricingController();