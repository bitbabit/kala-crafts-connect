const rateLimit = require('express-rate-limit');
const config = require('../config');
const logger = require('../utils/logger');

/**
 * Create rate limiter middleware with custom options
 */
const createRateLimiter = (options = {}) => {
  return rateLimit({
    windowMs: options.windowMs || config.RATE_LIMIT_WINDOW_MS,
    max: options.max || config.RATE_LIMIT_MAX_REQUESTS,
    message: options.message || {
      error: 'Too many requests from this IP, please try again later.',
      retryAfter: options.windowMs || config.RATE_LIMIT_WINDOW_MS
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    keyGenerator: options.keyGenerator || ((req) => {
      // Use user ID if authenticated, otherwise use IP
      if (req.user && req.user.id) {
        return `user_${req.user.id}`;
      }
      return req.ip;
    }),
    handler: (req, res, next, options) => {
      logger.warn(`Rate limit exceeded for ${req.ip} on ${req.path}`);
      res.status(429).json({
        error: 'Too many requests',
        message: 'You have exceeded the rate limit. Please try again later.',
        retryAfter: Math.ceil(options.windowMs / 1000)
      });
    },
    skip: (req) => {
      // Skip rate limiting for specific conditions if needed
      return false;
    },
    ...options
  });
};

/**
 * Predefined rate limiters for different endpoints
 */
const rateLimiters = {
  // General API rate limiter
  general: createRateLimiter({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: config.RATE_LIMIT_MAX_REQUESTS,
    message: 'Too many requests from this IP, please try again later.'
  }),

  // Strict rate limiter for authentication endpoints
  auth: createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // limit each IP to 10 requests per windowMs
    message: 'Too many authentication attempts, please try again later.',
    keyGenerator: (req) => req.ip // Always use IP for auth
  }),

  // Rate limiter for password reset
  passwordReset: createRateLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // limit each IP to 3 password reset requests per hour
    message: 'Too many password reset attempts, please try again later.'
  }),

  // Rate limiter for email sending
  email: createRateLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // limit each IP to 5 email requests per hour
    message: 'Too many email requests, please try again later.'
  }),

  // Rate limiter for file uploads
  upload: createRateLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 20, // limit each user to 20 uploads per hour
    message: 'Too many file uploads, please try again later.'
  }),

  // Rate limiter for search endpoints
  search: createRateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 100, // limit each user to 100 searches per minute
    message: 'Too many search requests, please try again later.'
  }),

  // Rate limiter for cart operations
  cart: createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // limit each user to 50 cart operations per 15 minutes
    message: 'Too many cart operations, please try again later.'
  }),

  // Rate limiter for order creation
  orderCreation: createRateLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // limit each user to 5 order creations per hour
    message: 'Too many order attempts, please try again later.'
  }),

  // Rate limiter for review submission
  reviews: createRateLimiter({
    windowMs: 24 * 60 * 60 * 1000, // 24 hours
    max: 10, // limit each user to 10 reviews per day
    message: 'Too many review submissions, please try again tomorrow.'
  }),

  // Relaxed rate limiter for public endpoints
  public: createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // limit each IP to 200 requests per 15 minutes
    message: 'Too many requests, please try again later.'
  })
};

// Export default rate limiter and specific limiters
module.exports = rateLimiters.general;
module.exports.rateLimiters = rateLimiters;
module.exports.createRateLimiter = createRateLimiter;