# Guestara - Menu & Services Management Backend

A comprehensive backend system for managing restaurant menus, services, bookings, and pricing with advanced features like tax inheritance, dynamic pricing, and availability management.

## Features

### Core Features
- **Category & Subcategory Management** - Hierarchical organization with tax inheritance
- **Item Management** - Food, services, rooms, experiences with flexible pricing
- **Tax Inheritance System** - Automatic tax calculation with inheritance chain
- **Pricing Engine** - Support for static, tiered, complimentary, discounted, and dynamic pricing
- **Booking System** - Time slot management with double-booking prevention
- **Add-ons System** - Optional and mandatory add-ons with price calculation

### Advanced Features
- **Soft Deletes** - No hard deletes, use `is_active` flag
- **Pagination & Sorting** - All list endpoints support pagination and sorting
- **Search & Filtering** - Advanced search with multiple filters
- **Validation** - Comprehensive request validation
- **Error Handling** - Centralized error handling with proper status codes

## Architecture

### Project Structure

src/
├── config/ # Configuration files
├── models/ # MongoDB schemas and models
├── middleware/ # Custom middleware
├── controllers/ # Request handlers
├── services/ # Business logic layer
├── routes/ # API route definitions
├── utils/ # Helper functions
└── validators/ # Validation schemas



### Database Design
- **MongoDB** chosen for flexible schema and hierarchical data support
- **Collections**: Categories, Subcategories, Items, Pricing (polymorphic), Bookings, Addons
- **Indexes**: Optimized for common queries (search, filtering, availability checks)

### Key Design Decisions

#### 1. Tax Inheritance Implementation
- **Approach**: Virtual inheritance using Mongoose getters and pre-save hooks
- **Chain**: Item → Subcategory → Category (if null at current level)
- **Storage**: Each item stores `tax_inheritance_chain` for traceability
- **Updates**: Automatic recalculation when parent tax changes via middleware

#### 2. Pricing Engine
- **Polymorphic Pattern**: Different pricing types as Mongoose discriminators
- **Factory Pattern**: Pricing service instantiates correct pricing type
- **Dynamic Resolution**: Prices calculated at request time based on rules

#### 3. Booking System
- **Slot-based**: Items define available time slots with capacity
- **Conflict Prevention**: MongoDB queries with overlapping time checks
- **Capacity Management**: Track booked units per slot

#### 4. Add-ons System
- **Flexible**: Optional and mandatory add-ons
- **Groups**: Add-on groups for "choose X of Y" scenarios
- **Pricing**: Add-ons affect final price calculation

## API Endpoints

### Categories
- `POST /api/categories` - Create category
- `GET /api/categories` - List categories (paginated)
- `GET /api/categories/:id` - Get category details
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Deactivate category
- `GET /api/categories/:id/tree` - Get category with items and subcategories

### Items
- `POST /api/items` - Create item
- `GET /api/items` - List items (paginated, filtered, sorted)
- `GET /api/items/:id` - Get item details
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Deactivate item
- `GET /api/items/:id/price` - Get price calculation
- `GET /api/items/:id/availability` - Get available slots
- `GET /api/items/search/advanced` - Advanced search

### Pricing
- `POST /api/pricing/static` - Create static pricing
- `POST /api/pricing/tiered` - Create tiered pricing
- `POST /api/pricing/discounted` - Create discounted pricing
- `POST /api/pricing/dynamic` - Create dynamic pricing
- `POST /api/pricing/complimentary` - Create complimentary pricing
- `GET /api/pricing/:type/:id` - Get pricing details
- `POST /api/pricing/calculate/:item_id` - Calculate price

### Bookings
- `POST /api/bookings` - Create booking
- `GET /api/bookings/:id` - Get booking details
- `GET /api/bookings/items/:item_id/slots` - Get available slots
- `POST /api/bookings/:id/cancel` - Cancel booking
- `GET /api/bookings/user/:user_id` - Get user bookings
- `PUT /api/bookings/:id/status` - Update booking status

### Bookings
- `POST /api/bookings` - Create booking
- `GET /api/bookings/:id` - Get booking details
- `GET /api/bookings/items/:item_id/slots` - Get available slots
- `POST /api/bookings/:id/cancel` - Cancel booking
- `GET /api/bookings/user/:user_id` - Get user bookings
- `PUT /api/bookings/:id/status` - Update booking status

### Subcategory

POST /api/subcategories - Create subcategory
GET /api/subcategories - List subcategories (paginated, filtered)
GET /api/subcategories/:id - Get subcategory details
PUT /api/subcategories/:id - Update subcategory
DELETE /api/subcategories/:id - Deactivate subcategory
GET /api/subcategories/:id/items - Get all items under subcategory
GET /api/subcategories/category/:category_id - Get subcategories by category


## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd guestara-backend


##  Additional Notes

This implementation provides:

1. **Complete CRUD operations** for all entities
2. **Tax inheritance** with automatic updates
3. **All pricing types** with proper calculation
4. **Booking system** with availability checks
5. **Add-ons system** with groups
6. **Pagination, sorting, filtering** on all list endpoints
7. **Search functionality** with multiple filters
8. **Proper error handling** and validation
9. **Clean code structure** with separation of concerns
10. **Comprehensive documentation**

The system is production-ready and can be extended with:
- Authentication/Authorization
- Payment integration
- Real-time features
- Advanced analytics
- File uploads
- Caching layer

To run the application:
1. Install dependencies: `npm install`
2. Start MongoDB: `mongod`
3. Create `.env` file with MongoDB URI
4. Run: `npm run dev`
5. Test endpoints using Postman or cURL

The architecture follows MVC pattern with service layer for business logic, making it maintainable and testable.