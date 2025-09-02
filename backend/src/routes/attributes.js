const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const { sequelize } = require('../database/connection');
const config = require('../config');
const logger = require('../utils/logger');
const authMiddleware = require('../middleware/auth');
const { rateLimiters } = require('../middleware/rateLimiter');
const { 
  asyncHandler, 
  ValidationError, 
  NotFoundError 
} = require('../middleware/errorHandler');

const router = express.Router();

// Apply rate limiting
router.use(rateLimiters.public);

/**
 * @route   GET /api/attributes
 * @desc    Get all attributes with filtering and pagination
 * @access  Public
 */
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('group_id').optional().isUUID().withMessage('Group ID must be a valid UUID'),
  query('type').optional().isIn(['text', 'number', 'boolean', 'select', 'multiselect', 'date', 'file']).withMessage('Invalid attribute type'),
  query('is_active').optional().isBoolean().withMessage('is_active must be boolean'),
  query('search').optional().isLength({ min: 2 }).withMessage('Search term must be at least 2 characters')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const {
    page = 1,
    limit = 20,
    group_id,
    type,
    is_active,
    search
  } = req.query;

  const offset = (page - 1) * limit;

  // Build WHERE conditions
  let whereConditions = [];
  let params = [];
  let paramIndex = 1;

  if (group_id) {
    whereConditions.push(`a.group_id = $${paramIndex}`);
    params.push(group_id);
    paramIndex++;
  }

  if (type) {
    whereConditions.push(`a.type = $${paramIndex}`);
    params.push(type);
    paramIndex++;
  }

  if (is_active !== undefined) {
    whereConditions.push(`a.is_active = $${paramIndex}`);
    params.push(is_active === 'true');
    paramIndex++;
  }

  if (search) {
    whereConditions.push(`(a.name->>'en' ILIKE $${paramIndex} OR a.code ILIKE $${paramIndex})`);
    params.push(`%${search}%`);
    paramIndex++;
  }

  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

  // Get attributes with group information
  const attributesQuery = `
    SELECT 
      a.id,
      a.name,
      a.code,
      a.type,
      a.input_type,
      a.is_required,
      a.is_unique,
      a.validation_rules,
      a.default_value,
      a.group_id,
      a.sort_order,
      a.is_active,
      a.created_at,
      a.updated_at,
      ag.name as group_name,
      ag.code as group_code,
      ag.description as group_description
    FROM attributes a
    LEFT JOIN attribute_groups ag ON a.group_id = ag.id
    ${whereClause}
    ORDER BY ag.sort_order, a.sort_order, a.name->>'en'
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
  `;

  const countQuery = `
    SELECT COUNT(*) as total
    FROM attributes a
    ${whereClause}
  `;

  const [attributes, countResult] = await Promise.all([
    sequelize.query(attributesQuery, {
      bind: [...params, limit, offset],
      type: sequelize.QueryTypes.SELECT
    }),
    sequelize.query(countQuery, {
      bind: params,
      type: sequelize.QueryTypes.SELECT
    })
  ]);

  const total = parseInt(countResult[0]?.total || 0);

  res.json({
    success: true,
    data: attributes,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
}));

/**
 * @route   GET /api/attributes/:id
 * @desc    Get specific attribute by ID
 * @access  Public
 */
router.get('/:id', [
  param('id').isUUID().withMessage('Invalid attribute ID')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { id } = req.params;

  const attributeQuery = `
    SELECT 
      a.*,
      ag.name as group_name,
      ag.code as group_code,
      ag.description as group_description,
      -- Get attribute options if type is select/multiselect
      CASE 
        WHEN a.type IN ('select', 'multiselect') THEN
          (SELECT json_agg(
            json_build_object(
              'id', ao.id,
              'value', ao.value,
              'label', ao.label,
              'sort_order', ao.sort_order,
              'is_active', ao.is_active
            ) ORDER BY ao.sort_order
          ) FROM attribute_options ao WHERE ao.attribute_id = a.id AND ao.is_active = true)
        ELSE NULL
      END as options
    FROM attributes a
    LEFT JOIN attribute_groups ag ON a.group_id = ag.id
    WHERE a.id = $1
  `;

  const [attribute] = await sequelize.query(attributeQuery, {
    bind: [id],
    type: sequelize.QueryTypes.SELECT
  });

  if (!attribute) {
    throw new NotFoundError('Attribute not found');
  }

  res.json({
    success: true,
    data: attribute
  });
}));

/**
 * @route   POST /api/attributes
 * @desc    Create new attribute
 * @access  Admin only
 */
router.post('/', [
  authMiddleware.required,
  body('name').isObject().notEmpty().withMessage('Name is required'),
  body('name.en').notEmpty().withMessage('English name is required'),
  body('code').isLength({ min: 2, max: 50 }).matches(/^[a-z_][a-z0-9_]*$/).withMessage('Code must be 2-50 characters, start with letter, contain only lowercase letters, numbers, and underscores'),
  body('type').isIn(['text', 'number', 'boolean', 'select', 'multiselect', 'date', 'file']).withMessage('Invalid attribute type'),
  body('input_type').isIn(['text', 'textarea', 'select', 'multiselect', 'boolean', 'date', 'file', 'number', 'price', 'weight', 'dimension']).withMessage('Invalid input type'),
  body('group_id').isUUID().withMessage('Group ID must be a valid UUID'),
  body('is_required').optional().isBoolean().withMessage('is_required must be boolean'),
  body('is_unique').optional().isBoolean().withMessage('is_unique must be boolean'),
  body('validation_rules').optional().isObject().withMessage('validation_rules must be an object'),
  body('default_value').optional().notEmpty().withMessage('default_value cannot be empty if provided'),
  body('sort_order').optional().isInt({ min: 0 }).withMessage('sort_order must be a non-negative integer'),
  body('is_active').optional().isBoolean().withMessage('is_active must be boolean')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  // Check if user is admin
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }

  const {
    name,
    code,
    type,
    input_type,
    group_id,
    is_required = false,
    is_unique = false,
    validation_rules = {},
    default_value,
    sort_order = 0,
    is_active = true
  } = req.body;

  // Check if code already exists
  const existingAttribute = await sequelize.query(
    'SELECT id FROM attributes WHERE code = $1',
    {
      bind: [code],
      type: sequelize.QueryTypes.SELECT
    }
  );

  if (existingAttribute.length > 0) {
    throw new ValidationError('Attribute code already exists');
  }

  // Check if group exists
  const groupExists = await sequelize.query(
    'SELECT id FROM attribute_groups WHERE id = $1',
    {
      bind: [group_id],
      type: sequelize.QueryTypes.SELECT
    }
  );

  if (groupExists.length === 0) {
    throw new ValidationError('Attribute group not found');
  }

  const attributeQuery = `
    INSERT INTO attributes (
      id, name, code, type, input_type, is_required, is_unique, 
      validation_rules, default_value, group_id, sort_order, is_active
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
    ) RETURNING *
  `;

  const [newAttribute] = await sequelize.query(attributeQuery, {
    bind: [
      uuidv4(), name, code, type, input_type, is_required, is_unique,
      validation_rules, default_value, group_id, sort_order, is_active
    ],
    type: sequelize.QueryTypes.SELECT
  });

  logger.info(`Attribute created: ${code} by user ${req.user.id}`);

  res.status(201).json({
    success: true,
    message: 'Attribute created successfully',
    data: newAttribute
  });
}));

/**
 * @route   PUT /api/attributes/:id
 * @desc    Update attribute
 * @access  Admin only
 */
router.put('/:id', [
  authMiddleware.required,
  param('id').isUUID().withMessage('Invalid attribute ID'),
  body('name').optional().isObject().notEmpty().withMessage('Name cannot be empty if provided'),
  body('code').optional().isLength({ min: 2, max: 50 }).matches(/^[a-z_][a-z0-9_]*$/).withMessage('Code must be 2-50 characters, start with letter, contain only lowercase letters, numbers, and underscores'),
  body('type').optional().isIn(['text', 'number', 'boolean', 'select', 'multiselect', 'date', 'file']).withMessage('Invalid attribute type'),
  body('input_type').optional().isIn(['text', 'textarea', 'select', 'multiselect', 'boolean', 'date', 'file', 'number', 'price', 'weight', 'dimension']).withMessage('Invalid input type'),
  body('group_id').optional().isUUID().withMessage('Group ID must be a valid UUID'),
  body('is_required').optional().isBoolean().withMessage('is_required must be boolean'),
  body('is_unique').optional().isBoolean().withMessage('is_unique must be boolean'),
  body('validation_rules').optional().isObject().withMessage('validation_rules must be an object'),
  body('default_value').optional().notEmpty().withMessage('default_value cannot be empty if provided'),
  body('sort_order').optional().isInt({ min: 0 }).withMessage('sort_order must be a non-negative integer'),
  body('is_active').optional().isBoolean().withMessage('is_active must be boolean')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  // Check if user is admin
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }

  const { id } = req.params;
  const updateData = req.body;

  // Check if attribute exists
  const existingAttribute = await sequelize.query(
    'SELECT id FROM attributes WHERE id = $1',
    {
      bind: [id],
      type: sequelize.QueryTypes.SELECT
    }
  );

  if (existingAttribute.length === 0) {
    throw new NotFoundError('Attribute not found');
  }

  // If code is being updated, check for uniqueness
  if (updateData.code) {
    const codeExists = await sequelize.query(
      'SELECT id FROM attributes WHERE code = $1 AND id != $2',
      {
        bind: [updateData.code, id],
        type: sequelize.QueryTypes.SELECT
      }
    );

    if (codeExists.length > 0) {
      throw new ValidationError('Attribute code already exists');
    }
  }

  // If group_id is being updated, check if group exists
  if (updateData.group_id) {
    const groupExists = await sequelize.query(
      'SELECT id FROM attribute_groups WHERE id = $1',
      {
        bind: [updateData.group_id],
        type: sequelize.QueryTypes.SELECT
      }
    );

    if (groupExists.length === 0) {
      throw new ValidationError('Attribute group not found');
    }
  }

  // Build update query dynamically
  const updateFields = [];
  const bindValues = [];
  let paramIndex = 1;

  Object.keys(updateData).forEach(key => {
    if (updateData[key] !== undefined) {
      updateFields.push(`${key} = $${paramIndex}`);
      bindValues.push(updateData[key]);
      paramIndex++;
    }
  });

  if (updateFields.length === 0) {
    throw new ValidationError('No fields to update');
  }

  updateFields.push(`updated_at = $${paramIndex}`);
  bindValues.push(new Date());
  paramIndex++;

  bindValues.push(id); // For WHERE clause

  const updateQuery = `
    UPDATE attributes 
    SET ${updateFields.join(', ')}
    WHERE id = $${paramIndex}
    RETURNING *
  `;

  const [updatedAttribute] = await sequelize.query(updateQuery, {
    bind: bindValues,
    type: sequelize.QueryTypes.SELECT
  });

  logger.info(`Attribute updated: ${id} by user ${req.user.id}`);

  res.json({
    success: true,
    message: 'Attribute updated successfully',
    data: updatedAttribute
  });
}));

/**
 * @route   DELETE /api/attributes/:id
 * @desc    Delete attribute
 * @access  Admin only
 */
router.delete('/:id', [
  authMiddleware.required,
  param('id').isUUID().withMessage('Invalid attribute ID')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  // Check if user is admin
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }

  const { id } = req.params;

  // Check if attribute exists
  const existingAttribute = await sequelize.query(
    'SELECT id, code FROM attributes WHERE id = $1',
    {
      bind: [id],
      type: sequelize.QueryTypes.SELECT
    }
  );

  if (existingAttribute.length === 0) {
    throw new NotFoundError('Attribute not found');
  }

  // Check if attribute is used in products
  const attributeInUse = await sequelize.query(
    `SELECT COUNT(*) as count 
     FROM product_attribute_values 
     WHERE attribute_id = $1`,
    {
      bind: [id],
      type: sequelize.QueryTypes.SELECT
    }
  );

  if (parseInt(attributeInUse[0]?.count || 0) > 0) {
    throw new ValidationError('Cannot delete attribute that is used in products');
  }

  // Delete attribute options first
  await sequelize.query(
    'DELETE FROM attribute_options WHERE attribute_id = $1',
    { bind: [id] }
  );

  // Delete attribute
  await sequelize.query(
    'DELETE FROM attributes WHERE id = $1',
    { bind: [id] }
  );

  logger.info(`Attribute deleted: ${existingAttribute[0].code} by user ${req.user.id}`);

  res.json({
    success: true,
    message: 'Attribute deleted successfully'
  });
}));

/**
 * @route   GET /api/attributes/groups
 * @desc    Get all attribute groups
 * @access  Public
 */
router.get('/groups', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('is_active').optional().isBoolean().withMessage('is_active must be boolean')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const {
    page = 1,
    limit = 20,
    is_active
  } = req.query;

  const offset = (page - 1) * limit;

  // Build WHERE conditions
  let whereConditions = [];
  let params = [];
  let paramIndex = 1;

  if (is_active !== undefined) {
    whereConditions.push(`is_active = $${paramIndex}`);
    params.push(is_active === 'true');
    paramIndex++;
  }

  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

  const groupsQuery = `
    SELECT 
      ag.*,
      (SELECT COUNT(*) FROM attributes a WHERE a.group_id = ag.id AND a.is_active = true) as attribute_count
    FROM attribute_groups ag
    ${whereClause}
    ORDER BY sort_order, name->>'en'
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
  `;

  const countQuery = `
    SELECT COUNT(*) as total
    FROM attribute_groups ag
    ${whereClause}
  `;

  const [groups, countResult] = await Promise.all([
    sequelize.query(groupsQuery, {
      bind: [...params, limit, offset],
      type: sequelize.QueryTypes.SELECT
    }),
    sequelize.query(countQuery, {
      bind: params,
      type: sequelize.QueryTypes.SELECT
    })
  ]);

  const total = parseInt(countResult[0]?.total || 0);

  res.json({
    success: true,
    data: groups,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
}));

/**
 * @route   GET /api/attributes/types
 * @desc    Get all attribute types
 * @access  Public
 */
router.get('/types', asyncHandler(async (req, res) => {
  const typesQuery = `
    SELECT 
      at.*,
      (SELECT COUNT(*) FROM attributes a WHERE a.type = at.code AND a.is_active = true) as usage_count
    FROM attribute_types at
    ORDER BY at.sort_order, at.name->>'en'
  `;

  const types = await sequelize.query(typesQuery, {
    type: sequelize.QueryTypes.SELECT
  });

  res.json({
    success: true,
    data: types
  });
}));

module.exports = router;
