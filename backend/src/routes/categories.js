const express = require('express');
const { param, query, validationResult } = require('express-validator');

const { sequelize } = require('../database/connection');
const config = require('../config');
const logger = require('../utils/logger');
const { rateLimiters } = require('../middleware/rateLimiter');
const { 
  asyncHandler, 
  ValidationError, 
  NotFoundError 
} = require('../middleware/errorHandler');

const router = express.Router();

// Apply public rate limiter
router.use(rateLimiters.public);

/**
 * @route   GET /api/categories
 * @desc    Get category tree/hierarchy
 * @access  Public
 */
router.get('/', [
  query('tree').optional().isIn(['main', 'seo']).withMessage('Tree must be main or seo'),
  query('includeProducts').optional().isBoolean().withMessage('includeProducts must be boolean'),
  query('maxDepth').optional().isInt({ min: 1, max: 5 }).withMessage('maxDepth must be between 1 and 5')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { 
    tree = 'main', 
    includeProducts = false, 
    maxDepth = 3 
  } = req.query;

  // Get category tree
  const categoriesQuery = `
    SELECT 
      c.id,
      c.tree_id,
      c.parent_id,
      c.code,
      c.name,
      c.slug,
      c.description,
      c.path,
      c.level,
      c.sort_order,
      c.meta_title,
      c.meta_description,
      c.image_id,
      c.banner_id,
      c.is_active,
      ct.code as tree_code,
      ct.name as tree_name,
      -- Get image URL if available
      (SELECT ma.key FROM media_assets ma WHERE ma.id = c.image_id) as image_url,
      (SELECT ma.key FROM media_assets ma WHERE ma.id = c.banner_id) as banner_url
      ${includeProducts === 'true' ? `,
      -- Get product count
      (SELECT COUNT(*) 
       FROM product_categories pc 
       JOIN products p ON pc.product_id = p.id 
       WHERE pc.category_id = c.id AND p.status = 'published') as product_count` : ''}
    FROM categories c
    JOIN category_trees ct ON c.tree_id = ct.id
    WHERE ct.code = $1 
    AND c.is_active = true
    AND c.level <= $2
    ORDER BY c.level, c.sort_order, c.name->>'en'
  `;

  const categories = await sequelize.query(categoriesQuery, {
    bind: [tree, maxDepth],
    type: sequelize.QueryTypes.SELECT
  });

  // Build hierarchical structure
  const categoryMap = new Map();
  const rootCategories = [];

  // First pass: create all category objects
  categories.forEach(cat => {
    const category = {
      id: cat.id,
      code: cat.code,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      level: cat.level,
      sortOrder: cat.sort_order,
      metaTitle: cat.meta_title,
      metaDescription: cat.meta_description,
      imageUrl: cat.image_url,
      bannerUrl: cat.banner_url,
      isActive: cat.is_active,
      children: [],
      ...(includeProducts === 'true' && { productCount: parseInt(cat.product_count) || 0 })
    };

    categoryMap.set(cat.id, category);

    if (!cat.parent_id) {
      rootCategories.push(category);
    }
  });

  // Second pass: build hierarchy
  categories.forEach(cat => {
    if (cat.parent_id && categoryMap.has(cat.parent_id)) {
      const parent = categoryMap.get(cat.parent_id);
      const child = categoryMap.get(cat.id);
      parent.children.push(child);
    }
  });

  res.json({
    success: true,
    data: {
      tree: {
        code: tree,
        name: categories[0]?.tree_name || tree,
        maxDepth
      },
      categories: rootCategories,
      totalCategories: categories.length
    }
  });
}));

/**
 * @route   GET /api/categories/:id
 * @desc    Get single category with details
 * @access  Public
 */
router.get('/:id', [
  param('id').isUUID().withMessage('Category ID must be a valid UUID'),
  query('includeProducts').optional().isBoolean().withMessage('includeProducts must be boolean'),
  query('includeChildren').optional().isBoolean().withMessage('includeChildren must be boolean'),
  query('includeBreadcrumb').optional().isBoolean().withMessage('includeBreadcrumb must be boolean')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { id } = req.params;
  const { 
    includeProducts = false, 
    includeChildren = true, 
    includeBreadcrumb = true 
  } = req.query;

  // Get main category details
  const categoryQuery = `
    SELECT 
      c.id,
      c.tree_id,
      c.parent_id,
      c.code,
      c.name,
      c.slug,
      c.description,
      c.path,
      c.level,
      c.sort_order,
      c.meta_title,
      c.meta_description,
      c.image_id,
      c.banner_id,
      c.is_active,
      ct.code as tree_code,
      ct.name as tree_name,
      -- Get image URLs
      (SELECT ma.key FROM media_assets ma WHERE ma.id = c.image_id) as image_url,
      (SELECT ma.key FROM media_assets ma WHERE ma.id = c.banner_id) as banner_url,
      -- Get product count
      (SELECT COUNT(*) 
       FROM product_categories pc 
       JOIN products p ON pc.product_id = p.id 
       WHERE pc.category_id = c.id AND p.status = 'published') as direct_product_count,
      -- Get total product count including subcategories
      (SELECT COUNT(*) 
       FROM product_categories pc 
       JOIN products p ON pc.product_id = p.id 
       JOIN categories c2 ON pc.category_id = c2.id
       WHERE (c2.id = c.id OR c2.path <@ c.path) AND p.status = 'published') as total_product_count
    FROM categories c
    JOIN category_trees ct ON c.tree_id = ct.id
    WHERE c.id = $1 AND c.is_active = true
  `;

  const [categories] = await sequelize.query(categoryQuery, {
    bind: [id],
    type: sequelize.QueryTypes.SELECT
  });

  if (!categories.length) {
    throw new NotFoundError('Category not found');
  }

  const category = categories[0];

  // Prepare response data
  const responseData = {
    id: category.id,
    code: category.code,
    name: category.name,
    slug: category.slug,
    description: category.description,
    level: category.level,
    sortOrder: category.sort_order,
    metaTitle: category.meta_title,
    metaDescription: category.meta_description,
    imageUrl: category.image_url,
    bannerUrl: category.banner_url,
    isActive: category.is_active,
    tree: {
      code: category.tree_code,
      name: category.tree_name
    },
    productCount: {
      direct: parseInt(category.direct_product_count) || 0,
      total: parseInt(category.total_product_count) || 0
    }
  };

  // Get breadcrumb if requested
  if (includeBreadcrumb === 'true') {
    const breadcrumbQuery = `
      SELECT id, name, slug, level
      FROM categories
      WHERE path @> $1
      ORDER BY level
    `;

    const breadcrumb = await sequelize.query(breadcrumbQuery, {
      bind: [category.path],
      type: sequelize.QueryTypes.SELECT
    });

    responseData.breadcrumb = breadcrumb;
  }

  // Get children if requested
  if (includeChildren === 'true') {
    const childrenQuery = `
      SELECT 
        c.id,
        c.code,
        c.name,
        c.slug,
        c.description,
        c.level,
        c.sort_order,
        c.image_id,
        (SELECT ma.key FROM media_assets ma WHERE ma.id = c.image_id) as image_url,
        (SELECT COUNT(*) 
         FROM product_categories pc 
         JOIN products p ON pc.product_id = p.id 
         WHERE pc.category_id = c.id AND p.status = 'published') as product_count
      FROM categories c
      WHERE c.parent_id = $1 AND c.is_active = true
      ORDER BY c.sort_order, c.name->>'en'
    `;

    const children = await sequelize.query(childrenQuery, {
      bind: [id],
      type: sequelize.QueryTypes.SELECT
    });

    responseData.children = children.map(child => ({
      id: child.id,
      code: child.code,
      name: child.name,
      slug: child.slug,
      description: child.description,
      level: child.level,
      sortOrder: child.sort_order,
      imageUrl: child.image_url,
      productCount: parseInt(child.product_count) || 0
    }));
  }

  // Get featured products if requested
  if (includeProducts === 'true') {
    const productsQuery = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.slug,
        p.price,
        p.short_description,
        -- Get primary image
        (SELECT ma.key 
         FROM product_attribute_values pav 
         JOIN media_assets ma ON pav.value_uuid = ma.id 
         JOIN attributes a ON pav.attribute_id = a.id 
         WHERE pav.product_id = p.id AND a.code = 'images'
         LIMIT 1) as primary_image,
        -- Get average rating
        (SELECT ROUND(AVG(rating::numeric), 1) 
         FROM reviews 
         WHERE product_id = p.id AND is_approved = true) as avg_rating,
        -- Get review count
        (SELECT COUNT(*) 
         FROM reviews 
         WHERE product_id = p.id AND is_approved = true) as review_count
      FROM products p
      JOIN product_categories pc ON p.id = pc.product_id
      WHERE pc.category_id = $1 
      AND p.status = 'published'
      ORDER BY p.created_at DESC
      LIMIT 12
    `;

    const products = await sequelize.query(productsQuery, {
      bind: [id],
      type: sequelize.QueryTypes.SELECT
    });

    responseData.featuredProducts = products.map(product => ({
      id: product.id,
      sku: product.sku,
      name: product.name,
      slug: product.slug,
      price: parseFloat(product.price),
      shortDescription: product.short_description,
      primaryImage: product.primary_image,
      avgRating: product.avg_rating ? parseFloat(product.avg_rating) : null,
      reviewCount: parseInt(product.review_count) || 0
    }));
  }

  res.json({
    success: true,
    data: {
      category: responseData
    }
  });
}));

/**
 * @route   GET /api/categories/:id/products
 * @desc    Get products in a category with pagination
 * @access  Public
 */
router.get('/:id/products', [
  param('id').isUUID().withMessage('Category ID must be a valid UUID'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: config.MAX_PAGE_SIZE }).withMessage('Limit must be valid'),
  query('sortBy').optional().isIn(['name', 'price', 'created_at', 'popularity']).withMessage('Invalid sort field'),
  query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('Sort order must be asc or desc'),
  query('includeSubcategories').optional().isBoolean().withMessage('includeSubcategories must be boolean')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { id } = req.params;
  const {
    page = 1,
    limit = config.DEFAULT_PAGE_SIZE,
    sortBy = 'created_at',
    sortOrder = 'desc',
    includeSubcategories = true
  } = req.query;

  const offset = (page - 1) * limit;

  // Verify category exists
  const [categories] = await sequelize.query(
    'SELECT id, name, path FROM categories WHERE id = $1 AND is_active = true',
    { bind: [id], type: sequelize.QueryTypes.SELECT }
  );

  if (!categories.length) {
    throw new NotFoundError('Category not found');
  }

  const category = categories[0];

  // Build category filter
  let categoryFilter;
  if (includeSubcategories === 'true') {
    // Include subcategories using ltree path
    categoryFilter = `(pc.category_id = $1 OR EXISTS (
      SELECT 1 FROM categories c2 
      WHERE c2.id = pc.category_id 
      AND c2.path <@ $2
    ))`;
  } else {
    categoryFilter = 'pc.category_id = $1';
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
      orderBy = `p.created_at ${sortOrder.toUpperCase()}`; // TODO: Implement popularity calculation
      break;
  }

  // Main products query
  const productsQuery = `
    SELECT 
      p.id,
      p.sku,
      p.name,
      p.slug,
      p.price,
      p.short_description,
      p.created_at,
      -- Get primary image
      (SELECT ma.key 
       FROM product_attribute_values pav 
       JOIN media_assets ma ON pav.value_uuid = ma.id 
       JOIN attributes a ON pav.attribute_id = a.id 
       WHERE pav.product_id = p.id AND a.code = 'images'
       LIMIT 1) as primary_image,
      -- Get vendor info
      (SELECT jsonb_build_object('id', v.id, 'business_name', v.business_name)
       FROM vendors v 
       JOIN vendor_products vp ON v.id = vp.vendor_id 
       WHERE vp.product_id = p.id AND vp.status = 'active'
       LIMIT 1) as vendor,
      -- Get average rating
      (SELECT ROUND(AVG(rating::numeric), 1) 
       FROM reviews 
       WHERE product_id = p.id AND is_approved = true) as avg_rating,
      -- Get review count
      (SELECT COUNT(*) 
       FROM reviews 
       WHERE product_id = p.id AND is_approved = true) as review_count
    FROM products p
    JOIN product_categories pc ON p.id = pc.product_id
    WHERE ${categoryFilter}
    AND p.status = 'published'
    ORDER BY ${orderBy}
    LIMIT $${includeSubcategories === 'true' ? '3' : '2'} OFFSET $${includeSubcategories === 'true' ? '4' : '3'}
  `;

  // Count query
  const countQuery = `
    SELECT COUNT(DISTINCT p.id) as total
    FROM products p
    JOIN product_categories pc ON p.id = pc.product_id
    WHERE ${categoryFilter}
    AND p.status = 'published'
  `;

  // Prepare parameters
  const params = includeSubcategories === 'true' 
    ? [id, category.path, parseInt(limit), offset]
    : [id, parseInt(limit), offset];
    
  const countParams = includeSubcategories === 'true' 
    ? [id, category.path]
    : [id];

  // Execute queries
  const [products, countResult] = await Promise.all([
    sequelize.query(productsQuery, { bind: params, type: sequelize.QueryTypes.SELECT }),
    sequelize.query(countQuery, { bind: countParams, type: sequelize.QueryTypes.SELECT })
  ]);

  const total = parseInt(countResult[0].total);
  const totalPages = Math.ceil(total / limit);

  res.json({
    success: true,
    data: {
      category: {
        id: category.id,
        name: category.name
      },
      products: products.map(product => ({
        id: product.id,
        sku: product.sku,
        name: product.name,
        slug: product.slug,
        price: parseFloat(product.price),
        shortDescription: product.short_description,
        primaryImage: product.primary_image,
        vendor: product.vendor,
        avgRating: product.avg_rating ? parseFloat(product.avg_rating) : null,
        reviewCount: parseInt(product.review_count) || 0,
        createdAt: product.created_at
      })),
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalItems: total,
        itemsPerPage: parseInt(limit),
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      },
      filters: {
        sortBy,
        sortOrder,
        includeSubcategories: includeSubcategories === 'true'
      }
    }
  });
}));

/**
 * @route   GET /api/categories/search
 * @desc    Search categories
 * @access  Public
 */
router.get('/search', [
  query('q').isLength({ min: 2 }).withMessage('Search term must be at least 2 characters'),
  query('tree').optional().isIn(['main', 'seo']).withMessage('Tree must be main or seo'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Validation failed', { fields: errors.array() });
  }

  const { q, tree = 'main', limit = 20 } = req.query;

  const searchQuery = `
    SELECT 
      c.id,
      c.code,
      c.name,
      c.slug,
      c.description,
      c.level,
      c.path,
      (SELECT ma.key FROM media_assets ma WHERE ma.id = c.image_id) as image_url,
      (SELECT COUNT(*) 
       FROM product_categories pc 
       JOIN products p ON pc.product_id = p.id 
       WHERE pc.category_id = c.id AND p.status = 'published') as product_count,
      -- Calculate relevance score
      (
        CASE 
          WHEN c.name->>'en' ILIKE $1 THEN 100
          WHEN c.name->>'en' ILIKE $2 THEN 80
          WHEN c.description->>'en' ILIKE $2 THEN 60
          ELSE 40
        END
      ) as relevance_score
    FROM categories c
    JOIN category_trees ct ON c.tree_id = ct.id
    WHERE ct.code = $3
    AND c.is_active = true
    AND (
      c.name->>'en' ILIKE $2
      OR c.description->>'en' ILIKE $2
      OR c.code ILIKE $2
    )
    ORDER BY relevance_score DESC, c.level ASC, c.name->>'en'
    LIMIT $4
  `;

  const results = await sequelize.query(searchQuery, {
    bind: [`%${q}%`, `%${q}%`, tree, parseInt(limit)],
    type: sequelize.QueryTypes.SELECT
  });

  res.json({
    success: true,
    data: {
      query: q,
      tree,
      results: results.map(result => ({
        id: result.id,
        code: result.code,
        name: result.name,
        slug: result.slug,
        description: result.description,
        level: result.level,
        imageUrl: result.image_url,
        productCount: parseInt(result.product_count) || 0,
        relevanceScore: result.relevance_score
      })),
      totalResults: results.length
    }
  });
}));

module.exports = router;
