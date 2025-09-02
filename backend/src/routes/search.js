const express = require('express');
const router = express.Router();
const { query, validationResult } = require('express-validator');
const logger = require('../utils/logger');
const { sequelize } = require('../database/connection');

// Mock search data - replace with actual Elasticsearch queries
const mockProducts = [
  {
    id: 'prod-1',
    name: 'Traditional Lehenga',
    description: 'Beautiful handcrafted lehenga with intricate embroidery',
    price: 2999.00,
    category: 'Lehengas',
    vendor: 'Royal Ethnic Wear',
    rating: 4.5,
    review_count: 12,
    images: ['https://picsum.photos/400/600'],
    attributes: {
      color: 'Red',
      material: 'Silk',
      occasion: 'Wedding'
    },
    tags: ['traditional', 'embroidery', 'wedding', 'silk'],
    location: 'Jaipur',
    created_at: '2024-01-15'
  },
  {
    id: 'prod-2',
    name: 'Designer Saree',
    description: 'Elegant designer saree with zari work',
    price: 1999.00,
    category: 'Sarees',
    vendor: 'Royal Ethnic Wear',
    rating: 4.3,
    review_count: 8,
    images: ['https://picsum.photos/400/600'],
    attributes: {
      color: 'Green',
      material: 'Cotton',
      occasion: 'Party'
    },
    tags: ['designer', 'zari', 'party', 'cotton'],
    location: 'Varanasi',
    created_at: '2024-01-20'
  },
  {
    id: 'prod-3',
    name: 'Jhumka Earrings',
    description: 'Traditional jhumka earrings with stone work',
    price: 899.00,
    category: 'Jewelry',
    vendor: 'Royal Ethnic Wear',
    rating: 4.7,
    review_count: 15,
    images: ['https://picsum.photos/400/600'],
    attributes: {
      material: 'Silver',
      stone: 'Pearl',
      weight: '15g'
    },
    tags: ['traditional', 'jhumka', 'silver', 'pearl'],
    location: 'Hyderabad',
    created_at: '2024-01-25'
  }
];

// Helper function to calculate relevance score
const getRelevanceScore = (product, searchQuery, filters = {}) => {
  let score = 0;
  const query = searchQuery.toLowerCase();
  
  // Text relevance
  if (product.name.toLowerCase().includes(query)) score += 10;
  if (product.description.toLowerCase().includes(query)) score += 5;
  if (product.tags.some(tag => tag.toLowerCase().includes(query))) score += 3;
  if (product.category.toLowerCase().includes(query)) score += 2;
  if (product.vendor.toLowerCase().includes(query)) score += 1;
  
  // Rating boost
  score += product.rating * 0.5;
  
  // Review count boost
  score += Math.min(product.review_count * 0.1, 2);
  
  // Recency boost
  const daysSinceCreation = (Date.now() - new Date(product.created_at)) / (1000 * 60 * 60 * 24);
  if (daysSinceCreation < 30) score += 1;
  
  // Location relevance (if filter applied)
  if (filters.location && product.location === filters.location) score += 2;
  
  return score;
};

// Global search across products
router.get('/', [
  query('q').optional().isLength({ min: 1 }).withMessage('Search query must not be empty'),
  query('category').optional().isString().withMessage('Category must be a string'),
  query('vendor').optional().isString().withMessage('Vendor must be a string'),
  query('min_price').optional().isFloat({ min: 0 }).withMessage('Min price must be a positive number'),
  query('max_price').optional().isFloat({ min: 0 }).withMessage('Max price must be a positive number'),
  query('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('Rating must be between 0 and 5'),
  query('location').optional().isString().withMessage('Location must be a string'),
  query('material').optional().isString().withMessage('Material must be a string'),
  query('occasion').optional().isString().withMessage('Occasion must be a string'),
  query('sort').optional().isIn(['relevance', 'price_low', 'price_high', 'rating', 'newest', 'popularity']).withMessage('Invalid sort option'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('offset').optional().isInt({ min: 0 }).withMessage('Offset must be a non-negative integer'),
  query('facets').optional().isBoolean().withMessage('Facets must be boolean')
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
      q, // search query
      category,
      vendor,
      min_price,
      max_price,
      rating,
      location,
      material,
      occasion,
      sort = 'relevance', // relevance, price_low, price_high, rating, newest, popularity
      limit = 20,
      offset = 0,
      facets = true
    } = req.query;
    
    let results = [...mockProducts];
    
    // Apply search query filter
    if (q) {
      const query = q.toLowerCase();
      results = results.filter(product => 
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.vendor.toLowerCase().includes(query) ||
        product.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }
    
    // Apply category filter
    if (category) {
      results = results.filter(product => 
        product.category.toLowerCase() === category.toLowerCase()
      );
    }
    
    // Apply vendor filter
    if (vendor) {
      results = results.filter(product => 
        product.vendor.toLowerCase().includes(vendor.toLowerCase())
      );
    }
    
    // Apply price range filter
    if (min_price) {
      results = results.filter(product => product.price >= parseFloat(min_price));
    }
    
    if (max_price) {
      results = results.filter(product => product.price <= parseFloat(max_price));
    }
    
    // Apply rating filter
    if (rating) {
      results = results.filter(product => product.rating >= parseFloat(rating));
    }
    
    // Apply location filter
    if (location) {
      results = results.filter(product => 
        product.location.toLowerCase() === location.toLowerCase()
      );
    }
    
    // Apply material filter
    if (material) {
      results = results.filter(product => 
        product.attributes.material && 
        product.attributes.material.toLowerCase() === material.toLowerCase()
      );
    }
    
    // Apply occasion filter
    if (occasion) {
      results = results.filter(product => 
        product.attributes.occasion && 
        product.attributes.occasion.toLowerCase() === occasion.toLowerCase()
      );
    }
    
    // Calculate relevance scores if search query exists
    if (q) {
      const filters = { location, material, occasion };
      results.forEach(product => {
        product.relevance_score = getRelevanceScore(product, q, filters);
      });
    }
    
    // Sort results
    switch (sort) {
      case 'price_low':
        results.sort((a, b) => a.price - b.price);
        break;
      case 'price_high':
        results.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        results.sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
        results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        break;
      case 'popularity':
        results.sort((a, b) => b.review_count - a.review_count);
        break;
      case 'relevance':
      default:
        if (q) {
          results.sort((a, b) => (b.relevance_score || 0) - (a.relevance_score || 0));
        } else {
          results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        }
        break;
    }
    
    // Calculate facets if requested
    let facetData = null;
    if (facets === 'true') {
      const categoryFacets = {};
      const vendorFacets = {};
      const locationFacets = {};
      const materialFacets = {};
      const occasionFacets = {};
      const priceRanges = {
        '0-1000': 0,
        '1000-3000': 0,
        '3000-5000': 0,
        '5000+': 0
      };
      
      results.forEach(product => {
        // Category facets
        categoryFacets[product.category] = (categoryFacets[product.category] || 0) + 1;
        
        // Vendor facets
        vendorFacets[product.vendor] = (vendorFacets[product.vendor] || 0) + 1;
        
        // Location facets
        locationFacets[product.location] = (locationFacets[product.location] || 0) + 1;
        
        // Material facets
        if (product.attributes.material) {
          materialFacets[product.attributes.material] = (materialFacets[product.attributes.material] || 0) + 1;
        }
        
        // Occasion facets
        if (product.attributes.occasion) {
          occasionFacets[product.occasion] = (occasionFacets[product.occasion] || 0) + 1;
        }
        
        // Price range facets
        if (product.price <= 1000) priceRanges['0-1000']++;
        else if (product.price <= 3000) priceRanges['1000-3000']++;
        else if (product.price <= 5000) priceRanges['3000-5000']++;
        else priceRanges['5000+']++;
      });
      
      facetData = {
        categories: Object.entries(categoryFacets).map(([name, count]) => ({ name, count })),
        vendors: Object.entries(vendorFacets).map(([name, count]) => ({ name, count })),
        locations: Object.entries(locationFacets).map(([name, count]) => ({ name, count })),
        materials: Object.entries(materialFacets).map(([name, count]) => ({ name, count })),
        occasions: Object.entries(occasionFacets).map(([name, count]) => ({ name, count })),
        priceRanges: Object.entries(priceRanges).map(([range, count]) => ({ range, count }))
      };
    }
    
    // Apply pagination
    const paginatedResults = results.slice(offset, offset + parseInt(limit));
    
    // Remove relevance scores from response (they're internal)
    paginatedResults.forEach(product => {
      delete product.relevance_score;
    });
    
    const response = {
      success: true,
      data: paginatedResults,
      total: results.length,
      limit: parseInt(limit),
      offset: parseInt(offset),
      pages: Math.ceil(results.length / parseInt(limit)),
      query: q || null,
      filters: {
        category: category || null,
        vendor: vendor || null,
        min_price: min_price ? parseFloat(min_price) : null,
        max_price: max_price ? parseFloat(max_price) : null,
        rating: rating ? parseFloat(rating) : null,
        location: location || null,
        material: material || null,
        occasion: occasion || null
      },
      sort,
      facets: facetData
    };
    
    // Log search analytics
    logger.info(`Search performed: "${q || 'no query'}" - ${results.length} results found`);
    
    res.json(response);
  } catch (error) {
    logger.error('Error performing search:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search suggestions
router.get('/suggestions', [
  query('q').isLength({ min: 1 }).withMessage('Search query is required'),
  query('limit').optional().isInt({ min: 1, max: 10 }).withMessage('Limit must be between 1 and 10')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { q, limit = 5 } = req.query;
    const query = q.toLowerCase();
    
    // Generate suggestions based on product names, categories, and tags
    const suggestions = new Set();
    
    mockProducts.forEach(product => {
      // Product name suggestions
      if (product.name.toLowerCase().includes(query)) {
        suggestions.add(product.name);
      }
      
      // Category suggestions
      if (product.category.toLowerCase().includes(query)) {
        suggestions.add(product.category);
      }
      
      // Tag suggestions
      product.tags.forEach(tag => {
        if (tag.toLowerCase().includes(query)) {
          suggestions.add(tag);
        }
      });
    });
    
    // Convert to array and limit results
    const suggestionArray = Array.from(suggestions).slice(0, parseInt(limit));
    
    res.json({
      success: true,
      data: {
        query: q,
        suggestions: suggestionArray,
        total: suggestionArray.length
      }
    });
  } catch (error) {
    logger.error('Error generating search suggestions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Advanced search with complex filters
router.post('/advanced', [
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('offset').optional().isInt({ min: 0 }).withMessage('Offset must be a non-negative integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { limit = 20, offset = 0 } = req.query;
    const filters = req.body;
    
    let results = [...mockProducts];
    
    // Apply advanced filters
    if (filters.text_search) {
      const query = filters.text_search.toLowerCase();
      results = results.filter(product => 
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }
    
    if (filters.categories && filters.categories.length > 0) {
      results = results.filter(product => 
        filters.categories.includes(product.category)
      );
    }
    
    if (filters.vendors && filters.vendors.length > 0) {
      results = results.filter(product => 
        filters.vendors.includes(product.vendor)
      );
    }
    
    if (filters.price_range) {
      const { min, max } = filters.price_range;
      if (min !== undefined) {
        results = results.filter(product => product.price >= min);
      }
      if (max !== undefined) {
        results = results.filter(product => product.price <= max);
      }
    }
    
    if (filters.rating_range) {
      const { min, max } = filters.rating_range;
      if (min !== undefined) {
        results = results.filter(product => product.rating >= min);
      }
      if (max !== undefined) {
        results = results.filter(product => product.rating <= max);
      }
    }
    
    if (filters.locations && filters.locations.length > 0) {
      results = results.filter(product => 
        filters.locations.includes(product.location)
      );
    }
    
    if (filters.materials && filters.materials.length > 0) {
      results = results.filter(product => 
        product.attributes.material && 
        filters.materials.includes(product.attributes.material)
      );
    }
    
    if (filters.occasions && filters.occasions.length > 0) {
      results = results.filter(product => 
        product.attributes.occasion && 
        filters.occasions.includes(product.attributes.occasion)
      );
    }
    
    if (filters.attributes) {
      Object.entries(filters.attributes).forEach(([key, value]) => {
        if (value && value.length > 0) {
          results = results.filter(product => 
            product.attributes[key] && 
            value.includes(product.attributes[key])
          );
        }
      });
    }
    
    if (filters.date_range) {
      const { from, to } = filters.date_range;
      if (from) {
        const fromDate = new Date(from);
        results = results.filter(product => new Date(product.created_at) >= fromDate);
      }
      if (to) {
        const toDate = new Date(to);
        results = results.filter(product => new Date(product.created_at) <= toDate);
      }
    }
    
    // Sort results
    if (filters.sort) {
      const { field, order } = filters.sort;
      switch (field) {
        case 'price':
          results.sort((a, b) => order === 'desc' ? b.price - a.price : a.price - b.price);
          break;
        case 'rating':
          results.sort((a, b) => order === 'desc' ? b.rating - a.rating : a.rating - b.rating);
          break;
        case 'created_at':
          results.sort((a, b) => order === 'desc' ? 
            new Date(b.created_at) - new Date(a.created_at) : 
            new Date(a.created_at) - new Date(b.created_at)
          );
          break;
        case 'review_count':
          results.sort((a, b) => order === 'desc' ? b.review_count - a.review_count : a.review_count - b.review_count);
          break;
        default:
          results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      }
    }
    
    // Apply pagination
    const paginatedResults = results.slice(offset, offset + parseInt(limit));
    
    res.json({
      success: true,
      data: paginatedResults,
      total: results.length,
      limit: parseInt(limit),
      offset: parseInt(offset),
      pages: Math.ceil(results.length / parseInt(limit)),
      filters_applied: filters
    });
  } catch (error) {
    logger.error('Error performing advanced search:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search analytics (admin only)
router.get('/analytics', async (req, res) => {
  try {
    // Mock analytics data - replace with actual analytics from Elasticsearch
    const analytics = {
      total_searches: 15420,
      unique_users: 8234,
      average_results_per_search: 15.3,
      top_searches: [
        { query: 'lehenga', count: 1245 },
        { query: 'saree', count: 987 },
        { query: 'jewelry', count: 756 },
        { query: 'ethnic wear', count: 654 },
        { query: 'traditional', count: 543 }
      ],
      search_trends: {
        daily: [
          { date: '2024-01-01', searches: 234 },
          { date: '2024-01-02', searches: 245 },
          { date: '2024-01-03', searches: 267 },
          { date: '2024-01-04', searches: 289 },
          { date: '2024-01-05', searches: 312 }
        ],
        weekly: [
          { week: '2024-W01', searches: 1567 },
          { week: '2024-W02', searches: 1689 },
          { week: '2024-W03', searches: 1723 }
        ]
      },
      conversion_rates: {
        search_to_view: 0.68,
        view_to_cart: 0.23,
        cart_to_purchase: 0.45
      },
      popular_filters: {
        categories: ['Lehengas', 'Sarees', 'Jewelry'],
        price_ranges: ['1000-3000', '3000-5000', '0-1000'],
        locations: ['Jaipur', 'Varanasi', 'Hyderabad']
      }
    };
    
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    logger.error('Error fetching search analytics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Elasticsearch health check
router.get('/health', async (req, res) => {
  try {
    // Mock Elasticsearch health check - replace with actual ES client
    const health = {
      status: 'green',
      cluster_name: 'kala-crafts-cluster',
      number_of_nodes: 3,
      active_shards: 12,
      relocating_shards: 0,
      initializing_shards: 0,
      unassigned_shards: 0,
      delayed_unassigned_shards: 0,
      number_of_pending_tasks: 0,
      number_of_in_flight_fetch: 0,
      task_max_waiting_in_queue_millis: 0,
      active_shards_percent_as_number: 100.0
    };
    
    res.json({
      success: true,
      data: health
    });
  } catch (error) {
    logger.error('Error checking Elasticsearch health:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
