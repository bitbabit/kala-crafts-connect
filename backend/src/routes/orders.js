const express = require('express');
const router = express.Router();
const { body, param, query, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');
const { sequelize } = require('../database/connection');

// Mock data for now - replace with actual database operations
let orders = [
  {
    id: '1',
    order_number: 'ORD-001',
    customer_id: 'user-1',
    status: 'confirmed',
    order_type: 'ready_made',
    total_amount: 2999.00,
    items: [
      {
        product_id: 'prod-1',
        name: 'Traditional Lehenga',
        quantity: 1,
        price: 2999.00,
        vendor_id: 'vendor-1'
      }
    ],
    vendor_orders: [
      {
        vendor_id: 'vendor-1',
        status: 'confirmed',
        total: 2999.00,
        items: [
          {
            product_id: 'prod-1',
            quantity: 1,
            price: 2999.00
          }
        ]
      }
    ],
    created_at: new Date()
  }
];

// Get all orders (admin only)
router.get('/', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const { 
      status, 
      order_type, 
      vendor_id, 
      date_from, 
      date_to,
      page = 1,
      limit = 20
    } = req.query;
    
    let filteredOrders = [...orders];
    
    // Apply filters
    if (status) {
      filteredOrders = filteredOrders.filter(o => o.status === status);
    }
    
    if (order_type) {
      filteredOrders = filteredOrders.filter(o => o.order_type === order_type);
    }
    
    if (vendor_id) {
      filteredOrders = filteredOrders.filter(o => 
        o.vendor_orders.some(vo => vo.vendor_id === vendor_id)
      );
    }
    
    if (date_from) {
      const fromDate = new Date(date_from);
      filteredOrders = filteredOrders.filter(o => new Date(o.created_at) >= fromDate);
    }
    
    if (date_to) {
      const toDate = new Date(date_to);
      filteredOrders = filteredOrders.filter(o => new Date(o.created_at) <= toDate);
    }
    
    // Apply pagination
    const offset = (page - 1) * limit;
    const paginatedOrders = filteredOrders.slice(offset, offset + parseInt(limit));
    
    res.json({
      success: true,
      data: paginatedOrders,
      total: filteredOrders.length,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(filteredOrders.length / limit)
    });
  } catch (error) {
    logger.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get orders for specific customer
router.get('/my-orders', auth, async (req, res) => {
  try {
    const { 
      status, 
      order_type,
      page = 1,
      limit = 20
    } = req.query;
    
    let customerOrders = orders.filter(order => order.customer_id === req.user.id);
    
    // Apply filters
    if (status) {
      customerOrders = customerOrders.filter(o => o.status === status);
    }
    
    if (order_type) {
      customerOrders = customerOrders.filter(o => o.order_type === order_type);
    }
    
    // Apply pagination
    const offset = (page - 1) * limit;
    const paginatedOrders = customerOrders.slice(offset, offset + parseInt(limit));
    
    res.json({
      success: true,
      data: paginatedOrders,
      total: customerOrders.length,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(customerOrders.length / limit)
    });
  } catch (error) {
    logger.error('Error fetching customer orders:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get specific order
router.get('/:id', auth, async (req, res) => {
  try {
    const order = orders.find(o => o.id === req.params.id);
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    // Check if user owns this order or is admin
    if (order.customer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    logger.error('Error fetching order:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new order
router.post('/', auth, [
  body('items').isArray().notEmpty().withMessage('Items are required'),
  body('items.*.product_id').notEmpty().withMessage('Product ID is required'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('shipping_address').isObject().notEmpty().withMessage('Shipping address is required'),
  body('billing_address').isObject().notEmpty().withMessage('Billing address is required'),
  body('order_type').isIn(['ready_made', 'custom']).withMessage('Order type must be ready_made or custom'),
  body('payment_method').isIn(['cod', 'online', 'bank_transfer']).withMessage('Invalid payment method')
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
      items,
      shipping_address,
      billing_address,
      order_type,
      payment_method,
      customer_notes,
      estimated_delivery
    } = req.body;

    // Calculate order totals
    let subtotal = 0;
    const vendorOrders = new Map();

    // Process items and group by vendor
    for (const item of items) {
      // Mock product data - replace with actual database query
      const product = {
        id: item.product_id,
        name: `Product ${item.product_id}`,
        price: 999.00, // Mock price
        vendor_id: 'vendor-1' // Mock vendor
      };

      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;

      // Group by vendor
      if (!vendorOrders.has(product.vendor_id)) {
        vendorOrders.set(product.vendor_id, {
          vendor_id: product.vendor_id,
          status: 'pending',
          total: 0,
          items: []
        });
      }

      const vendorOrder = vendorOrders.get(product.vendor_id);
      vendorOrder.total += itemTotal;
      vendorOrder.items.push({
        product_id: item.product_id,
        name: product.name,
        quantity: item.quantity,
        price: product.price,
        total: itemTotal
      });
    }

    // Calculate additional costs
    const tax_amount = subtotal * 0.18; // 18% GST
    const shipping_amount = order_type === 'custom' ? 500 : 200; // Custom orders cost more to ship
    const total_amount = subtotal + tax_amount + shipping_amount;

    // Create order
    const newOrder = {
      id: uuidv4(),
      order_number: `ORD-${Date.now()}`,
      customer_id: req.user.id,
      status: 'pending',
      order_type,
      subtotal,
      tax_amount,
      shipping_amount,
      total_amount,
      payment_method,
      payment_status: 'pending',
      shipping_address,
      billing_address,
      items: items.map(item => ({
        ...item,
        price: 999.00, // Mock price
        total: 999.00 * item.quantity
      })),
      vendor_orders: Array.from(vendorOrders.values()),
      customer_notes,
      estimated_delivery: estimated_delivery || new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days default
      created_at: new Date()
    };

    orders.push(newOrder);

    logger.info(`Order created: ${newOrder.order_number} by user ${req.user.id}`);

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: newOrder
    });
  } catch (error) {
    logger.error('Error creating order:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update order status (admin only)
router.patch('/:id/status', auth, [
  body('status').isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned']).withMessage('Invalid status'),
  body('notes').optional().isString().withMessage('Notes must be a string'),
  body('tracking_number').optional().isString().withMessage('Tracking number must be a string'),
  body('estimated_delivery').optional().isISO8601().withMessage('Estimated delivery must be a valid date')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin only.' });
    }

    const { id } = req.params;
    const { status, notes, tracking_number, estimated_delivery } = req.body;

    const order = orders.find(o => o.id === id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Update order status
    order.status = status;
    order.updated_at = new Date();

    if (notes) {
      order.admin_notes = notes;
    }

    if (tracking_number) {
      order.tracking_number = tracking_number;
    }

    if (estimated_delivery) {
      order.estimated_delivery = new Date(estimated_delivery);
    }

    // Update vendor order statuses based on main order status
    if (['processing', 'shipped', 'delivered'].includes(status)) {
      order.vendor_orders.forEach(vo => {
        vo.status = status;
      });
    }

    logger.info(`Order status updated: ${id} to ${status} by admin ${req.user.id}`);

    res.json({
      success: true,
      message: 'Order status updated successfully',
      data: order
    });
  } catch (error) {
    logger.error('Error updating order status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Cancel order
router.patch('/:id/cancel', auth, [
  body('reason').isString().notEmpty().withMessage('Cancellation reason is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { id } = req.params;
    const { reason } = req.body;

    const order = orders.find(o => o.id === id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Check if user owns this order or is admin
    if (order.customer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check if order can be cancelled
    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({ error: 'Order cannot be cancelled in current status' });
    }

    // Update order
    order.status = 'cancelled';
    order.cancellation_reason = reason;
    order.cancelled_at = new Date();
    order.updated_at = new Date();

    // Update vendor order statuses
    order.vendor_orders.forEach(vo => {
      vo.status = 'cancelled';
    });

    logger.info(`Order cancelled: ${id} by user ${req.user.id}`);

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      data: order
    });
  } catch (error) {
    logger.error('Error cancelling order:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get order analytics (admin only)
router.get('/analytics/summary', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin only.' });
    }

    const { period = '30d' } = req.query;
    
    // Calculate date range
    const endDate = new Date();
    let startDate = new Date();
    
    switch (period) {
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(endDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(endDate.getDate() - 30);
    }

    // Filter orders by date range
    const periodOrders = orders.filter(o => {
      const orderDate = new Date(o.created_at);
      return orderDate >= startDate && orderDate <= endDate;
    });

    // Calculate analytics
    const totalOrders = periodOrders.length;
    const totalRevenue = periodOrders.reduce((sum, o) => sum + o.total_amount, 0);
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    
    const statusCounts = {};
    const orderTypeCounts = {};
    
    periodOrders.forEach(order => {
      statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
      orderTypeCounts[order.order_type] = (orderTypeCounts[order.order_type] || 0) + 1;
    });

    // Top vendors by orders
    const vendorStats = {};
    periodOrders.forEach(order => {
      order.vendor_orders.forEach(vo => {
        if (!vendorStats[vo.vendor_id]) {
          vendorStats[vo.vendor_id] = { orders: 0, revenue: 0 };
        }
        vendorStats[vo.vendor_id].orders += 1;
        vendorStats[vo.vendor_id].revenue += vo.total;
      });
    });

    const topVendors = Object.entries(vendorStats)
      .map(([vendorId, stats]) => ({ vendor_id: vendorId, ...stats }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        period,
        date_range: {
          start: startDate.toISOString(),
          end: endDate.toISOString()
        },
        summary: {
          total_orders: totalOrders,
          total_revenue: totalRevenue,
          average_order_value: averageOrderValue
        },
        status_distribution: statusCounts,
        order_type_distribution: orderTypeCounts,
        top_vendors: topVendors
      }
    });
  } catch (error) {
    logger.error('Error fetching order analytics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get vendor orders
router.get('/vendor/:vendorId', auth, async (req, res) => {
  try {
    const { vendorId } = req.params;
    const { status, page = 1, limit = 20 } = req.query;

    // Check if user is vendor or admin
    if (req.user.role !== 'admin' && req.user.vendor_id !== vendorId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    let vendorOrders = [];
    
    // Extract vendor orders from all orders
    orders.forEach(order => {
      const vendorOrder = order.vendor_orders.find(vo => vo.vendor_id === vendorId);
      if (vendorOrder) {
        vendorOrders.push({
          order_id: order.id,
          order_number: order.order_number,
          customer_id: order.customer_id,
          status: vendorOrder.status,
          total: vendorOrder.total,
          items: vendorOrder.items,
          order_date: order.created_at,
          estimated_delivery: order.estimated_delivery
        });
      }
    });

    // Apply status filter
    if (status) {
      vendorOrders = vendorOrders.filter(vo => vo.status === status);
    }

    // Apply pagination
    const offset = (page - 1) * limit;
    const paginatedOrders = vendorOrders.slice(offset, offset + parseInt(limit));

    res.json({
      success: true,
      data: paginatedOrders,
      total: vendorOrders.length,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(vendorOrders.length / limit)
    });
  } catch (error) {
    logger.error('Error fetching vendor orders:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update vendor order status
router.patch('/vendor/:vendorId/:orderId', auth, [
  body('status').isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered']).withMessage('Invalid status'),
  body('notes').optional().isString().withMessage('Notes must be a string'),
  body('tracking_number').optional().isString().withMessage('Tracking number must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { vendorId, orderId } = req.params;
    const { status, notes, tracking_number } = req.body;

    // Check if user is vendor or admin
    if (req.user.role !== 'admin' && req.user.vendor_id !== vendorId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const order = orders.find(o => o.id === orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const vendorOrder = order.vendor_orders.find(vo => vo.vendor_id === vendorId);
    if (!vendorOrder) {
      return res.status(404).json({ error: 'Vendor order not found' });
    }

    // Update vendor order status
    vendorOrder.status = status;
    vendorOrder.updated_at = new Date();

    if (notes) {
      vendorOrder.vendor_notes = notes;
    }

    if (tracking_number) {
      vendorOrder.tracking_number = tracking_number;
    }

    // Update main order status if all vendor orders are in same status
    const allVendorOrdersSameStatus = order.vendor_orders.every(vo => vo.status === status);
    if (allVendorOrdersSameStatus && ['processing', 'shipped', 'delivered'].includes(status)) {
      order.status = status;
      order.updated_at = new Date();
    }

    logger.info(`Vendor order status updated: ${orderId} for vendor ${vendorId} to ${status} by user ${req.user.id}`);

    res.json({
      success: true,
      message: 'Vendor order status updated successfully',
      data: {
        order_id: orderId,
        vendor_id: vendorId,
        status,
        vendor_order: vendorOrder
      }
    });
  } catch (error) {
    logger.error('Error updating vendor order status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
