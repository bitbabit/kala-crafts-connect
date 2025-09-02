const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');

// Mock data for now - replace with actual database operations
let wishlistItems = [
  {
    id: 'wish-1',
    customer_id: 'user-1',
    product_id: 'prod-1',
    notes: 'Perfect for wedding season',
    priority: 'high',
    notify_on_sale: true,
    notify_on_restock: true,
    created_at: new Date()
  }
];

// Get user's wishlist
router.get('/', auth, async (req, res) => {
  try {
    const userWishlist = wishlistItems.filter(item => item.customer_id === req.user.id);
    
    // Mock product details - replace with actual database join
    const wishlistWithProducts = userWishlist.map(item => ({
      ...item,
      product: {
        id: item.product_id,
        name: 'Traditional Lehenga',
        price: 2999.00,
        image: 'https://picsum.photos/300/400',
        in_stock: true
      }
    }));
    
    res.json({
      success: true,
      data: wishlistWithProducts,
      total: wishlistWithProducts.length
    });
  } catch (error) {
    logger.error('Error fetching wishlist:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add item to wishlist
router.post('/', auth, [
  body('product_id').notEmpty().withMessage('Product ID is required'),
  body('notes').optional().isLength({ max: 500 }).withMessage('Notes must be less than 500 characters'),
  body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid priority level'),
  body('notify_on_sale').optional().isBoolean().withMessage('Notify on sale must be boolean'),
  body('notify_on_restock').optional().isBoolean().withMessage('Notify on restock must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const { product_id, notes, priority, notify_on_sale, notify_on_restock } = req.body;
    
    // Check if item already exists in wishlist
    const existingItem = wishlistItems.find(
      item => item.customer_id === req.user.id && item.product_id === product_id
    );
    
    if (existingItem) {
      return res.status(400).json({ error: 'Product already in wishlist' });
    }
    
    // Check if product exists (mock check - replace with actual database query)
    // const product = await Product.findByPk(product_id);
    // if (!product) {
    //   return res.status(404).json({ error: 'Product not found' });
    // }
    
    const newWishlistItem = {
      id: `wish-${Date.now()}`,
      customer_id: req.user.id,
      product_id,
      notes: notes || null,
      priority: priority || 'medium',
      notify_on_sale: notify_on_sale !== undefined ? notify_on_sale : true,
      notify_on_restock: notify_on_restock !== undefined ? notify_on_restock : true,
      created_at: new Date(),
      updated_at: new Date()
    };
    
    wishlistItems.push(newWishlistItem);
    
    logger.info(`Product ${product_id} added to wishlist for user ${req.user.id}`);
    
    res.status(201).json({
      success: true,
      message: 'Product added to wishlist successfully',
      data: newWishlistItem
    });
  } catch (error) {
    logger.error('Error adding to wishlist:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update wishlist item
router.put('/:id', auth, [
  body('notes').optional().isLength({ max: 500 }).withMessage('Notes must be less than 500 characters'),
  body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid priority level'),
  body('notify_on_sale').optional().isBoolean().withMessage('Notify on sale must be boolean'),
  body('notify_on_restock').optional().isBoolean().withMessage('Notify on restock must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const wishlistItem = wishlistItems.find(item => item.id === req.params.id);
    
    if (!wishlistItem) {
      return res.status(404).json({ error: 'Wishlist item not found' });
    }
    
    // Check if user owns this wishlist item
    if (wishlistItem.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const { notes, priority, notify_on_sale, notify_on_restock } = req.body;
    
    // Update allowed fields
    if (notes !== undefined) wishlistItem.notes = notes;
    if (priority !== undefined) wishlistItem.priority = priority;
    if (notify_on_sale !== undefined) wishlistItem.notify_on_sale = notify_on_sale;
    if (notify_on_restock !== undefined) wishlistItem.notify_on_restock = notify_on_restock;
    
    wishlistItem.updated_at = new Date();
    
    logger.info(`Wishlist item ${req.params.id} updated for user ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Wishlist item updated successfully',
      data: wishlistItem
    });
  } catch (error) {
    logger.error('Error updating wishlist item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove item from wishlist
router.delete('/:id', auth, async (req, res) => {
  try {
    const wishlistItem = wishlistItems.find(item => item.id === req.params.id);
    
    if (!wishlistItem) {
      return res.status(404).json({ error: 'Wishlist item not found' });
    }
    
    // Check if user owns this wishlist item
    if (wishlistItem.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Remove item
    const index = wishlistItems.findIndex(item => item.id === req.params.id);
    wishlistItems.splice(index, 1);
    
    logger.info(`Product ${wishlistItem.product_id} removed from wishlist for user ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Product removed from wishlist successfully'
    });
  } catch (error) {
    logger.error('Error removing from wishlist:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove multiple items from wishlist
router.delete('/', auth, [
  body('product_ids').isArray().withMessage('Product IDs must be an array'),
  body('product_ids.*').notEmpty().withMessage('Product ID cannot be empty')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const { product_ids } = req.body;
    
    // Remove items that belong to the user
    const removedCount = wishlistItems.filter(item => 
      item.customer_id === req.user.id && product_ids.includes(item.product_id)
    ).length;
    
    wishlistItems = wishlistItems.filter(item => 
      !(item.customer_id === req.user.id && product_ids.includes(item.product_id))
    );
    
    logger.info(`${removedCount} products removed from wishlist for user ${req.user.id}`);
    
    res.json({
      success: true,
      message: `${removedCount} products removed from wishlist successfully`
    });
  } catch (error) {
    logger.error('Error removing multiple items from wishlist:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Move wishlist item to cart
router.post('/:id/move-to-cart', auth, async (req, res) => {
  try {
    const wishlistItem = wishlistItems.find(item => item.id === req.params.id);
    
    if (!wishlistItem) {
      return res.status(404).json({ error: 'Wishlist item not found' });
    }
    
    // Check if user owns this wishlist item
    if (wishlistItem.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Mock cart addition - replace with actual cart API call
    // await addToCart(req.user.id, wishlistItem.product_id, 1);
    
    // Remove from wishlist
    const index = wishlistItems.findIndex(item => item.id === req.params.id);
    wishlistItems.splice(index, 1);
    
    logger.info(`Product ${wishlistItem.product_id} moved from wishlist to cart for user ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Product moved to cart successfully'
    });
  } catch (error) {
    logger.error('Error moving item to cart:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get wishlist count
router.get('/count', auth, async (req, res) => {
  try {
    const count = wishlistItems.filter(item => item.customer_id === req.user.id).length;
    
    res.json({
      success: true,
      data: { count }
    });
  } catch (error) {
    logger.error('Error fetching wishlist count:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
