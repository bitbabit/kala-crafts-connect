const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const Wishlist = sequelize.define('Wishlist', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  customer_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  product_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  // Wishlist item details
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Customer notes about this wishlist item'
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high'),
    defaultValue: 'medium'
  },
  // Notification preferences
  notify_on_sale: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  notify_on_restock: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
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
  tableName: 'wishlist',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      fields: ['customer_id']
    },
    {
      fields: ['product_id']
    },
    {
      unique: true,
      fields: ['customer_id', 'product_id']
    }
  ]
});

module.exports = Wishlist;
