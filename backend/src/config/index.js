require('dotenv').config();

const config = {
  // Server
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT) || 3001,
  
  // Database
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://kala_user:kala_password_2024@localhost:5432/kala_crafts',
  
  // Redis
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
  
  // Security
  JWT_SECRET: process.env.JWT_SECRET || 'kala_crafts_jwt_secret_2024_very_secure',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  SESSION_SECRET: process.env.SESSION_SECRET || 'kala_crafts_session_secret_2024',
  ADMIN_COOKIE_SECRET: process.env.ADMIN_COOKIE_SECRET || 'kala_crafts_admin_cookie_secret_2024',
  
  // CORS
  CORS_ORIGINS: process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : ['http://localhost:8080', 'http://localhost:3000'],
  
  // File Upload & Storage
  UPLOAD_MAX_SIZE: parseInt(process.env.UPLOAD_MAX_SIZE) || 10 * 1024 * 1024, // 10MB
  UPLOAD_ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  
  // MinIO/S3 Configuration
  MINIO_ENDPOINT: process.env.MINIO_ENDPOINT || 'localhost',
  MINIO_PORT: parseInt(process.env.MINIO_PORT) || 9000,
  MINIO_ACCESS_KEY: process.env.MINIO_ACCESS_KEY || 'kala_minio_user',
  MINIO_SECRET_KEY: process.env.MINIO_SECRET_KEY || 'kala_minio_password_2024',
  MINIO_USE_SSL: process.env.MINIO_USE_SSL === 'true',
  MINIO_BUCKET: process.env.MINIO_BUCKET || 'kala-crafts',
  
  // Elasticsearch
  ELASTICSEARCH_URL: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
  
  // Email Configuration
  SMTP_HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
  SMTP_PORT: parseInt(process.env.SMTP_PORT) || 587,
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  EMAIL_FROM: process.env.EMAIL_FROM || 'noreply@kalacrafts.com',
  
  // Admin Default Credentials
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@kalacrafts.com',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'admin123secure',
  
  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  
  // Pagination
  DEFAULT_PAGE_SIZE: parseInt(process.env.DEFAULT_PAGE_SIZE) || 20,
  MAX_PAGE_SIZE: parseInt(process.env.MAX_PAGE_SIZE) || 100,
  
  // Business Logic
  CURRENCY: process.env.CURRENCY || 'INR',
  TIMEZONE: process.env.TIMEZONE || 'Asia/Kolkata',
  DEFAULT_LANGUAGE: process.env.DEFAULT_LANGUAGE || 'en',
  SUPPORTED_LANGUAGES: process.env.SUPPORTED_LANGUAGES ? process.env.SUPPORTED_LANGUAGES.split(',') : ['en', 'hi'],
  
  // Order Management
  ORDER_NUMBER_PREFIX: process.env.ORDER_NUMBER_PREFIX || 'KC',
  ORDER_AUTO_CONFIRM_HOURS: parseInt(process.env.ORDER_AUTO_CONFIRM_HOURS) || 24,
  
  // Vendor Management
  DEFAULT_VENDOR_COMMISSION: parseFloat(process.env.DEFAULT_VENDOR_COMMISSION) || 10.0,
  VENDOR_PAYOUT_THRESHOLD: parseFloat(process.env.VENDOR_PAYOUT_THRESHOLD) || 1000.0,
  
  // Shipping
  FREE_SHIPPING_THRESHOLD: parseFloat(process.env.FREE_SHIPPING_THRESHOLD) || 50000,
  DEFAULT_SHIPPING_RATE: parseFloat(process.env.DEFAULT_SHIPPING_RATE) || 100,
  
  // Tax
  DEFAULT_TAX_RATE: parseFloat(process.env.DEFAULT_TAX_RATE) || 18.0,
  
  // Search
  SEARCH_RESULTS_PER_PAGE: parseInt(process.env.SEARCH_RESULTS_PER_PAGE) || 24,
  SEARCH_MAX_RESULTS: parseInt(process.env.SEARCH_MAX_RESULTS) || 1000,
  
  // Cache TTL (in seconds)
  CACHE_TTL: {
    SHORT: 300,    // 5 minutes
    MEDIUM: 1800,  // 30 minutes
    LONG: 3600,    // 1 hour
    VERY_LONG: 86400 // 24 hours
  },
  
  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  LOG_FILE: process.env.LOG_FILE || 'logs/app.log',
  
  // Feature Flags
  FEATURES: {
    ELASTICSEARCH_ENABLED: process.env.ELASTICSEARCH_ENABLED !== 'false',
    REDIS_CACHE_ENABLED: process.env.REDIS_CACHE_ENABLED !== 'false',
    EMAIL_NOTIFICATIONS: process.env.EMAIL_NOTIFICATIONS !== 'false',
    VENDOR_APPROVAL_REQUIRED: process.env.VENDOR_APPROVAL_REQUIRED !== 'false',
    REVIEW_MODERATION: process.env.REVIEW_MODERATION !== 'false',
    INVENTORY_TRACKING: process.env.INVENTORY_TRACKING !== 'false'
  }
};

// Validation
const requiredEnvVars = ['DATABASE_URL'];
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error('Missing required environment variables:', missingEnvVars);
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
}

// Export configuration with environment-specific overrides
module.exports = {
  ...config,
  isDevelopment: config.NODE_ENV === 'development',
  isProduction: config.NODE_ENV === 'production',
  isTest: config.NODE_ENV === 'test'
};
