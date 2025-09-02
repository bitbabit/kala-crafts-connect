const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');

const { sequelize } = require('../database/connection');
const config = require('../config');
const logger = require('../utils/logger');
const authMiddleware = require('../middleware/auth');
const { rateLimiters } = require('../middleware/rateLimiter');
const { 
  asyncHandler, 
  ValidationError, 
  UnauthorizedError, 
  NotFoundError,
  ConflictError 
} = require('../middleware/errorHandler');

const router = express.Router();

// Apply auth rate limiter to all routes
router.use(rateLimiters.auth);

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  body('firstName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),
  body('lastName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),
  body('phone')
    .optional()
    .matches(/^(\+91|91)?[6-9]\d{9}$/)
    .withMessage('Valid Indian phone number is required')
], asyncHandler(async (req, res) => {
  // Check validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { email, password, firstName, lastName, phone } = req.body;

  // Check if user already exists
  const [existingUsers] = await sequelize.query(
    'SELECT id FROM users WHERE email = $1',
    {
      bind: [email],
      type: sequelize.QueryTypes.SELECT
    }
  );

  if (existingUsers.length > 0) {
    throw new ConflictError('User with this email already exists');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create user
  const userId = uuidv4();
  await sequelize.query(
    `INSERT INTO users (id, email, password_hash, first_name, last_name, phone, status) 
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    {
      bind: [userId, email, passwordHash, firstName, lastName, phone || null, 'active'],
      type: sequelize.QueryTypes.INSERT
    }
  );

  // Create default wishlist
  await sequelize.query(
    'INSERT INTO wishlists (user_id, name) VALUES ($1, $2)',
    {
      bind: [userId, 'My Wishlist'],
      type: sequelize.QueryTypes.INSERT
    }
  );

  // Generate tokens
  const user = { id: userId, email, firstName, lastName };
  const token = authMiddleware.generateToken(user);
  const refreshToken = authMiddleware.generateRefreshToken(user);

  // Log registration
  logger.logBusinessEvent('USER_REGISTERED', {
    userId,
    email,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: {
        id: userId,
        email,
        firstName,
        lastName,
        phone,
        status: 'active',
        emailVerified: false
      },
      tokens: {
        token,
        refreshToken,
        expiresIn: config.JWT_EXPIRES_IN
      }
    }
  });
}));

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
], asyncHandler(async (req, res) => {
  // Check validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { email, password, rememberMe = false } = req.body;

  // Find user
  const [users] = await sequelize.query(
    'SELECT id, email, password_hash, first_name, last_name, phone, status, email_verified FROM users WHERE email = $1',
    {
      bind: [email],
      type: sequelize.QueryTypes.SELECT
    }
  );

  const user = users[0];
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  // Check if user is active
  if (user.status !== 'active') {
    throw new UnauthorizedError('Account is inactive. Please contact support.');
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user.password_hash);
  if (!isValidPassword) {
    throw new UnauthorizedError('Invalid email or password');
  }

  // Update last login
  await sequelize.query(
    'UPDATE users SET last_login_at = NOW() WHERE id = $1',
    {
      bind: [user.id],
      type: sequelize.QueryTypes.UPDATE
    }
  );

  // Generate tokens
  const tokenExpiry = rememberMe ? '30d' : config.JWT_EXPIRES_IN;
  const token = authMiddleware.generateToken(user, { expiresIn: tokenExpiry });
  const refreshToken = authMiddleware.generateRefreshToken(user);

  // Log successful login
  logger.logBusinessEvent('USER_LOGIN', {
    userId: user.id,
    email: user.email,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    rememberMe
  });

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
        status: user.status,
        emailVerified: user.email_verified
      },
      tokens: {
        token,
        refreshToken,
        expiresIn: tokenExpiry
      }
    }
  });
}));

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
router.post('/refresh', [
  body('refreshToken')
    .notEmpty()
    .withMessage('Refresh token is required')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { refreshToken } = req.body;

  // Verify refresh token
  const user = await authMiddleware.verifyRefreshToken(refreshToken);

  // Generate new tokens
  const newToken = authMiddleware.generateToken(user);
  const newRefreshToken = authMiddleware.generateRefreshToken(user);

  res.json({
    success: true,
    message: 'Tokens refreshed successfully',
    data: {
      tokens: {
        token: newToken,
        refreshToken: newRefreshToken,
        expiresIn: config.JWT_EXPIRES_IN
      }
    }
  });
}));

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', authMiddleware.required, asyncHandler(async (req, res) => {
  // Log logout
  logger.logBusinessEvent('USER_LOGOUT', {
    userId: req.user.id,
    email: req.user.email,
    ip: req.ip
  });

  // Clear session and tokens (handled by logout middleware)
  authMiddleware.logout(req, res, () => {
    res.json({
      success: true,
      message: 'Logout successful'
    });
  });
}));

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', authMiddleware.required, asyncHandler(async (req, res) => {
  // Get detailed user info
  const [users] = await sequelize.query(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.date_of_birth, 
            u.gender, u.status, u.email_verified, u.phone_verified, 
            u.preferences, u.created_at, u.last_login_at,
            COUNT(o.id) as total_orders,
            COUNT(CASE WHEN o.status = 'delivered' THEN 1 END) as completed_orders
     FROM users u
     LEFT JOIN orders o ON u.id = o.user_id
     WHERE u.id = $1
     GROUP BY u.id`,
    {
      bind: [req.user.id],
      type: sequelize.QueryTypes.SELECT
    }
  );

  const user = users[0];
  if (!user) {
    throw new NotFoundError('User not found');
  }

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
        dateOfBirth: user.date_of_birth,
        gender: user.gender,
        status: user.status,
        emailVerified: user.email_verified,
        phoneVerified: user.phone_verified,
        preferences: user.preferences || {},
        stats: {
          totalOrders: parseInt(user.total_orders) || 0,
          completedOrders: parseInt(user.completed_orders) || 0
        },
        createdAt: user.created_at,
        lastLoginAt: user.last_login_at
      }
    }
  });
}));

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Request password reset
 * @access  Public
 */
router.post('/forgot-password', 
  rateLimiters.passwordReset,
  [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Valid email is required')
  ], 
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', { fields: errors.array() });
    }

    const { email } = req.body;

    // Check if user exists
    const [users] = await sequelize.query(
      'SELECT id, email, first_name FROM users WHERE email = $1 AND status = $2',
      {
        bind: [email, 'active'],
        type: sequelize.QueryTypes.SELECT
      }
    );

    // Always return success for security (don't reveal if email exists)
    if (users.length === 0) {
      return res.json({
        success: true,
        message: 'If the email exists, a password reset link has been sent'
      });
    }

    const user = users[0];

    // Generate reset token (implement proper token storage and email sending in production)
    const resetToken = uuidv4();
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Store reset token (you would typically store this in database)
    // For demo purposes, we'll just log it
    logger.info('Password reset requested', {
      userId: user.id,
      email: user.email,
      resetToken, // In production, don't log this
      expiresAt: resetTokenExpiry
    });

    // TODO: Send email with reset link
    // await emailService.sendPasswordReset(user.email, resetToken);

    res.json({
      success: true,
      message: 'If the email exists, a password reset link has been sent',
      // For demo purposes only - remove in production
      ...(config.isDevelopment && { 
        resetToken,
        resetUrl: `${req.protocol}://${req.get('host')}/reset-password?token=${resetToken}`
      })
    });
  })
);

/**
 * @route   POST /api/auth/reset-password
 * @desc    Reset password with token
 * @access  Public
 */
router.post('/reset-password', [
  body('token')
    .notEmpty()
    .withMessage('Reset token is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { token, password } = req.body;

  // TODO: Implement proper token validation from database
  // For demo purposes, we'll accept any token
  logger.info('Password reset attempt', { token });

  // In production, validate token and get user ID
  // const [resetTokens] = await sequelize.query(
  //   'SELECT user_id FROM password_reset_tokens WHERE token = $1 AND expires_at > NOW()',
  //   { bind: [token], type: sequelize.QueryTypes.SELECT }
  // );

  // For demo, just return success
  res.json({
    success: true,
    message: 'Password reset functionality is available in production version'
  });
}));

/**
 * @route   POST /api/auth/change-password
 * @desc    Change password for authenticated user
 * @access  Private
 */
router.post('/change-password', authMiddleware.required, [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one lowercase letter, one uppercase letter, and one number')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { currentPassword, newPassword } = req.body;

  // Get current password hash
  const [users] = await sequelize.query(
    'SELECT password_hash FROM users WHERE id = $1',
    {
      bind: [req.user.id],
      type: sequelize.QueryTypes.SELECT
    }
  );

  const user = users[0];
  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Verify current password
  const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
  if (!isValidPassword) {
    throw new UnauthorizedError('Current password is incorrect');
  }

  // Hash new password
  const newPasswordHash = await bcrypt.hash(newPassword, 12);

  // Update password
  await sequelize.query(
    'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
    {
      bind: [newPasswordHash, req.user.id],
      type: sequelize.QueryTypes.UPDATE
    }
  );

  // Log password change
  logger.logBusinessEvent('PASSWORD_CHANGED', {
    userId: req.user.id,
    email: req.user.email,
    ip: req.ip
  });

  res.json({
    success: true,
    message: 'Password changed successfully'
  });
}));

module.exports = router;
