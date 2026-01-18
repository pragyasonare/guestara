// src/utils/constants.js
module.exports = {
  PRICING_TYPES: {
    STATIC: 'StaticPricing',
    TIERED: 'TieredPricing',
    COMPLIMENTARY: 'ComplimentaryPricing',
    DISCOUNTED: 'DiscountedPricing',
    DYNAMIC: 'DynamicPricing'
  },

  BOOKING_STATUS: {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    CANCELLED: 'cancelled',
    COMPLETED: 'completed',
    NO_SHOW: 'no_show'
  },

  DAYS_OF_WEEK: {
    0: 'sun',
    1: 'mon',
    2: 'tue',
    3: 'wed',
    4: 'thu',
    5: 'fri',
    6: 'sat'
  },

  CURRENCIES: ['INR', 'USD', 'EUR', 'GBP', 'AED'],

  MAX_PAGE_SIZE: 100,
  DEFAULT_PAGE_SIZE: 10,

  TAX_SOURCES: {
    ITEM: 'item',
    SUBCATEGORY: 'subcategory',
    CATEGORY: 'category',
    DEFAULT: 'default'
  }
};