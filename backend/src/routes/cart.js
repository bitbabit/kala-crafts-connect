const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const { sequelize } = require('../database/connection');
const config = require('../config');
const logger = require('../utils/logger');
const authMiddleware = require('../middleware/auth');
const { rateLimiters } = require('../middleware/rateLimiter');
const { 
  asyncHandler, 
  ValidationError, 
  NotFoundError,
  ConflictError 
} = require('../middleware/errorHandler');

const router = express.Router();

// Apply cart rate limiter and session middleware
router.use(rateLimiters.cart);
router.use(authMiddleware.session);

/**
 * @route   GET /api/cart
 * @desc    Get user's cart items
 * @access  Public (with session)
 */
router.get('/', asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const sessionId = req.sessionId;

  // Get cart items
  const cartQuery = `
    SELECT 
      ci.id,
      ci.quantity,
      ci.customization,
      ci.added_at,
      p.id as product_id,
      p.sku,
      p.name,
      p.slug,
      p.price,
      p.weight,
      p.type,
      -- Get product images
      COALESCE(
        (SELECT jsonb_agg(DISTINCT ma.key) 
         FROM product_attribute_values pav 
         JOIN media_assets ma ON pav.value_uuid = ma.id 
         JOIN attributes a ON pav.attribute_id = a.id 
         WHERE pav.product_id = p.id AND a.code = 'images'
         LIMIT 3),
        '[]'::jsonb
      ) as images,
      -- Get variant details if applicable
      pv.id as variant_id,
      pv.name as variant_name,
      pv.variant_attributes,
      pv.price as variant_price,
      -- Get vendor details
      v.id as vendor_id,
      v.business_name as vendor_name,
      vp.vendor_price,
      vp.stock_quantity,
      vp.production_time_days,
      vp.is_custom_made,
      -- Calculate item total
      CASE 
        WHEN pv.price IS NOT NULL THEN pv.price * ci.quantity
        WHEN vp.vendor_price IS NOT NULL THEN vp.vendor_price * ci.quantity
        ELSE p.price * ci.quantity
      END as item_total
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    LEFT JOIN product_variants pv ON ci.variant_id = pv.id
    LEFT JOIN vendors v ON ci.vendor_id = v.id
    LEFT JOIN vendor_products vp ON (ci.vendor_id = vp.vendor_id AND ci.product_id = vp.product_id)
    WHERE (ci.user_id = $1 OR ci.session_id = $2)
    AND p.status = 'published'
    ORDER BY ci.added_at DESC
  `;

  const cartItems = await sequelize.query(cartQuery, {
    bind: [userId, sessionId],
    type: sequelize.QueryTypes.SELECT
  });

  // Calculate cart totals
  const subtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.item_total), 0);
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalWeight = cartItems.reduce((sum, item) => sum + (item.weight * item.quantity), 0);

  // Calculate shipping (free above threshold)
  const shippingCost = subtotal >= config.FREE_SHIPPING_THRESHOLD ? 0 : config.DEFAULT_SHIPPING_RATE;

  // Calculate tax
  const taxAmount = subtotal * (config.DEFAULT_TAX_RATE / 100);

  // Total
  const total = subtotal + shippingCost + taxAmount;

  res.json({
    success: true,
    data: {
      items: cartItems.map(item => ({
        id: item.id,
        product: {
          id: item.product_id,
          sku: item.sku,
          name: item.name,
          slug: item.slug,
          price: parseFloat(item.price),
          weight: parseFloat(item.weight) || 0,
          type: item.type,
          images: item.images || []
        },
        variant: item.variant_id ? {
          id: item.variant_id,
          name: item.variant_name,
          attributes: item.variant_attributes,
          price: parseFloat(item.variant_price)
        } : null,
        vendor: item.vendor_id ? {
          id: item.vendor_id,
          name: item.vendor_name,
          price: parseFloat(item.vendor_price),
          stockQuantity: item.stock_quantity,
          productionTimeDays: item.production_time_days,
          isCustomMade: item.is_custom_made
        } : null,
        quantity: item.quantity,
        customization: item.customization || {},
        unitPrice: parseFloat(item.variant_price || item.vendor_price || item.price),
        itemTotal: parseFloat(item.item_total),
        addedAt: item.added_at
      })),
      summary: {
        totalItems,
        subtotal: parseFloat(subtotal.toFixed(2)),
        shippingCost: parseFloat(shippingCost.toFixed(2)),
        taxAmount: parseFloat(taxAmount.toFixed(2)),
        total: parseFloat(total.toFixed(2)),
        totalWeight: parseFloat(totalWeight.toFixed(2)),
        freeShippingThreshold: config.FREE_SHIPPING_THRESHOLD,
        currency: config.CURRENCY
      }
    }
  });
}));

/**
 * @route   POST /api/cart/add
 * @desc    Add item to cart
 * @access  Public (with session)
 */
router.post('/add', [
  body('productId').isUUID().withMessage('Product ID must be a valid UUID'),
  body('quantity').isInt({ min: 1, max: 10 }).withMessage('Quantity must be between 1 and 10'),
  body('variantId').optional().isUUID().withMessage('Variant ID must be a valid UUID'),
  body('vendorId').optional().isUUID().withMessage('Vendor ID must be a valid UUID'),
  body('customization').optional().isObject().withMessage('Customization must be an object')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { productId, quantity, variantId, vendorId, customization = {} } = req.body;
  const userId = req.user?.id;
  const sessionId = req.sessionId;

  // Verify product exists and is available
  const [products] = await sequelize.query(
    'SELECT id, name, type, status FROM products WHERE id = $1',
    { bind: [productId], type: sequelize.QueryTypes.SELECT }
  );

  if (!products.length) {
    throw new NotFoundError('Product not found');
  }

  const product = products[0];
  if (product.status !== 'published') {
    throw new ConflictError('Product is not available for purchase');
  }

  // Verify variant if provided
  if (variantId) {
    const [variants] = await sequelize.query(
      'SELECT id FROM product_variants WHERE id = $1 AND parent_id = $2 AND is_active = true',
      { bind: [variantId, productId], type: sequelize.QueryTypes.SELECT }
    );

    if (!variants.length) {
      throw new NotFoundError('Product variant not found');
    }
  }

  // Verify vendor if provided
  if (vendorId) {
    const [vendors] = await sequelize.query(
      `SELECT vp.vendor_id, vp.stock_quantity 
       FROM vendor_products vp 
       JOIN vendors v ON vp.vendor_id = v.id 
       WHERE vp.vendor_id = $1 AND vp.product_id = $2 AND vp.status = 'active'`,
      { bind: [vendorId, productId], type: sequelize.QueryTypes.SELECT }
    );

    if (!vendors.length) {
      throw new NotFoundError('Vendor product not found');
    }

    const vendor = vendors[0];
    if (vendor.stock_quantity !== null && vendor.stock_quantity < quantity) {
      throw new ConflictError('Insufficient stock available');
    }
  }

  // Check if item already exists in cart
  const [existingItems] = await sequelize.query(
    `SELECT id, quantity FROM cart_items 
     WHERE (user_id = $1 OR session_id = $2) 
     AND product_id = $3 
     AND (variant_id = $4 OR (variant_id IS NULL AND $4 IS NULL))
     AND (vendor_id = $5 OR (vendor_id IS NULL AND $5 IS NULL))`,
    { 
      bind: [userId, sessionId, productId, variantId, vendorId], 
      type: sequelize.QueryTypes.SELECT 
    }
  );

  let cartItemId;

  if (existingItems.length > 0) {
    // Update existing item quantity
    const existingItem = existingItems[0];
    const newQuantity = existingItem.quantity + quantity;

    // Check max quantity limit
    if (newQuantity > 10) {
      throw new ConflictError('Maximum quantity limit exceeded');
    }

    await sequelize.query(
      'UPDATE cart_items SET quantity = $1, customization = $2, updated_at = NOW() WHERE id = $3',
      { 
        bind: [newQuantity, JSON.stringify(customization), existingItem.id], 
        type: sequelize.QueryTypes.UPDATE 
      }
    );

    cartItemId = existingItem.id;

    logger.logBusinessEvent('CART_ITEM_UPDATED', {
      cartItemId: existingItem.id,
      productId,
      variantId,
      vendorId,
      oldQuantity: existingItem.quantity,
      newQuantity,
      userId,
      sessionId
    });
  } else {
    // Add new item to cart
    cartItemId = uuidv4();

    await sequelize.query(
      `INSERT INTO cart_items (id, user_id, session_id, product_id, variant_id, vendor_id, quantity, customization) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      { 
        bind: [cartItemId, userId, sessionId, productId, variantId, vendorId, quantity, JSON.stringify(customization)], 
        type: sequelize.QueryTypes.INSERT 
      }
    );

    logger.logBusinessEvent('CART_ITEM_ADDED', {
      cartItemId,
      productId,
      variantId,
      vendorId,
      quantity,
      userId,
      sessionId
    });
  }

  res.status(201).json({
    success: true,
    message: 'Item added to cart successfully',
    data: {
      cartItemId
    }
  });
}));

/**
 * @route   PUT /api/cart/:itemId
 * @desc    Update cart item quantity
 * @access  Public (with session)
 */
router.put('/:itemId', [
  param('itemId').isUUID().withMessage('Cart item ID must be a valid UUID'),
  body('quantity').isInt({ min: 1, max: 10 }).withMessage('Quantity must be between 1 and 10')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { itemId } = req.params;
  const { quantity } = req.body;
  const userId = req.user?.id;
  const sessionId = req.sessionId;

  // Verify cart item belongs to user/session
  const [cartItems] = await sequelize.query(
    'SELECT id, quantity FROM cart_items WHERE id = $1 AND (user_id = $2 OR session_id = $3)',
    { bind: [itemId, userId, sessionId], type: sequelize.QueryTypes.SELECT }
  );

  if (!cartItems.length) {
    throw new NotFoundError('Cart item not found');
  }

  const oldQuantity = cartItems[0].quantity;

  // Update quantity
  await sequelize.query(
    'UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2',
    { bind: [quantity, itemId], type: sequelize.QueryTypes.UPDATE }
  );

  logger.logBusinessEvent('CART_ITEM_QUANTITY_UPDATED', {
    cartItemId: itemId,
    oldQuantity,
    newQuantity: quantity,
    userId,
    sessionId
  });

  res.json({
    success: true,
    message: 'Cart item updated successfully'
  });
}));

/**
 * @route   DELETE /api/cart/:itemId
 * @desc    Remove item from cart
 * @access  Public (with session)
 */
router.delete('/:itemId', [
  param('itemId').isUUID().withMessage('Cart item ID must be a valid UUID')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { itemId } = req.params;
  const userId = req.user?.id;
  const sessionId = req.sessionId;

  // Verify and delete cart item
  const result = await sequelize.query(
    'DELETE FROM cart_items WHERE id = $1 AND (user_id = $2 OR session_id = $3)',
    { bind: [itemId, userId, sessionId], type: sequelize.QueryTypes.DELETE }
  );

  if (result[1] === 0) {
    throw new NotFoundError('Cart item not found');
  }

  logger.logBusinessEvent('CART_ITEM_REMOVED', {
    cartItemId: itemId,
    userId,
    sessionId
  });

  res.json({
    success: true,
    message: 'Item removed from cart successfully'
  });
}));

/**
 * @route   DELETE /api/cart
 * @desc    Clear all cart items
 * @access  Public (with session)
 */
router.delete('/', asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const sessionId = req.sessionId;

  // Delete all cart items for user/session
  const result = await sequelize.query(
    'DELETE FROM cart_items WHERE user_id = $1 OR session_id = $2',
    { bind: [userId, sessionId], type: sequelize.QueryTypes.DELETE }
  );

  logger.logBusinessEvent('CART_CLEARED', {
    itemsRemoved: result[1],
    userId,
    sessionId
  });

  res.json({
    success: true,
    message: 'Cart cleared successfully',
    data: {
      itemsRemoved: result[1]
    }
  });
}));

/**
 * @route   POST /api/cart/merge
 * @desc    Merge session cart with user cart after login
 * @access  Private
 */
router.post('/merge', authMiddleware.required, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const sessionId = req.sessionId;

  // Get session cart items
  const sessionItems = await sequelize.query(
    'SELECT * FROM cart_items WHERE session_id = $1 AND user_id IS NULL',
    { bind: [sessionId], type: sequelize.QueryTypes.SELECT }
  );

  if (sessionItems.length === 0) {
    return res.json({
      success: true,
      message: 'No session items to merge'
    });
  }

  let mergedCount = 0;
  let updatedCount = 0;

  for (const sessionItem of sessionItems) {
    // Check if user already has this item
    const [existingUserItems] = await sequelize.query(
      `SELECT id, quantity FROM cart_items 
       WHERE user_id = $1 
       AND product_id = $2 
       AND (variant_id = $3 OR (variant_id IS NULL AND $3 IS NULL))
       AND (vendor_id = $4 OR (vendor_id IS NULL AND $4 IS NULL))`,
      { 
        bind: [userId, sessionItem.product_id, sessionItem.variant_id, sessionItem.vendor_id], 
        type: sequelize.QueryTypes.SELECT 
      }
    );

    if (existingUserItems.length > 0) {
      // Update existing user item quantity
      const existingItem = existingUserItems[0];
      const newQuantity = Math.min(existingItem.quantity + sessionItem.quantity, 10);

      await sequelize.query(
        'UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2',
        { bind: [newQuantity, existingItem.id], type: sequelize.QueryTypes.UPDATE }
      );

      updatedCount++;
    } else {
      // Add session item to user cart
      await sequelize.query(
        'UPDATE cart_items SET user_id = $1, session_id = NULL WHERE id = $2',
        { bind: [userId, sessionItem.id], type: sequelize.QueryTypes.UPDATE }
      );

      mergedCount++;
    }
  }

  // Remove any remaining session items
  await sequelize.query(
    'DELETE FROM cart_items WHERE session_id = $1 AND user_id IS NULL',
    { bind: [sessionId], type: sequelize.QueryTypes.DELETE }
  );

  logger.logBusinessEvent('CART_MERGED', {
    userId,
    sessionId,
    mergedCount,
    updatedCount
  });

  res.json({
    success: true,
    message: 'Cart merged successfully',
    data: {
      mergedItems: mergedCount,
      updatedItems: updatedCount
    }
  });
}));

/**
 * @route   POST /api/cart/validate
 * @desc    Validate cart items (stock, pricing, availability)
 * @access  Public (with session)
 */
router.post('/validate', asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const sessionId = req.sessionId;

  // Get all cart items with current product data
  const cartQuery = `
    SELECT 
      ci.id,
      ci.quantity,
      ci.product_id,
      ci.variant_id,
      ci.vendor_id,
      p.status as product_status,
      p.price as current_price,
      pv.price as variant_price,
      vp.vendor_price,
      vp.stock_quantity,
      vp.status as vendor_status
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    LEFT JOIN product_variants pv ON ci.variant_id = pv.id
    LEFT JOIN vendor_products vp ON (ci.vendor_id = vp.vendor_id AND ci.product_id = vp.product_id)
    WHERE (ci.user_id = $1 OR ci.session_id = $2)
  `;

  const cartItems = await sequelize.query(cartQuery, {
    bind: [userId, sessionId],
    type: sequelize.QueryTypes.SELECT
  });

  const issues = [];
  const validItems = [];

  for (const item of cartItems) {
    const itemIssues = [];

    // Check product availability
    if (item.product_status !== 'published') {
      itemIssues.push({
        type: 'unavailable',
        message: 'Product is no longer available'
      });
    }

    // Check vendor status
    if (item.vendor_id && item.vendor_status !== 'active') {
      itemIssues.push({
        type: 'vendor_inactive',
        message: 'Vendor is no longer active'
      });
    }

    // Check stock
    if (item.stock_quantity !== null && item.stock_quantity < item.quantity) {
      itemIssues.push({
        type: 'insufficient_stock',
        message: `Only ${item.stock_quantity} items available`,
        availableQuantity: item.stock_quantity
      });
    }

    if (itemIssues.length > 0) {
      issues.push({
        cartItemId: item.id,
        productId: item.product_id,
        issues: itemIssues
      });
    } else {
      validItems.push(item.id);
    }
  }

  res.json({
    success: true,
    data: {
      isValid: issues.length === 0,
      validItems,
      issues,
      totalItems: cartItems.length
    }
  });
}));

module.exports = router;
