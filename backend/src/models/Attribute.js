const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const Attribute = sequelize.define('Attribute', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true
  },
  code: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true
  },
  type: {
    type: DataTypes.ENUM('text', 'number', 'boolean', 'select', 'multiselect', 'date', 'file'),
    allowNull: false
  },
  input_type: {
    type: DataTypes.ENUM('input', 'textarea', 'select', 'multiselect', 'boolean', 'date', 'file'),
    allowNull: false
  },
  is_required: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_unique: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  validation_rules: {
    type: DataTypes.JSONB,
    allowNull: true
  },
  default_value: {
    type: DataTypes.JSONB,
    allowNull: true
  },
  group_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'attribute_groups',
      key: 'id'
    }
  },
  sort_order: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'attributes',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Attribute;
