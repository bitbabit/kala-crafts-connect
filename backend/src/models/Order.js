const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  order_number: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  customer_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  // Order status and type
  status: {
    type: DataTypes.ENUM(
      'pending', 'confirmed', 'processing', 'shipped', 
      'delivered', 'cancelled', 'refunded', 'returned'
    ),
    defaultValue: 'pending'
  },
  order_type: {
    type: DataTypes.ENUM('ready_made', 'custom', 'mixed'),
    defaultValue: 'ready_made'
  },
  // Pricing and totals
  subtotal: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false
  },
  tax_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00
  },
  shipping_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00
  },
  discount_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00
  },
  total_amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false
  },
  // Payment information
  payment_method: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  payment_status: {
    type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
    defaultValue: 'pending'
  },
  transaction_id: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  // Shipping information
  shipping_address: {
    type: DataTypes.JSONB,
    allowNull: false,
    comment: 'Shipping address details'
  },
  billing_address: {
    type: DataTypes.JSONB,
    allowNull: false,
    comment: 'Billing address details'
  },
  shipping_method: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  tracking_number: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  // Order details and notes
  items: {
    type: DataTypes.JSONB,
    allowNull: false,
    comment: 'Array of order items with product details, quantity, price'
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  customer_notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // Timestamps and delivery
  order_date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  estimated_delivery: {
    type: DataTypes.DATE,
    allowNull: true
  },
  actual_delivery: {
    type: DataTypes.DATE,
    allowNull: true
  },
  // Vendor information for marketplace
  vendor_orders: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of vendor-specific order details'
  },
  // Timestamps
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'orders',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      fields: ['order_number']
    },
    {
      fields: ['customer_id']
    },
    {
      fields: ['status']
    },
    {
      fields: ['order_date']
    },
    {
      fields: ['payment_status']
    }
  ]
});

module.exports = Order;
