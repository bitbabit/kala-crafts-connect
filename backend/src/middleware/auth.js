const jwt = require('jsonwebtoken');
const { sequelize } = require('../database/connection');
const config = require('../config');
const logger = require('../utils/logger');
const { UnauthorizedError } = require('./errorHandler');

class AuthMiddleware {
  /**
   * Extract JWT token from request
   * @param {Object} req - Express request object
   * @returns {string|null} JWT token or null
   */
  static extractToken(req) {
    // Check Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // Check query parameter
    if (req.query.token) {
      return req.query.token;
    }

    // Check cookies
    if (req.cookies && req.cookies.token) {
      return req.cookies.token;
    }

    return null;
  }

  /**
   * Verify JWT token and return user data
   * @param {string} token - JWT token
   * @returns {Promise<Object>} User data
   */
  static async verifyToken(token) {
    try {
      const decoded = jwt.verify(token, config.JWT_SECRET);
      
      // Fetch current user data from database
      const [users] = await sequelize.query(
        'SELECT id, email, first_name, last_name, status, email_verified FROM users WHERE id = $1 AND status = $2',
        {
          bind: [decoded.userId, 'active'],
          type: sequelize.QueryTypes.SELECT
        }
      );

      const user = users[0];
      if (!user) {
        throw new UnauthorizedError('User not found or inactive');
      }

      return {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        status: user.status,
        emailVerified: user.email_verified,
        tokenData: decoded
      };
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        throw new UnauthorizedError('Invalid token');
      } else if (error.name === 'TokenExpiredError') {
        throw new UnauthorizedError('Token expired');
      }
      throw error;
    }
  }

  /**
   * Required authentication middleware
   */
  static required = async (req, res, next) => {
    try {
      const token = AuthMiddleware.extractToken(req);
      
      if (!token) {
        throw new UnauthorizedError('Authentication token required');
      }

      const user = await AuthMiddleware.verifyToken(token);
      req.user = user;
      
      // Log successful authentication
      logger.debug('User authenticated', { 
        userId: user.id, 
        email: user.email,
        path: req.path
      });

      next();
    } catch (error) {
      next(error);
    }
  };

  /**
   * Optional authentication middleware
   */
  static optional = async (req, res, next) => {
    try {
      const token = AuthMiddleware.extractToken(req);
      
      if (token) {
        try {
          const user = await AuthMiddleware.verifyToken(token);
          req.user = user;
          
          logger.debug('User optionally authenticated', { 
            userId: user.id, 
            email: user.email,
            path: req.path
          });
        } catch (error) {
          // Continue without authentication for optional middleware
          logger.debug('Optional authentication failed', { 
            error: error.message,
            path: req.path
          });
        }
      }

      next();
    } catch (error) {
      next(error);
    }
  };

  /**
   * Guest only middleware (no authentication required)
   */
  static guestOnly = async (req, res, next) => {
    try {
      const token = AuthMiddleware.extractToken(req);
      
      if (token) {
        try {
          await AuthMiddleware.verifyToken(token);
          throw new UnauthorizedError('Already authenticated');
        } catch (error) {
          if (error instanceof UnauthorizedError && error.message === 'Already authenticated') {
            throw error;
          }
          // Continue if token is invalid
        }
      }

      next();
    } catch (error) {
      next(error);
    }
  };

  /**
   * Email verification required middleware
   */
  static emailVerified = (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (!req.user.emailVerified) {
      return next(new UnauthorizedError('Email verification required'));
    }

    next();
  };

  /**
   * Check if user has specific role
   * @param {string[]} allowedRoles - Array of allowed roles
   */
  static requireRole = (allowedRoles) => {
    return (req, res, next) => {
      if (!req.user) {
        return next(new UnauthorizedError('Authentication required'));
      }

      if (!allowedRoles.includes(req.user.role)) {
        return next(new UnauthorizedError('Insufficient permissions'));
      }

      next();
    };
  };

  /**
   * Session-based authentication (for cart, etc.)
   */
  static session = (req, res, next) => {
    // Generate session ID if not exists
    if (!req.session.id) {
      req.session.id = require('uuid').v4();
    }

    // Store session info for later use
    req.sessionId = req.session.id;
    req.isAuthenticated = !!req.user;

    next();
  };

  /**
   * Generate JWT token for user
   * @param {Object} user - User data
   * @param {Object} options - Token options
   * @returns {string} JWT token
   */
  static generateToken(user, options = {}) {
    const payload = {
      userId: user.id,
      email: user.email,
      iat: Math.floor(Date.now() / 1000)
    };

    const tokenOptions = {
      expiresIn: options.expiresIn || config.JWT_EXPIRES_IN,
      issuer: 'kala-crafts',
      audience: 'kala-crafts-users'
    };

    return jwt.sign(payload, config.JWT_SECRET, tokenOptions);
  }

  /**
   * Generate refresh token
   * @param {Object} user - User data
   * @returns {string} Refresh token
   */
  static generateRefreshToken(user) {
    const payload = {
      userId: user.id,
      type: 'refresh',
      iat: Math.floor(Date.now() / 1000)
    };

    return jwt.sign(payload, config.JWT_SECRET, {
      expiresIn: '30d',
      issuer: 'kala-crafts',
      audience: 'kala-crafts-refresh'
    });
  }

  /**
   * Verify refresh token
   * @param {string} token - Refresh token
   * @returns {Promise<Object>} User data
   */
  static async verifyRefreshToken(token) {
    try {
      const decoded = jwt.verify(token, config.JWT_SECRET);
      
      if (decoded.type !== 'refresh') {
        throw new UnauthorizedError('Invalid refresh token');
      }

      const [users] = await sequelize.query(
        'SELECT id, email, first_name, last_name, status FROM users WHERE id = $1 AND status = $2',
        {
          bind: [decoded.userId, 'active'],
          type: sequelize.QueryTypes.SELECT
        }
      );

      const user = users[0];
      if (!user) {
        throw new UnauthorizedError('User not found or inactive');
      }

      return {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        status: user.status
      };
    } catch (error) {
      throw new UnauthorizedError('Invalid refresh token');
    }
  }

  /**
   * Logout user by invalidating token
   */
  static logout = (req, res, next) => {
    // Clear cookies
    res.clearCookie('token');
    res.clearCookie('refreshToken');

    // Clear session
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          logger.error('Session destroy error:', err);
        }
      });
    }

    // Log logout event
    if (req.user) {
      logger.info('User logged out', { 
        userId: req.user.id, 
        email: req.user.email 
      });
    }

    next();
  };
}

module.exports = AuthMiddleware;
