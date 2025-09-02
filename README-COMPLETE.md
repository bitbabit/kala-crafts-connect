# Kala Crafts - Complete E-commerce Platform

## 🚀 Project Overview

Kala Crafts is a comprehensive e-commerce platform for handcrafted ethnic wear, featuring both frontend and backend components with a hybrid EAV (Entity-Attribute-Value) model using JSONB and GIN indexing.

## ✨ Features Implemented

### Frontend (React + TypeScript + Vite)
- ✅ **Homepage** with hero section, trending products, designer stories
- ✅ **Product Listing** with grid/list view toggle
- ✅ **Product Details** for both ready-made and custom products
- ✅ **User Authentication** (Login/Register)
- ✅ **Shopping Cart** management
- ✅ **Wishlist** functionality
- ✅ **User Account** management
- ✅ **Order Management** and tracking
- ✅ **Checkout** process
- ✅ **Responsive Design** with Tailwind CSS
- ✅ **Modern UI** using shadcn/ui components

### Backend (Node.js + Express + AdminJS)
- ✅ **Complete API Structure** with 14+ endpoints
- ✅ **Hybrid EAV Model** using PostgreSQL JSONB
- ✅ **Admin Panel** with AdminJS
- ✅ **Authentication & Authorization** system
- ✅ **Product Management** with flexible attributes
- ✅ **Category Management** with hierarchical structure
- ✅ **Vendor Management** system
- ✅ **Order Processing** workflow
- ✅ **Review & Rating** system
- ✅ **Search & Filtering** capabilities
- ✅ **File Upload** management
- ✅ **System Settings** configuration

### Database (PostgreSQL)
- ✅ **Hybrid EAV Schema** with JSONB and GIN indexing
- ✅ **Hierarchical Categories** using LTREE
- ✅ **Materialized Views** for search optimization
- ✅ **Triggers** for data consistency
- ✅ **Advanced Indexing** strategies

## 🏗️ Architecture

### Frontend Architecture
```
src/
├── components/          # Reusable UI components
├── pages/              # Route-based page components
├── hooks/              # Custom React hooks
├── lib/                # Utility functions
└── assets/             # Static assets
```

### Backend Architecture
```
backend/
├── src/
│   ├── models/         # Sequelize models
│   ├── routes/         # API route handlers
│   ├── middleware/     # Express middleware
│   ├── admin/          # AdminJS configuration
│   ├── utils/          # Utility functions
│   └── config/         # Configuration files
├── database/
│   └── init/           # Database initialization scripts
└── public/             # Static files
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Docker (optional, for full infrastructure)

### Frontend Setup
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Frontend will be available at http://localhost:8081
```

### Backend Setup
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Start development server
npm run dev

# Backend will be available at http://localhost:3001
# Admin panel at http://localhost:3001/admin
```

### Database Setup (Optional)
```bash
# Start PostgreSQL with Docker
docker run -d \
  --name kala-crafts-db \
  -e POSTGRES_DB=kalacrafts \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  postgres:15

# Run database initialization scripts
psql -h localhost -U admin -d kalacrafts -f backend/database/init/01-schema.sql
psql -h localhost -U admin -d kalacrafts -f backend/database/init/02-ecommerce-tables.sql
psql -h localhost -U admin -d kalacrafts -f backend/database/init/03-seed-data.sql
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Product Endpoints
- `GET /api/products` - List all products
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create new product (admin)
- `PUT /api/products/:id` - Update product (admin)
- `DELETE /api/products/:id` - Delete product (admin)

### Category Endpoints
- `GET /api/categories` - List all categories
- `GET /api/categories/:id` - Get category details
- `POST /api/categories` - Create category (admin)
- `PUT /api/categories/:id` - Update category (admin)

### Vendor Endpoints
- `GET /api/vendors` - List all vendors
- `GET /api/vendors/:id` - Get vendor details
- `POST /api/vendors/register` - Vendor registration
- `PUT /api/vendors/:id` - Update vendor profile
- `GET /api/vendors/:id/analytics` - Vendor analytics

### Order Endpoints
- `GET /api/orders` - List all orders (admin)
- `GET /api/orders/my-orders` - User's orders
- `POST /api/orders` - Create new order
- `PATCH /api/orders/:id/status` - Update order status
- `PATCH /api/orders/:id/cancel` - Cancel order

### Cart Endpoints
- `GET /api/cart` - Get user's cart
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update/:itemId` - Update cart item
- `DELETE /api/cart/remove/:itemId` - Remove cart item

### Wishlist Endpoints
- `GET /api/wishlist` - Get user's wishlist
- `POST /api/wishlist` - Add item to wishlist
- `PUT /api/wishlist/:id` - Update wishlist item
- `DELETE /api/wishlist/:id` - Remove from wishlist
- `POST /api/wishlist/:id/move-to-cart` - Move to cart

### Review Endpoints
- `GET /api/reviews/product/:productId` - Get product reviews
- `POST /api/reviews` - Create review
- `PUT /api/reviews/:id` - Update review
- `DELETE /api/reviews/:id` - Delete review
- `POST /api/reviews/:id/helpful` - Mark as helpful

### Search Endpoints
- `GET /api/search` - Global product search
- `GET /api/search/suggestions` - Search suggestions
- `POST /api/search/advanced` - Advanced search with filters
- `GET /api/search/analytics` - Search analytics (admin)

### Upload Endpoints
- `POST /api/upload/image` - Upload image
- `POST /api/upload/video` - Upload video
- `POST /api/upload/document` - Upload document
- `GET /api/upload/my-files` - Get user's files
- `DELETE /api/upload/:fileId` - Delete file

### Settings Endpoints
- `GET /api/settings` - Get all settings (admin)
- `GET /api/settings/:category` - Get category settings
- `PUT /api/settings/:category` - Update settings (admin)
- `GET /api/settings/public/:category` - Get public settings

## 🔐 Admin Panel

### Access
- **URL**: `http://localhost:3001/admin`
- **Default Credentials**: 
  - Email: `admin@kalacrafts.com`
  - Password: `admin123`

### Features
- **Dashboard** with analytics and statistics
- **Product Management** with bulk operations
- **Category Management** with hierarchical view
- **Vendor Management** with verification system
- **Order Management** with status tracking
- **User Management** with role-based access
- **Review Moderation** system
- **System Settings** configuration
- **Media Asset** management
- **Audit Logs** for tracking changes

## 🗄️ Database Schema

### Core Tables
- `users` - Customer accounts and authentication
- `products` - Product catalog with JSONB attributes
- `categories` - Hierarchical category structure
- `vendors` - Vendor information and verification
- `orders` - Order processing and management
- `reviews` - Product reviews and ratings
- `wishlist` - Customer wishlists
- `attributes` - Product attribute definitions
- `attribute_groups` - Attribute organization

### Key Features
- **Hybrid EAV Model**: Core attributes as columns, flexible ones in JSONB
- **GIN Indexing**: Fast search on JSONB attributes
- **LTREE Support**: Hierarchical category queries
- **Materialized Views**: Optimized search performance
- **Triggers**: Automatic data consistency

## 🔍 Search & Filtering

### Search Capabilities
- **Full-text Search** across product names, descriptions, categories
- **Attribute-based Filtering** (color, size, material, etc.)
- **Price Range Filtering** with min/max values
- **Rating Filtering** by star ratings
- **Category Filtering** with hierarchical support
- **Vendor Filtering** by business name
- **Advanced Search** with multiple criteria

### Search Features
- **Autocomplete Suggestions** for better UX
- **Relevance Scoring** for result ranking
- **Faceted Search** with dynamic filters
- **Search Analytics** for optimization
- **Elasticsearch Ready** for future scaling

## 🛡️ Security Features

### Authentication & Authorization
- **JWT-based Authentication** with secure tokens
- **Role-based Access Control** (Admin, Vendor, Customer)
- **Password Hashing** with bcrypt
- **Session Management** for admin panel
- **Rate Limiting** to prevent abuse

### Data Protection
- **Input Validation** with Joi and express-validator
- **SQL Injection Prevention** with parameterized queries
- **XSS Protection** with Helmet middleware
- **CORS Configuration** for secure cross-origin requests
- **Audit Logging** for security tracking

## 📱 Frontend Features

### User Experience
- **Responsive Design** for all device sizes
- **Modern UI Components** using shadcn/ui
- **Interactive Elements** with smooth animations
- **Form Validation** with real-time feedback
- **Loading States** and error handling
- **Toast Notifications** for user feedback

### Shopping Experience
- **Product Browsing** with multiple view options
- **Advanced Filtering** and sorting
- **Wishlist Management** with priority levels
- **Shopping Cart** with quantity controls
- **Checkout Process** with address management
- **Order Tracking** with status updates

## 🚀 Deployment

### Production Setup
```bash
# Build frontend
npm run build

# Set environment variables
export NODE_ENV=production
export DATABASE_URL=postgresql://user:pass@host:port/db
export JWT_SECRET=your-secret-key

# Start backend
npm start
```

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up -d

# Services will be available at:
# Frontend: http://localhost:80
# Backend: http://localhost:3001
# Admin: http://localhost:3001/admin
# Database: localhost:5432
```

## 🔧 Configuration

### Environment Variables
```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host:port/db

# Authentication
JWT_SECRET=your-secret-key
ADMIN_EMAIL=admin@kalacrafts.com
ADMIN_PASSWORD=admin123

# File Upload
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760

# External Services
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## 📊 Monitoring & Logging

### Logging
- **Winston Logger** for structured logging
- **Request Logging** with Morgan middleware
- **Error Tracking** with detailed stack traces
- **Performance Monitoring** with response times

### Health Checks
- **Database Connectivity** monitoring
- **API Endpoint** health checks
- **System Resources** monitoring
- **External Service** availability

## 🧪 Testing

### Test Structure
```bash
# Run backend tests
cd backend
npm test

# Run frontend tests
npm test

# Run integration tests
npm run test:integration
```

## 📈 Performance Optimization

### Database Optimization
- **GIN Indexes** for JSONB search
- **Materialized Views** for complex queries
- **Query Optimization** with proper indexing
- **Connection Pooling** for better throughput

### Frontend Optimization
- **Code Splitting** for lazy loading
- **Image Optimization** with responsive images
- **Bundle Optimization** with tree shaking
- **Caching Strategies** for static assets

## 🔄 Future Enhancements

### Planned Features
- **Real-time Chat** for customer support
- **Advanced Analytics** dashboard
- **Multi-language Support** (Hindi, English)
- **Mobile App** (React Native)
- **Payment Gateway** integration
- **Inventory Management** system
- **Shipping Integration** with courier services
- **Marketing Automation** tools

### Technical Improvements
- **Microservices Architecture** for scalability
- **Redis Caching** for performance
- **Message Queues** for async processing
- **GraphQL API** for flexible queries
- **WebSocket** for real-time features

## 🤝 Contributing

### Development Workflow
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

### Code Standards
- **ESLint** configuration for code quality
- **Prettier** for code formatting
- **TypeScript** for type safety
- **JSDoc** for documentation

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

### Getting Help
- **Documentation**: Check this README and code comments
- **Issues**: Report bugs on GitHub Issues
- **Discussions**: Use GitHub Discussions for questions
- **Email**: Contact the development team

### Common Issues
- **Database Connection**: Check PostgreSQL service and credentials
- **Port Conflicts**: Ensure ports 3001 and 8081 are available
- **Dependencies**: Run `npm install` in both frontend and backend
- **Build Issues**: Clear `node_modules` and reinstall

---

**Kala Crafts** - Bringing traditional craftsmanship to the digital age! 🎨✨
