const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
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

/**
 * @route   GET /api/products
 * @desc    Get products with filtering, sorting, and pagination
 * @access  Public
 */
router.get('/', 
  rateLimiters.public,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: config.MAX_PAGE_SIZE }).withMessage('Limit must be between 1 and ' + config.MAX_PAGE_SIZE),
    query('status').optional().isIn(['draft', 'published', 'archived']).withMessage('Invalid status'),
    query('type').optional().isIn(['simple', 'configurable', 'bundle', 'virtual']).withMessage('Invalid product type'),
    query('category').optional().isUUID().withMessage('Category must be a valid UUID'),
    query('vendor').optional().isUUID().withMessage('Vendor must be a valid UUID'),
    query('minPrice').optional().isFloat({ min: 0 }).withMessage('Min price must be a positive number'),
    query('maxPrice').optional().isFloat({ min: 0 }).withMessage('Max price must be a positive number'),
    query('sortBy').optional().isIn(['name', 'price', 'created_at', 'popularity']).withMessage('Invalid sort field'),
    query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('Sort order must be asc or desc'),
    query('search').optional().isLength({ min: 2 }).withMessage('Search term must be at least 2 characters')
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', { fields: errors.array() });
    }

    const {
      page = 1,
      limit = config.DEFAULT_PAGE_SIZE,
      status = 'published',
      type,
      category,
      vendor,
      minPrice,
      maxPrice,
      sortBy = 'created_at',
      sortOrder = 'desc',
      search,
      attributes = {}
    } = req.query;

    const offset = (page - 1) * limit;

    // Build WHERE conditions
    let whereConditions = ['p.status = $1'];
    let params = [status];
    let paramIndex = 2;

    // Type filter
    if (type) {
      whereConditions.push(`p.type = $${paramIndex}`);
      params.push(type);
      paramIndex++;
    }

    // Price range filter
    if (minPrice) {
      whereConditions.push(`p.price >= $${paramIndex}`);
      params.push(parseFloat(minPrice));
      paramIndex++;
    }

    if (maxPrice) {
      whereConditions.push(`p.price <= $${paramIndex}`);
      params.push(parseFloat(maxPrice));
      paramIndex++;
    }

    // Category filter
    if (category) {
      whereConditions.push(`EXISTS (SELECT 1 FROM product_categories pc WHERE pc.product_id = p.id AND pc.category_id = $${paramIndex})`);
      params.push(category);
      paramIndex++;
    }

    // Vendor filter
    if (vendor) {
      whereConditions.push(`EXISTS (SELECT 1 FROM vendor_products vp WHERE vp.product_id = p.id AND vp.vendor_id = $${paramIndex})`);
      params.push(vendor);
      paramIndex++;
    }

    // Search filter
    if (search) {
      whereConditions.push(`(
        to_tsvector('english', COALESCE(p.name->>'en','')) @@ plainto_tsquery('english', $${paramIndex})
        OR to_tsvector('english', COALESCE(p.description->>'en','')) @@ plainto_tsquery('english', $${paramIndex})
        OR p.sku ILIKE $${paramIndex + 1}
      )`);
      params.push(search, `%${search}%`);
      paramIndex += 2;
    }

    // Attribute filters
    for (const [attrCode, attrValue] of Object.entries(attributes)) {
      if (attrValue) {
        whereConditions.push(`EXISTS (
          SELECT 1 FROM product_attribute_values pav 
          JOIN attributes a ON pav.attribute_id = a.id 
          WHERE pav.product_id = p.id 
          AND a.code = $${paramIndex}
          AND (pav.value_text = $${paramIndex + 1} OR pav.value_uuid = $${paramIndex + 1})
        )`);
        params.push(attrCode, attrValue);
        paramIndex += 2;
      }
    }

    // Build ORDER BY clause
    let orderBy = 'p.created_at DESC';
    switch (sortBy) {
      case 'name':
        orderBy = `p.name->>'en' ${sortOrder.toUpperCase()}`;
        break;
      case 'price':
        orderBy = `p.price ${sortOrder.toUpperCase()}`;
        break;
      case 'created_at':
        orderBy = `p.created_at ${sortOrder.toUpperCase()}`;
        break;
      case 'popularity':
        // TODO: Implement popularity calculation based on orders/reviews
        orderBy = `p.created_at ${sortOrder.toUpperCase()}`;
        break;
    }

    // Main query
    const productsQuery = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.slug,
        p.description,
        p.short_description,
        p.type,
        p.status,
        p.price,
        p.weight,
        p.attributes,
        p.created_at,
        p.updated_at,
        -- Get primary category
        (SELECT jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug)
         FROM categories c 
         JOIN product_categories pc ON c.id = pc.category_id 
         WHERE pc.product_id = p.id AND pc.is_primary = true
         LIMIT 1) as primary_category,
        -- Get vendor info
        (SELECT jsonb_build_object('id', v.id, 'business_name', v.business_name, 'commission_rate', vp.vendor_price)
         FROM vendors v 
         JOIN vendor_products vp ON v.id = vp.vendor_id 
         WHERE vp.product_id = p.id AND vp.status = 'active'
         LIMIT 1) as vendor,
        -- Get product images from attributes or variants
        COALESCE(
          (SELECT jsonb_agg(DISTINCT ma.key) 
           FROM product_attribute_values pav 
           JOIN media_assets ma ON pav.value_uuid = ma.id 
           JOIN attributes a ON pav.attribute_id = a.id 
           WHERE pav.product_id = p.id AND a.code = 'images'),
          '[]'::jsonb
        ) as images,
        -- Get average rating
        (SELECT ROUND(AVG(rating::numeric), 1) 
         FROM reviews 
         WHERE product_id = p.id AND is_approved = true) as avg_rating,
        -- Get review count
        (SELECT COUNT(*) 
         FROM reviews 
         WHERE product_id = p.id AND is_approved = true) as review_count
      FROM products p
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY ${orderBy}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    params.push(parseInt(limit), offset);

    // Count query
    const countQuery = `
      SELECT COUNT(*) as total
      FROM products p
      WHERE ${whereConditions.join(' AND ')}
    `;

    // Execute queries
    const [products, countResult] = await Promise.all([
      sequelize.query(productsQuery, { bind: params, type: sequelize.QueryTypes.SELECT }),
      sequelize.query(countQuery, { bind: params.slice(0, -2), type: sequelize.QueryTypes.SELECT })
    ]);

    const total = parseInt(countResult[0].total);
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      success: true,
      data: {
        products: products.map(product => ({
          ...product,
          avgRating: product.avg_rating ? parseFloat(product.avg_rating) : null,
          reviewCount: parseInt(product.review_count) || 0,
          images: product.images || []
        })),
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: total,
          itemsPerPage: parseInt(limit),
          hasNextPage,
          hasPrevPage
        },
        filters: {
          status,
          type,
          category,
          vendor,
          minPrice,
          maxPrice,
          search,
          attributes
        }
      }
    });
  })
);

/**
 * @route   GET /api/products/:id
 * @desc    Get single product with full details
 * @access  Public
 */
router.get('/:id',
  rateLimiters.public,
  [
    param('id').isUUID().withMessage('Product ID must be a valid UUID')
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', { fields: errors.array() });
    }

    const { id } = req.params;

    // Get product with all details
    const productQuery = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.slug,
        p.description,
        p.short_description,
        p.type,
        p.status,
        p.visibility,
        p.price,
        p.cost,
        p.weight,
        p.dimensions,
        p.attributes,
        p.meta_title,
        p.meta_description,
        p.meta_keywords,
        p.created_at,
        p.updated_at,
        p.published_at,
        -- Get all categories
        COALESCE(
          (SELECT jsonb_agg(
            jsonb_build_object(
              'id', c.id, 
              'name', c.name, 
              'slug', c.slug,
              'is_primary', pc.is_primary
            )
          )
          FROM categories c 
          JOIN product_categories pc ON c.id = pc.category_id 
          WHERE pc.product_id = p.id),
          '[]'::jsonb
        ) as categories,
        -- Get vendor details
        (SELECT jsonb_build_object(
          'id', v.id,
          'business_name', v.business_name,
          'description', v.description,
          'contact_email', v.contact_email,
          'verification_level', v.verification_level,
          'specialties', v.specialties,
          'vendor_price', vp.vendor_price,
          'stock_quantity', vp.stock_quantity,
          'production_time_days', vp.production_time_days,
          'is_custom_made', vp.is_custom_made,
          'customization_options', vp.customization_options
        )
        FROM vendors v 
        JOIN vendor_products vp ON v.id = vp.vendor_id 
        WHERE vp.product_id = p.id AND vp.status = 'active'
        LIMIT 1) as vendor,
        -- Get variants
        COALESCE(
          (SELECT jsonb_agg(
            jsonb_build_object(
              'id', pv.id,
              'sku', pv.sku,
              'name', pv.name,
              'variant_attributes', pv.variant_attributes,
              'price', pv.price,
              'weight', pv.weight,
              'images', pv.images,
              'is_default', pv.is_default,
              'is_active', pv.is_active
            )
          )
          FROM product_variants pv 
          WHERE pv.parent_id = p.id AND pv.is_active = true),
          '[]'::jsonb
        ) as variants
      FROM products p
      WHERE p.id = $1 AND p.status IN ('published', 'draft')
    `;

    const [products] = await sequelize.query(productQuery, {
      bind: [id],
      type: sequelize.QueryTypes.SELECT
    });

    if (!products.length) {
      throw new NotFoundError('Product not found');
    }

    const product = products[0];

    // Get structured attributes
    const attributesQuery = `
      SELECT 
        a.code,
        a.name,
        a.description,
        a.is_required,
        a.is_filterable,
        a.is_variant_defining,
        ag.code as group_code,
        ag.name as group_name,
        at.code as type_code,
        at.frontend_widget,
        pav.value_text,
        pav.value_integer,
        pav.value_decimal,
        pav.value_boolean,
        pav.value_date,
        pav.value_datetime,
        pav.value_json,
        pav.value_uuid,
        pav.value_uuid_array,
        -- Get option details for select/multiselect
        (SELECT jsonb_agg(
          jsonb_build_object(
            'id', ao.id,
            'code', ao.code,
            'name', ao.name,
            'hex_color', ao.hex_color,
            'image_id', ao.image_id
          )
        )
        FROM attribute_options ao 
        WHERE ao.attribute_id = a.id AND ao.is_active = true) as options
      FROM attributes a
      LEFT JOIN attribute_groups ag ON a.group_id = ag.id
      LEFT JOIN attribute_types at ON a.type_id = at.id
      LEFT JOIN product_attribute_values pav ON a.id = pav.attribute_id AND pav.product_id = $1
      WHERE a.is_visible_storefront = true AND a.is_active = true
      ORDER BY ag.sort_order, a.sort_order
    `;

    const attributes = await sequelize.query(attributesQuery, {
      bind: [id],
      type: sequelize.QueryTypes.SELECT
    });

    // Group attributes by group
    const groupedAttributes = {};
    attributes.forEach(attr => {
      const groupCode = attr.group_code || 'general';
      if (!groupedAttributes[groupCode]) {
        groupedAttributes[groupCode] = {
          code: groupCode,
          name: attr.group_name || { en: 'General' },
          attributes: []
        };
      }

      // Determine attribute value based on type
      let value = null;
      if (attr.value_text !== null) value = attr.value_text;
      else if (attr.value_integer !== null) value = attr.value_integer;
      else if (attr.value_decimal !== null) value = attr.value_decimal;
      else if (attr.value_boolean !== null) value = attr.value_boolean;
      else if (attr.value_date !== null) value = attr.value_date;
      else if (attr.value_datetime !== null) value = attr.value_datetime;
      else if (attr.value_json !== null) value = attr.value_json;
      else if (attr.value_uuid !== null) value = attr.value_uuid;
      else if (attr.value_uuid_array !== null) value = attr.value_uuid_array;

      groupedAttributes[groupCode].attributes.push({
        code: attr.code,
        name: attr.name,
        description: attr.description,
        type: attr.type_code,
        widget: attr.frontend_widget,
        isRequired: attr.is_required,
        isFilterable: attr.is_filterable,
        isVariantDefining: attr.is_variant_defining,
        value,
        options: attr.options || []
      });
    });

    // Get related products
    const relatedProductsQuery = `
      SELECT p.id, p.name, p.slug, p.price, p.attributes->>'brand' as brand
      FROM products p
      JOIN product_categories pc ON p.id = pc.product_id
      WHERE pc.category_id IN (
        SELECT pc2.category_id 
        FROM product_categories pc2 
        WHERE pc2.product_id = $1
      )
      AND p.id != $1
      AND p.status = 'published'
      ORDER BY RANDOM()
      LIMIT 8
    `;

    const relatedProducts = await sequelize.query(relatedProductsQuery, {
      bind: [id],
      type: sequelize.QueryTypes.SELECT
    });

    // Get reviews summary
    const reviewsQuery = `
      SELECT 
        COUNT(*) as total_reviews,
        ROUND(AVG(rating::numeric), 1) as avg_rating,
        COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
        COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
        COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
        COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
        COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
      FROM reviews 
      WHERE product_id = $1 AND is_approved = true
    `;

    const [reviewsSummary] = await sequelize.query(reviewsQuery, {
      bind: [id],
      type: sequelize.QueryTypes.SELECT
    });

    res.json({
      success: true,
      data: {
        product: {
          ...product,
          structuredAttributes: Object.values(groupedAttributes),
          relatedProducts,
          reviewsSummary: {
            totalReviews: parseInt(reviewsSummary[0].total_reviews) || 0,
            avgRating: reviewsSummary[0].avg_rating ? parseFloat(reviewsSummary[0].avg_rating) : null,
            ratingDistribution: {
              5: parseInt(reviewsSummary[0].five_star) || 0,
              4: parseInt(reviewsSummary[0].four_star) || 0,
              3: parseInt(reviewsSummary[0].three_star) || 0,
              2: parseInt(reviewsSummary[0].two_star) || 0,
              1: parseInt(reviewsSummary[0].one_star) || 0
            }
          }
        }
      }
    });
  })
);

/**
 * @route   GET /api/products/:id/variants
 * @desc    Get product variants
 * @access  Public
 */
router.get('/:id/variants',
  rateLimiters.public,
  [
    param('id').isUUID().withMessage('Product ID must be a valid UUID')
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', { fields: errors.array() });
    }

    const { id } = req.params;

    // Verify product exists
    const [products] = await sequelize.query(
      'SELECT id FROM products WHERE id = $1',
      { bind: [id], type: sequelize.QueryTypes.SELECT }
    );

    if (!products.length) {
      throw new NotFoundError('Product not found');
    }

    // Get variants
    const variantsQuery = `
      SELECT 
        pv.id,
        pv.sku,
        pv.name,
        pv.variant_attributes,
        pv.price,
        pv.cost,
        pv.weight,
        pv.dimensions,
        pv.images,
        pv.is_active,
        pv.is_default,
        pv.created_at,
        -- Get stock info from vendor_products if applicable
        (SELECT vp.stock_quantity 
         FROM vendor_products vp 
         WHERE vp.product_id = pv.parent_id 
         LIMIT 1) as stock_quantity
      FROM product_variants pv
      WHERE pv.parent_id = $1 AND pv.is_active = true
      ORDER BY pv.is_default DESC, pv.created_at ASC
    `;

    const variants = await sequelize.query(variantsQuery, {
      bind: [id],
      type: sequelize.QueryTypes.SELECT
    });

    res.json({
      success: true,
      data: {
        variants
      }
    });
  })
);

/**
 * @route   GET /api/products/categories/:categoryId
 * @desc    Get products by category
 * @access  Public
 */
router.get('/categories/:categoryId',
  rateLimiters.public,
  [
    param('categoryId').isUUID().withMessage('Category ID must be a valid UUID'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: config.MAX_PAGE_SIZE }).withMessage('Limit must be valid')
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', { fields: errors.array() });
    }

    const { categoryId } = req.params;
    const { page = 1, limit = config.DEFAULT_PAGE_SIZE } = req.query;
    const offset = (page - 1) * limit;

    // Get category info and products
    const categoryQuery = `
      SELECT c.id, c.name, c.slug, c.description, c.path
      FROM categories c
      WHERE c.id = $1 AND c.is_active = true
    `;

    const [categories] = await sequelize.query(categoryQuery, {
      bind: [categoryId],
      type: sequelize.QueryTypes.SELECT
    });

    if (!categories.length) {
      throw new NotFoundError('Category not found');
    }

    const category = categories[0];

    // Get products in this category (including subcategories)
    const productsQuery = `
      SELECT 
        p.id, p.sku, p.name, p.slug, p.price, p.attributes,
        (SELECT jsonb_agg(DISTINCT ma.key) 
         FROM product_attribute_values pav 
         JOIN media_assets ma ON pav.value_uuid = ma.id 
         JOIN attributes a ON pav.attribute_id = a.id 
         WHERE pav.product_id = p.id AND a.code = 'images') as images
      FROM products p
      JOIN product_categories pc ON p.id = pc.product_id
      JOIN categories c ON pc.category_id = c.id
      WHERE (c.id = $1 OR c.path <@ (SELECT path FROM categories WHERE id = $1))
      AND p.status = 'published'
      ORDER BY p.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const products = await sequelize.query(productsQuery, {
      bind: [categoryId, parseInt(limit), offset],
      type: sequelize.QueryTypes.SELECT
    });

    res.json({
      success: true,
      data: {
        category,
        products,
        pagination: {
          currentPage: parseInt(page),
          itemsPerPage: parseInt(limit)
        }
      }
    });
  })
);

module.exports = router;
