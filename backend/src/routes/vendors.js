const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');

// Mock data for now - replace with actual database operations
let vendors = [
  {
    id: 'vendor-1',
    business_name: 'Royal Ethnic Wear',
    display_name: 'Royal Ethnic',
    description: 'Premium ethnic wear collection',
    email: 'contact@royalethnic.com',
    phone: '+91-9876543210',
    status: 'active',
    is_verified: true,
    rating: 4.5,
    total_products: 45,
    total_sales: 125000.00,
    created_at: new Date()
  }
];

// Get all vendors (public)
router.get('/', async (req, res) => {
  try {
    const { status, verified, limit = 20, offset = 0 } = req.query;
    
    let filteredVendors = [...vendors];
    
    // Apply filters
    if (status) {
      filteredVendors = filteredVendors.filter(v => v.status === status);
    }
    
    if (verified !== undefined) {
      filteredVendors = filteredVendors.filter(v => v.is_verified === (verified === 'true'));
    }
    
    // Apply pagination
    const paginatedVendors = filteredVendors.slice(offset, offset + limit);
    
    res.json({
      success: true,
      data: paginatedVendors,
      total: filteredVendors.length,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    logger.error('Error fetching vendors:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get specific vendor (public)
router.get('/:id', async (req, res) => {
  try {
    const vendor = vendors.find(v => v.id === req.params.id);
    
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    res.json({
      success: true,
      data: vendor
    });
  } catch (error) {
    logger.error('Error fetching vendor:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get vendor products
router.get('/:id/products', async (req, res) => {
  try {
    const vendor = vendors.find(v => v.id === req.params.id);
    
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    // Mock products - replace with actual database query
    const products = [
      {
        id: 'prod-1',
        name: 'Traditional Lehenga',
        price: 2999.00,
        image: 'https://picsum.photos/300/400',
        rating: 4.5
      }
    ];
    
    res.json({
      success: true,
      data: products,
      vendor: {
        id: vendor.id,
        business_name: vendor.business_name,
        display_name: vendor.display_name,
        rating: vendor.rating
      }
    });
  } catch (error) {
    logger.error('Error fetching vendor products:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Register new vendor
router.post('/register', [
  body('business_name').notEmpty().withMessage('Business name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('phone').notEmpty().withMessage('Phone number is required'),
  body('description').optional().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('business_type').isIn(['individual', 'partnership', 'corporation', 'llc']).withMessage('Invalid business type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const { 
      business_name, 
      display_name, 
      description, 
      email, 
      phone, 
      website,
      business_type,
      address 
    } = req.body;
    
    // Check if vendor already exists
    const existingVendor = vendors.find(v => v.email === email);
    if (existingVendor) {
      return res.status(400).json({ error: 'Vendor with this email already exists' });
    }
    
    const newVendor = {
      id: `vendor-${Date.now()}`,
      business_name,
      display_name: display_name || business_name,
      description,
      email,
      phone,
      website,
      business_type,
      address,
      status: 'pending',
      is_verified: false,
      rating: 0.00,
      total_products: 0,
      total_sales: 0.00,
      created_at: new Date(),
      updated_at: new Date()
    };
    
    vendors.push(newVendor);
    
    logger.info(`New vendor registered: ${business_name} (${email})`);
    
    res.status(201).json({
      success: true,
      message: 'Vendor registration successful. Your account will be reviewed and activated soon.',
      data: {
        id: newVendor.id,
        business_name: newVendor.business_name,
        status: newVendor.status
      }
    });
  } catch (error) {
    logger.error('Error registering vendor:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update vendor profile (vendor only)
router.put('/:id', auth, [
  body('display_name').optional().isLength({ min: 2 }).withMessage('Display name must be at least 2 characters'),
  body('description').optional().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('phone').optional().notEmpty().withMessage('Phone number cannot be empty'),
  body('website').optional().isURL().withMessage('Valid website URL is required')
], async (req, res) => {
  try {
    // Check if user is the vendor or admin
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const vendor = vendors.find(v => v.id === req.params.id);
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    // Update allowed fields
    const allowedFields = ['display_name', 'description', 'phone', 'website', 'address', 'social_media'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        vendor[field] = req.body[field];
      }
    });
    
    vendor.updated_at = new Date();
    
    logger.info(`Vendor profile updated: ${vendor.business_name}`);
    
    res.json({
      success: true,
      message: 'Vendor profile updated successfully',
      data: vendor
    });
  } catch (error) {
    logger.error('Error updating vendor profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update vendor status (admin only)
router.patch('/:id/status', auth, [
  body('status').isIn(['pending', 'active', 'suspended', 'inactive']).withMessage('Invalid status'),
  body('verification_notes').optional().isString().withMessage('Verification notes must be a string')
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
    
    const { status, verification_notes } = req.body;
    const vendor = vendors.find(v => v.id === req.params.id);
    
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    vendor.status = status;
    
    if (status === 'active' && !vendor.is_verified) {
      vendor.is_verified = true;
      vendor.verification_date = new Date();
    }
    
    if (verification_notes) {
      vendor.verification_notes = verification_notes;
    }
    
    vendor.updated_at = new Date();
    
    logger.info(`Vendor ${vendor.business_name} status updated to: ${status}`);
    
    res.json({
      success: true,
      message: 'Vendor status updated successfully',
      data: vendor
    });
  } catch (error) {
    logger.error('Error updating vendor status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get vendor analytics (vendor only)
router.get('/:id/analytics', auth, async (req, res) => {
  try {
    // Check if user is the vendor or admin
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const vendor = vendors.find(v => v.id === req.params.id);
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    // Mock analytics data - replace with actual database queries
    const analytics = {
      total_products: vendor.total_products,
      total_sales: vendor.total_sales,
      average_rating: vendor.rating,
      monthly_sales: [
        { month: 'Jan', sales: 15000 },
        { month: 'Feb', sales: 18000 },
        { month: 'Mar', sales: 22000 }
      ],
      top_products: [
        { name: 'Traditional Lehenga', sales: 5000 },
        { name: 'Designer Saree', sales: 4500 }
      ]
    };
    
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    logger.error('Error fetching vendor analytics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
