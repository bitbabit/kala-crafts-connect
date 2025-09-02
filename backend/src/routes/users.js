const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');

// Mock data for now - replace with actual database operations
let users = [
  {
    id: 'user-1',
    first_name: 'John',
    last_name: 'Doe',
    email: 'john@example.com',
    phone: '+91-9876543210',
    is_active: true,
    is_verified: true,
    created_at: new Date()
  }
];

// Get user profile
router.get('/profile', auth, async (req, res) => {
  try {
    const user = users.find(u => u.id === req.user.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Remove sensitive information
    const { password_hash, password_salt, ...userProfile } = user;
    
    res.json({
      success: true,
      data: userProfile
    });
  } catch (error) {
    logger.error('Error fetching user profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user profile
router.put('/profile', auth, [
  body('first_name').optional().isLength({ min: 2, max: 100 }).withMessage('First name must be between 2 and 100 characters'),
  body('last_name').optional().isLength({ min: 2, max: 100 }).withMessage('Last name must be between 2 and 100 characters'),
  body('phone').optional().isMobilePhone().withMessage('Valid phone number is required'),
  body('date_of_birth').optional().isISO8601().withMessage('Valid date is required'),
  body('gender').optional().isIn(['male', 'female', 'other', 'prefer_not_to_say']).withMessage('Invalid gender')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const user = users.find(u => u.id === req.user.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const { first_name, last_name, phone, date_of_birth, gender } = req.body;
    
    // Update allowed fields
    if (first_name !== undefined) user.first_name = first_name;
    if (last_name !== undefined) user.last_name = last_name;
    if (phone !== undefined) user.phone = phone;
    if (date_of_birth !== undefined) user.date_of_birth = date_of_birth;
    if (gender !== undefined) user.gender = gender;
    
    user.updated_at = new Date();
    
    logger.info(`User profile updated: ${user.email}`);
    
    // Remove sensitive information
    const { password_hash, password_salt, ...userProfile } = user;
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: userProfile
    });
  } catch (error) {
    logger.error('Error updating user profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user addresses
router.put('/addresses', auth, [
  body('addresses').isArray().withMessage('Addresses must be an array'),
  body('addresses.*.type').isIn(['shipping', 'billing']).withMessage('Address type must be shipping or billing'),
  body('addresses.*.street').notEmpty().withMessage('Street address is required'),
  body('addresses.*.city').notEmpty().withMessage('City is required'),
  body('addresses.*.state').notEmpty().withMessage('State is required'),
  body('addresses.*.country').notEmpty().withMessage('Country is required'),
  body('addresses.*.postal_code').notEmpty().withMessage('Postal code is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const user = users.find(u => u.id === req.user.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const { addresses } = req.body;
    
    user.addresses = addresses;
    user.updated_at = new Date();
    
    logger.info(`User addresses updated: ${user.email}`);
    
    res.json({
      success: true,
      message: 'Addresses updated successfully',
      data: { addresses: user.addresses }
    });
  } catch (error) {
    logger.error('Error updating user addresses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user preferences
router.put('/preferences', auth, [
  body('preferences').isObject().withMessage('Preferences must be an object')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const user = users.find(u => u.id === req.user.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const { preferences } = req.body;
    
    user.preferences = { ...user.preferences, ...preferences };
    user.updated_at = new Date();
    
    logger.info(`User preferences updated: ${user.email}`);
    
    res.json({
      success: true,
      message: 'Preferences updated successfully',
      data: { preferences: user.preferences }
    });
  } catch (error) {
    logger.error('Error updating user preferences:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Change password
router.put('/change-password', auth, [
  body('current_password').notEmpty().withMessage('Current password is required'),
  body('new_password').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  body('confirm_password').custom((value, { req }) => {
    if (value !== req.body.new_password) {
      throw new Error('Password confirmation does not match');
    }
    return true;
  })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const { current_password, new_password } = req.body;
    
    // Mock password verification - replace with actual bcrypt comparison
    // const isValidPassword = await bcrypt.compare(current_password, user.password_hash);
    // if (!isValidPassword) {
    //   return res.status(400).json({ error: 'Current password is incorrect' });
    // }
    
    // Mock password update - replace with actual bcrypt hashing
    // const salt = await bcrypt.genSalt(10);
    // const hashedPassword = await bcrypt.hash(new_password, salt);
    // user.password_hash = hashedPassword;
    // user.password_salt = salt;
    
    logger.info(`Password changed for user: ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    logger.error('Error changing password:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete user account
router.delete('/account', auth, [
  body('password').notEmpty().withMessage('Password is required for account deletion')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const { password } = req.body;
    
    // Mock password verification - replace with actual bcrypt comparison
    // const isValidPassword = await bcrypt.compare(password, user.password_hash);
    // if (!isValidPassword) {
    //   return res.status(400).json({ error: 'Password is incorrect' });
    // }
    
    // Mock account deletion - replace with actual database operation
    // await user.destroy();
    
    logger.info(`User account deleted: ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting user account:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user orders summary
router.get('/orders-summary', auth, async (req, res) => {
  try {
    // Mock data - replace with actual database queries
    const summary = {
      total_orders: 5,
      total_spent: 15000.00,
      last_order_date: new Date('2024-01-15'),
      favorite_categories: ['Lehengas', 'Sarees', 'Jewelry']
    };
    
    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    logger.error('Error fetching user orders summary:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
