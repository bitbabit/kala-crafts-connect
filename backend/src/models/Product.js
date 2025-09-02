const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  sku: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  short_description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // Hybrid EAV approach - core attributes as columns, flexible ones in JSONB
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  compare_at_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true
  },
  cost_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true
  },
  weight: {
    type: DataTypes.DECIMAL(8, 3),
    allowNull: true
  },
  dimensions: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Stores length, width, height as {length: 10, width: 5, height: 2}'
  },
  // Flexible attributes stored in JSONB
  attributes: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Stores dynamic attributes like color, size, material, etc.'
  },
  // Media assets
  images: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of image URLs and metadata'
  },
  videos: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of video URLs and metadata'
  },
  // SEO and marketing
  meta_title: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  meta_description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  meta_keywords: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  url_key: {
    type: DataTypes.STRING(255),
    allowNull: true,
    unique: true
  },
  // Inventory and status
  stock_quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  is_in_stock: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  manage_stock: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  // Product type and visibility
  product_type: {
    type: DataTypes.ENUM('simple', 'configurable', 'custom', 'ready_made'),
    defaultValue: 'simple'
  },
  status: {
    type: DataTypes.ENUM('draft', 'published', 'archived'),
    defaultValue: 'draft'
  },
  is_featured: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_new: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  // Vendor information
  vendor_id: {
    type: DataTypes.UUID,
    allowNull: true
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
  tableName: 'products',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      fields: ['sku']
    },
    {
      fields: ['url_key']
    },
    {
      fields: ['vendor_id']
    },
    {
      fields: ['status']
    },
    {
      fields: ['product_type']
    },
    {
      fields: ['attributes'],
      using: 'gin'
    }
  ]
});

module.exports = Product;
