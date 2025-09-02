const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const Review = sequelize.define('Review', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  product_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  customer_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  order_id: {
    type: DataTypes.UUID,
    allowNull: true,
    comment: 'Optional: link to order if review is post-purchase'
  },
  // Review content
  title: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  // Rating system
  overall_rating: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 5
    }
  },
  // Detailed ratings (optional)
  detailed_ratings: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Stores detailed ratings like quality: 5, value: 4, etc.'
  },
  // Media attachments
  images: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of image URLs attached to review'
  },
  videos: {
    type: DataTypes.JSONB,
    allowNull: true,
    comment: 'Array of video URLs attached to review'
  },
  // Review status and moderation
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'spam'),
    defaultValue: 'pending'
  },
  is_verified_purchase: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_helpful: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Count of helpful votes'
  },
  // Moderation
  moderated_by: {
    type: DataTypes.UUID,
    allowNull: true
  },
  moderation_notes: {
    type: DataTypes.TEXT,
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
  tableName: 'reviews',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      fields: ['product_id']
    },
    {
      fields: ['customer_id']
    },
    {
      fields: ['status']
    },
    {
      fields: ['overall_rating']
    },
    {
      fields: ['is_verified_purchase']
    }
  ]
});

module.exports = Review;
