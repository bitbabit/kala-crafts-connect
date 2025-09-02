const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const Vendor = sequelize.define('Vendor', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  business_name: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  display_name: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // Contact information
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  website: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  // Address information
  address: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Stores address components like street, city, state, country, postal_code'
  },
  // Business details
  business_type: {
    type: DataTypes.ENUM('individual', 'partnership', 'corporation', 'llc'),
    defaultValue: 'individual'
  },
  tax_id: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  gst_number: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  // Bank and payment information
  bank_details: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Stores bank account details securely'
  },
  // Commission and fees
  commission_rate: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0.00,
    comment: 'Platform commission percentage'
  },
  // Media and branding
  logo: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  banner_image: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  // Social media
  social_media: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Stores social media links like facebook, instagram, twitter'
  },
  // Status and verification
  status: {
    type: DataTypes.ENUM('pending', 'active', 'suspended', 'inactive'),
    defaultValue: 'pending'
  },
  is_verified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  verification_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  // Performance metrics
  rating: {
    type: DataTypes.DECIMAL(3, 2),
    defaultValue: 0.00
  },
  total_products: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  total_sales: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0.00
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
  tableName: 'vendors',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      fields: ['email']
    },
    {
      fields: ['business_name']
    },
    {
      fields: ['status']
    },
    {
      fields: ['is_verified']
    }
  ]
});

module.exports = Vendor;
