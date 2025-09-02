const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');

// Mock settings data - replace with actual database operations
let systemSettings = {
  general: {
    site_name: 'Kala Crafts',
    site_description: 'Premium handcrafted ethnic wear platform',
    site_url: 'https://kalacrafts.com',
    contact_email: 'contact@kalacrafts.com',
    support_phone: '+91-9876543210',
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    language: 'en'
  },
  ecommerce: {
    tax_rate: 18.0,
    shipping_methods: ['standard', 'express', 'overnight'],
    payment_methods: ['cod', 'card', 'upi', 'netbanking'],
    min_order_amount: 500,
    free_shipping_threshold: 2000,
    return_policy_days: 7,
    exchange_policy_days: 15
  },
  notifications: {
    email_notifications: true,
    sms_notifications: false,
    push_notifications: true,
    order_updates: true,
    promotional_emails: true,
    newsletter_subscription: true
  },
  seo: {
    meta_title_template: '{product_name} - {site_name}',
    meta_description_template: 'Buy {product_name} from {site_name}. {product_description}',
    enable_sitemap: true,
    enable_robots_txt: true,
    google_analytics_id: 'GA-123456789',
    facebook_pixel_id: 'FB-123456789'
  },
  social_media: {
    facebook_url: 'https://facebook.com/kalacrafts',
    instagram_url: 'https://instagram.com/kalacrafts',
    twitter_url: 'https://twitter.com/kalacrafts',
    youtube_url: 'https://youtube.com/kalacrafts',
    linkedin_url: 'https://linkedin.com/company/kalacrafts'
  }
};

// Get all system settings (admin only)
router.get('/', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json({
      success: true,
      data: systemSettings
    });
  } catch (error) {
    logger.error('Error fetching system settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get specific setting category
router.get('/:category', async (req, res) => {
  try {
    const { category } = req.params;
    
    if (!systemSettings[category]) {
      return res.status(404).json({ error: 'Setting category not found' });
    }
    
    res.json({
      success: true,
      data: systemSettings[category]
    });
  } catch (error) {
    logger.error('Error fetching setting category:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update system settings (admin only)
router.put('/:category', auth, [
  body('settings').isObject().withMessage('Settings must be an object')
], async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const { category } = req.params;
    const { settings } = req.body;
    
    if (!systemSettings[category]) {
      return res.status(404).json({ error: 'Setting category not found' });
    }
    
    // Update settings
    systemSettings[category] = { ...systemSettings[category], ...settings };
    
    logger.info(`System settings updated for category: ${category} by admin ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: systemSettings[category]
    });
  } catch (error) {
    logger.error('Error updating system settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get public settings (no auth required)
router.get('/public/general', async (req, res) => {
  try {
    const publicSettings = {
      site_name: systemSettings.general.site_name,
      site_description: systemSettings.general.site_description,
      contact_email: systemSettings.general.contact_email,
      support_phone: systemSettings.general.support_phone,
      currency: systemSettings.general.currency,
      language: systemSettings.general.language,
      social_media: systemSettings.social_media
    };
    
    res.json({
      success: true,
      data: publicSettings
    });
  } catch (error) {
    logger.error('Error fetching public settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get ecommerce settings (no auth required)
router.get('/public/ecommerce', async (req, res) => {
  try {
    const publicEcommerceSettings = {
      tax_rate: systemSettings.ecommerce.tax_rate,
      shipping_methods: systemSettings.ecommerce.shipping_methods,
      payment_methods: systemSettings.ecommerce.payment_methods,
      min_order_amount: systemSettings.ecommerce.min_order_amount,
      free_shipping_threshold: systemSettings.ecommerce.free_shipping_threshold,
      return_policy_days: systemSettings.ecommerce.return_policy_days,
      exchange_policy_days: systemSettings.ecommerce.exchange_policy_days
    };
    
    res.json({
      success: true,
      data: publicEcommerceSettings
    });
  } catch (error) {
    logger.error('Error fetching ecommerce settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Reset settings to default (admin only)
router.post('/:category/reset', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const { category } = req.params;
    
    if (!systemSettings[category]) {
      return res.status(404).json({ error: 'Setting category not found' });
    }
    
    // Mock default settings - replace with actual default values
    const defaultSettings = {
      general: {
        site_name: 'Kala Crafts',
        site_description: 'Premium handcrafted ethnic wear platform',
        site_url: 'https://kalacrafts.com',
        contact_email: 'contact@kalacrafts.com',
        support_phone: '+91-9876543210',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        language: 'en'
      },
      ecommerce: {
        tax_rate: 18.0,
        shipping_methods: ['standard', 'express', 'overnight'],
        payment_methods: ['cod', 'card', 'upi', 'netbanking'],
        min_order_amount: 500,
        free_shipping_threshold: 2000,
        return_policy_days: 7,
        exchange_policy_days: 15
      }
    };
    
    if (defaultSettings[category]) {
      systemSettings[category] = { ...defaultSettings[category] };
    }
    
    logger.info(`System settings reset to default for category: ${category} by admin ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Settings reset to default successfully',
      data: systemSettings[category]
    });
  } catch (error) {
    logger.error('Error resetting system settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Export settings (admin only)
router.get('/export/:category', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const { category } = req.params;
    
    if (!systemSettings[category]) {
      return res.status(404).json({ error: 'Setting category not found' });
    }
    
    const exportData = {
      category,
      settings: systemSettings[category],
      exported_at: new Date().toISOString(),
      exported_by: req.user.id
    };
    
    logger.info(`System settings exported for category: ${category} by admin ${req.user.id}`);
    
    res.json({
      success: true,
      data: exportData
    });
  } catch (error) {
    logger.error('Error exporting system settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Import settings (admin only)
router.post('/import/:category', auth, [
  body('settings').isObject().withMessage('Settings must be an object')
], async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const { category } = req.params;
    const { settings } = req.body;
    
    if (!systemSettings[category]) {
      return res.status(404).json({ error: 'Setting category not found' });
    }
    
    // Validate imported settings structure
    const currentSettings = systemSettings[category];
    const isValidImport = Object.keys(settings).every(key => 
      currentSettings.hasOwnProperty(key)
    );
    
    if (!isValidImport) {
      return res.status(400).json({ error: 'Invalid settings structure for import' });
    }
    
    // Import settings
    systemSettings[category] = { ...settings };
    
    logger.info(`System settings imported for category: ${category} by admin ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Settings imported successfully',
      data: systemSettings[category]
    });
  } catch (error) {
    logger.error('Error importing system settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get settings audit log (admin only)
router.get('/audit-log', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const { limit = 50, offset = 0 } = req.query;
    
    // Mock audit log - replace with actual audit log data
    const auditLog = [
      {
        id: 'audit-1',
        action: 'update',
        category: 'general',
        user_id: 'admin-1',
        user_email: 'admin@kalacrafts.com',
        changes: {
          site_name: { from: 'Old Name', to: 'Kala Crafts' }
        },
        timestamp: new Date('2024-01-15T10:30:00Z')
      },
      {
        id: 'audit-2',
        action: 'update',
        category: 'ecommerce',
        user_id: 'admin-1',
        user_email: 'admin@kalacrafts.com',
        changes: {
          tax_rate: { from: 15.0, to: 18.0 }
        },
        timestamp: new Date('2024-01-14T14:20:00Z')
      }
    ];
    
    // Apply pagination
    const paginatedLog = auditLog.slice(offset, offset + limit);
    
    res.json({
      success: true,
      data: paginatedLog,
      total: auditLog.length,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    logger.error('Error fetching settings audit log:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
