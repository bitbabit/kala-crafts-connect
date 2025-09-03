const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const session = require('express-session');
// const AdminJS = require('adminjs');
// const AdminJSExpress = require('@adminjs/express');
// const { Database, Resource } = require('@adminjs/sql');

// Internal imports
const config = require('./config');
const logger = require('./utils/logger');
const db = require('./database/connection');
const authMiddleware = require('./middleware/auth');
const { errorHandler } = require('./middleware/errorHandler');
const rateLimiter = require('./middleware/rateLimiter');

// API Routes
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const productsRoutes = require('./routes/products');
const categoriesRoutes = require('./routes/categories');
const vendorsRoutes = require('./routes/vendors');
const ordersRoutes = require('./routes/orders');
const cartRoutes = require('./routes/cart');
const wishlistRoutes = require('./routes/wishlist');
const reviewsRoutes = require('./routes/reviews');
const uploadRoutes = require('./routes/upload');
const searchRoutes = require('./routes/search');
const settingsRoutes = require('./routes/settings');
const attributesRoutes = require('./routes/attributes');

// Admin configuration (temporarily disabled)
// const adminConfig = require('./admin/config');
// const adminAuth = require('./admin/auth');

class KalaCraftsServer {
  constructor() {
    this.app = express();
    this.server = null;
  }

  async initialize() {
    try {
      // Setup database connections
      await this.setupDatabase();
      
      // Setup AdminJS
      await this.setupAdmin();
      
      // Configure Express app
      this.configureApp();
      
      // Setup routes
      this.setupRoutes();
      
      // Setup error handling
      this.setupErrorHandling();
      
      logger.info('Server initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize server:', error);
      throw error;
    }
  }

  async setupDatabase() {
    try {
      await db.sequelize.authenticate();
      logger.info('Database connection established successfully');
      
      // Sync database models in development
      if (config.isDevelopment) {
        await db.sequelize.sync({ alter: true });
        logger.info('Database models synchronized');
      }
    } catch (error) {
      logger.error('Unable to connect to the database:', error);
      // In production, wait a bit and retry, don't fail immediately
      if (config.isProduction) {
        logger.warn('Database connection failed, retrying in 5 seconds...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        try {
          await db.sequelize.authenticate();
          logger.info('Database connection established on retry');
        } catch (retryError) {
          logger.error('Database connection failed after retry:', retryError);
          logger.warn('Continuing without database connection - using mock data');
        }
      } else {
        logger.warn('Continuing without database connection in development mode');
      }
    }
  }

  async setupAdmin() {
    try {
      // AdminJS temporarily disabled due to package compatibility issues
      // TODO: Fix AdminJS configuration
      
      // Basic admin route placeholder
      this.app.get('/admin', (req, res) => {
        res.json({
          message: 'Kala Crafts Admin Panel',
          status: 'AdminJS temporarily disabled',
          available_endpoints: [
            '/api',
            '/health'
          ]
        });
      });
      
      logger.info('Basic admin route configured (AdminJS temporarily disabled)');
    } catch (error) {
      logger.error('Failed to setup admin routes:', error);
      throw error;
    }
  }

  configureApp() {
    // Trust proxy for accurate IP addresses
    this.app.set('trust proxy', 1);

    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "fonts.googleapis.com"],
          fontSrc: ["'self'", "fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "*.amazonaws.com", "*.cloudfront.net"],
          scriptSrc: ["'self'", "'unsafe-inline'"]
        }
      }
    }));

    // CORS configuration
    this.app.use(cors({
      origin: config.CORS_ORIGINS,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    }));

    // Compression
    this.app.use(compression());

    // Logging
    this.app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    this.app.use(cookieParser());

    // Session middleware for admin
    this.app.use(session({
      secret: config.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      }
    }));

    // Rate limiting
    this.app.use(rateLimiter);

    // Static files
    this.app.use('/assets', express.static('public'));
  }

  setupRoutes() {
    // Simple health check for Railway
    this.app.get('/health', (req, res) => {
      res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || '1.0.0',
        environment: config.NODE_ENV,
        uptime: process.uptime()
      });
    });

    // Detailed health check
    this.app.get('/health/detailed', (req, res) => {
      try {
        const healthData = {
          status: 'healthy',
          timestamp: new Date().toISOString(),
          version: process.env.npm_package_version || '1.0.0',
          environment: config.NODE_ENV,
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          database: 'checking'
        };
        
        // Check database connection
        if (db.sequelize) {
          db.sequelize.authenticate()
            .then(() => {
              healthData.database = 'connected';
              res.json(healthData);
            })
            .catch(() => {
              healthData.database = 'disconnected';
              healthData.status = 'degraded';
              res.status(503).json(healthData);
            });
        } else {
          res.json(healthData);
        }
      } catch (error) {
        res.status(500).json({
          status: 'unhealthy',
          timestamp: new Date().toISOString(),
          error: error.message
        });
      }
    });

    // API routes
    this.app.use('/api/auth', authRoutes);
    this.app.use('/api/users', authMiddleware.optional, usersRoutes);
    this.app.use('/api/products', productsRoutes);
    this.app.use('/api/categories', categoriesRoutes);
    this.app.use('/api/vendors', vendorsRoutes);
    this.app.use('/api/orders', authMiddleware.required, ordersRoutes);
    this.app.use('/api/cart', cartRoutes);
    this.app.use('/api/wishlist', authMiddleware.required, wishlistRoutes);
    this.app.use('/api/reviews', reviewsRoutes);
    this.app.use('/api/upload', uploadRoutes);
    this.app.use('/api/search', searchRoutes);
    this.app.use('/api/settings', settingsRoutes);
    this.app.use('/api/attributes', attributesRoutes);

    // API documentation
    this.app.get('/api', (req, res) => {
      res.json({
        name: 'Kala Crafts API',
        version: '1.0.0',
        description: 'E-commerce platform for handcrafted ethnic wear',
        endpoints: {
          auth: '/api/auth',
          users: '/api/users',
          products: '/api/products',
          categories: '/api/categories',
          vendors: '/api/vendors',
          orders: '/api/orders',
          cart: '/api/cart',
          wishlist: '/api/wishlist',
          reviews: '/api/reviews',
          upload: '/api/upload',
          search: '/api/search',
          settings: '/api/settings',
          attributes: '/api/attributes'
        },
        admin: '/admin'
      });
    });

    // 404 handler for API routes
    this.app.use('/api/*', (req, res) => {
      res.status(404).json({ 
        error: 'API endpoint not found',
        path: req.path,
        method: req.method
      });
    });
  }

  setupErrorHandling() {
    // Global error handler
    this.app.use(errorHandler);

    // Unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      this.gracefulShutdown('UNHANDLED_REJECTION');
    });

    // Uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      this.gracefulShutdown('UNCAUGHT_EXCEPTION');
    });

    // Graceful shutdown
    process.on('SIGTERM', () => this.gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => this.gracefulShutdown('SIGINT'));
  }

  async start() {
    const port = config.PORT || 3001;
    
    // Add a small delay in production to ensure database is ready
    if (config.isProduction) {
      logger.info('Waiting 2 seconds for database to be ready...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    this.server = this.app.listen(port, '0.0.0.0', () => {
      logger.info(`🚀 Kala Crafts Server running on port ${port}`);
      logger.info(`📊 Admin Panel: http://localhost:${port}/admin`);
      logger.info(`🔌 API: http://localhost:${port}/api`);
      logger.info(`🏥 Health Check: http://localhost:${port}/health`);
    });

    return this.server;
  }

  async gracefulShutdown(signal) {
    logger.info(`Received ${signal}. Shutting down gracefully...`);

    if (this.server) {
      this.server.close(() => {
        logger.info('HTTP server closed');
        
        // Close database connections
        db.close().then(() => {
          logger.info('Database connections closed');
          process.exit(0);
        }).catch((error) => {
          logger.error('Error closing database connections:', error);
          process.exit(1);
        });
      });

      // Force close after 30 seconds
      setTimeout(() => {
        logger.error('Forcing shutdown after timeout');
        process.exit(1);
      }, 30000);
    } else {
      process.exit(0);
    }
  }
}

// Start server if this file is run directly
if (require.main === module) {
  const server = new KalaCraftsServer();
  
  server.initialize()
    .then(() => server.start())
    .catch((error) => {
      logger.error('Failed to start server:', error);
      process.exit(1);
    });
}

module.exports = KalaCraftsServer;
