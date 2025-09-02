const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');

// Mock data for now - replace with actual database operations
let reviews = [
  {
    id: 'review-1',
    product_id: 'prod-1',
    customer_id: 'user-1',
    title: 'Beautiful Traditional Lehenga',
    content: 'The quality is excellent and the design is perfect for wedding season.',
    overall_rating: 5,
    detailed_ratings: {
      quality: 5,
      value: 4,
      design: 5,
      fit: 4
    },
    status: 'approved',
    is_verified_purchase: true,
    is_helpful: 12,
    created_at: new Date()
  }
];

// Get reviews for a product (public)
router.get('/product/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const { status = 'approved', limit = 10, offset = 0, sort = 'newest' } = req.query;
    
    let filteredReviews = reviews.filter(review => 
      review.product_id === productId && review.status === status
    );
    
    // Apply sorting
    switch (sort) {
      case 'newest':
        filteredReviews.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        break;
      case 'oldest':
        filteredReviews.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        break;
      case 'rating':
        filteredReviews.sort((a, b) => b.overall_rating - a.overall_rating);
        break;
      case 'helpful':
        filteredReviews.sort((a, b) => b.is_helpful - a.is_helpful);
        break;
    }
    
    // Apply pagination
    const paginatedReviews = filteredReviews.slice(offset, offset + limit);
    
    // Calculate rating statistics
    const totalReviews = filteredReviews.length;
    const averageRating = totalReviews > 0 
      ? filteredReviews.reduce((sum, review) => sum + review.overall_rating, 0) / totalReviews 
      : 0;
    
    const ratingDistribution = {
      5: filteredReviews.filter(r => r.overall_rating === 5).length,
      4: filteredReviews.filter(r => r.overall_rating === 4).length,
      3: filteredReviews.filter(r => r.overall_rating === 3).length,
      2: filteredReviews.filter(r => r.overall_rating === 2).length,
      1: filteredReviews.filter(r => r.overall_rating === 1).length
    };
    
    res.json({
      success: true,
      data: {
        reviews: paginatedReviews,
        statistics: {
          total_reviews: totalReviews,
          average_rating: Math.round(averageRating * 100) / 100,
          rating_distribution: ratingDistribution
        }
      },
      pagination: {
        total: totalReviews,
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    logger.error('Error fetching product reviews:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's reviews
router.get('/my-reviews', auth, async (req, res) => {
  try {
    const userReviews = reviews.filter(review => review.customer_id === req.user.id);
    
    res.json({
      success: true,
      data: userReviews,
      total: userReviews.length
    });
  } catch (error) {
    logger.error('Error fetching user reviews:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new review
router.post('/', auth, [
  body('product_id').notEmpty().withMessage('Product ID is required'),
  body('content').isLength({ min: 10, max: 1000 }).withMessage('Review content must be between 10 and 1000 characters'),
  body('overall_rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('title').optional().isLength({ max: 255 }).withMessage('Title must be less than 255 characters'),
  body('detailed_ratings').optional().isObject().withMessage('Detailed ratings must be an object'),
  body('images').optional().isArray().withMessage('Images must be an array'),
  body('videos').optional().isArray().withMessage('Videos must be an array')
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
      product_id, 
      title, 
      content, 
      overall_rating, 
      detailed_ratings, 
      images, 
      videos 
    } = req.body;
    
    // Check if user already reviewed this product
    const existingReview = reviews.find(
      review => review.customer_id === req.user.id && review.product_id === product_id
    );
    
    if (existingReview) {
      return res.status(400).json({ error: 'You have already reviewed this product' });
    }
    
    // Check if product exists (mock check - replace with actual database query)
    // const product = await Product.findByPk(product_id);
    // if (!product) {
    //   return res.status(404).json({ error: 'Product not found' });
    // }
    
    // Check if user has purchased the product (for verified purchase badge)
    // const hasPurchased = await checkUserPurchase(req.user.id, product_id);
    
    const newReview = {
      id: `review-${Date.now()}`,
      product_id,
      customer_id: req.user.id,
      title: title || null,
      content,
      overall_rating,
      detailed_ratings: detailed_ratings || null,
      images: images || null,
      videos: videos || null,
      status: 'pending', // Requires moderation
      is_verified_purchase: false, // Will be updated based on purchase history
      is_helpful: 0,
      created_at: new Date(),
      updated_at: new Date()
    };
    
    reviews.push(newReview);
    
    logger.info(`New review created for product ${product_id} by user ${req.user.id}`);
    
    res.status(201).json({
      success: true,
      message: 'Review submitted successfully and is pending moderation',
      data: newReview
    });
  } catch (error) {
    logger.error('Error creating review:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update review
router.put('/:id', auth, [
  body('content').isLength({ min: 10, max: 1000 }).withMessage('Review content must be between 10 and 1000 characters'),
  body('overall_rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('title').optional().isLength({ max: 255 }).withMessage('Title must be less than 255 characters'),
  body('detailed_ratings').optional().isObject().withMessage('Detailed ratings must be an object'),
  body('images').optional().isArray().withMessage('Images must be an array'),
  body('videos').optional().isArray().withMessage('Videos must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const review = reviews.find(r => r.id === req.params.id);
    
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    // Check if user owns this review
    if (review.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Check if review can be edited (only pending or approved reviews)
    if (!['pending', 'approved'].includes(review.status)) {
      return res.status(400).json({ error: 'Review cannot be edited in current status' });
    }
    
    const { title, content, overall_rating, detailed_ratings, images, videos } = req.body;
    
    // Update review
    review.title = title || null;
    review.content = content;
    review.overall_rating = overall_rating;
    review.detailed_ratings = detailed_ratings || null;
    review.images = images || null;
    review.videos = videos || null;
    review.status = 'pending'; // Reset to pending for re-moderation
    review.updated_at = new Date();
    
    logger.info(`Review ${req.params.id} updated by user ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Review updated successfully and is pending moderation',
      data: review
    });
  } catch (error) {
    logger.error('Error updating review:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete review
router.delete('/:id', auth, async (req, res) => {
  try {
    const review = reviews.find(r => r.id === req.params.id);
    
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    // Check if user owns this review or is admin
    if (review.customer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Remove review
    const index = reviews.findIndex(r => r.id === req.params.id);
    reviews.splice(index, 1);
    
    logger.info(`Review ${req.params.id} deleted by user ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting review:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark review as helpful
router.post('/:id/helpful', auth, async (req, res) => {
  try {
    const review = reviews.find(r => r.id === req.params.id);
    
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    // Check if user already marked this review as helpful
    // This would typically be stored in a separate table
    // For now, we'll just increment the count
    
    review.is_helpful += 1;
    
    logger.info(`Review ${req.params.id} marked as helpful by user ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Review marked as helpful',
      data: { helpful_count: review.is_helpful }
    });
  } catch (error) {
    logger.error('Error marking review as helpful:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Moderate review (admin only)
router.patch('/:id/moderate', auth, [
  body('status').isIn(['pending', 'approved', 'rejected', 'spam']).withMessage('Invalid status'),
  body('moderation_notes').optional().isString().withMessage('Moderation notes must be a string')
], async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    
    const { status, moderation_notes } = req.body;
    const review = reviews.find(r => r.id === req.params.id);
    
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    review.status = status;
    review.moderated_by = req.user.id;
    review.moderation_notes = moderation_notes || null;
    review.updated_at = new Date();
    
    logger.info(`Review ${req.params.id} moderated to status: ${status} by admin ${req.user.id}`);
    
    res.json({
      success: true,
      message: 'Review moderated successfully',
      data: review
    });
  } catch (error) {
    logger.error('Error moderating review:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get review statistics for a product
router.get('/product/:productId/statistics', async (req, res) => {
  try {
    const { productId } = req.params;
    
    const productReviews = reviews.filter(review => 
      review.product_id === productId && review.status === 'approved'
    );
    
    const totalReviews = productReviews.length;
    const averageRating = totalReviews > 0 
      ? productReviews.reduce((sum, review) => sum + review.overall_rating, 0) / totalReviews 
      : 0;
    
    const ratingDistribution = {
      5: productReviews.filter(r => r.overall_rating === 5).length,
      4: productReviews.filter(r => r.overall_rating === 4).length,
      3: productReviews.filter(r => r.overall_rating === 3).length,
      2: productReviews.filter(r => r.overall_rating === 2).length,
      1: productReviews.filter(r => r.overall_rating === 1).length
    };
    
    res.json({
      success: true,
      data: {
        total_reviews: totalReviews,
        average_rating: Math.round(averageRating * 100) / 100,
        rating_distribution: ratingDistribution
      }
    });
  } catch (error) {
    logger.error('Error fetching review statistics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
