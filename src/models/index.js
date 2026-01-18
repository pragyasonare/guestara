// src/models/index.js
module.exports = {
  // Load all models
  Category: require('./Category'),
  Item: require('./Item'),
  Subcategory: require('./Subcategory'),
  Booking: require('./Booking'),
  Addon: require('./Addon'),
  AddonGroup: require('./AddonGroup'),
  // Pricing models
  StaticPricing: require('./Pricing/StaticPricing'),
  TieredPricing: require('./Pricing/TieredPricing'),
  DynamicPricing: require('./Pricing/DynamicPricing'),
  DiscountedPricing: require('./Pricing/DiscountedPricing'),
  ComplimentaryPricing: require('./Pricing/ComplimentaryPricing')
};