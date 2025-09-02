const express = require('express');
const router = express.Router();
const { body, param, query, validationResult } = require('express-validator');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');
const config = require('../config');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 10 // Maximum 10 files per request
  },
  fileFilter: (req, file, cb) => {
    // Check file type
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const allowedVideoTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv'];
    const allowedDocumentTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    
    if (file.fieldname === 'image' && allowedImageTypes.includes(file.mimetype)) {
      cb(null, true);
    } else if (file.fieldname === 'video' && allowedVideoTypes.includes(file.mimetype)) {
      cb(null, true);
    } else if (file.fieldname === 'document' && allowedDocumentTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'), false);
    }
  }
});

// Mock MinIO client - replace with actual MinIO client
class MockMinioClient {
  constructor() {
    this.buckets = new Map();
    this.files = new Map();
  }

  async putObject(bucketName, objectName, stream, metadata = {}) {
    if (!this.buckets.has(bucketName)) {
      this.buckets.set(bucketName, new Set());
    }
    
    const bucket = this.buckets.get(bucketName);
    bucket.add(objectName);
    
    const fileInfo = {
      id: uuidv4(),
      bucket: bucketName,
      name: objectName,
      size: stream.length || 0,
      metadata,
      uploaded_at: new Date()
    };
    
    this.files.set(fileInfo.id, fileInfo);
    return fileInfo;
  }

  async removeObject(bucketName, objectName) {
    const bucket = this.buckets.get(bucketName);
    if (bucket) {
      bucket.delete(objectName);
    }
    
    // Remove from files map
    for (const [id, file] of this.files.entries()) {
      if (file.bucket === bucketName && file.name === objectName) {
        this.files.delete(id);
        break;
      }
    }
    
    return true;
  }

  async getObject(bucketName, objectName) {
    const bucket = this.buckets.get(bucketName);
    if (bucket && bucket.has(objectName)) {
      for (const [id, file] of this.files.entries()) {
        if (file.bucket === bucketName && file.name === objectName) {
          return file;
        }
      }
    }
    return null;
  }

  async listObjects(bucketName, prefix = '') {
    const bucket = this.buckets.get(bucketName);
    if (!bucket) return [];
    
    const objects = [];
    for (const objectName of bucket) {
      if (prefix === '' || objectName.startsWith(prefix)) {
        for (const [id, file] of this.files.entries()) {
          if (file.bucket === bucketName && file.name === objectName) {
            objects.push(file);
            break;
          }
        }
      }
    }
    
    return objects;
  }
}

// Initialize MinIO client
const minioClient = new MockMinioClient();

// Helper function to generate file key
const generateFileKey = (originalName, fileType, userId) => {
  const timestamp = Date.now();
  const randomId = uuidv4().substring(0, 8);
  const extension = path.extname(originalName);
  const baseName = path.basename(originalName, extension);
  
  return `${fileType}/${userId}/${timestamp}_${randomId}_${baseName}${extension}`;
};

// Helper function to get file metadata
const getFileMetadata = (file, userId, additionalMetadata = {}) => {
  return {
    original_name: file.originalname,
    mime_type: file.mimetype,
    size: file.size,
    uploaded_by: userId,
    file_type: file.fieldname,
    ...additionalMetadata
  };
};

// Helper function to validate file dimensions (for images)
const validateImageDimensions = (buffer) => {
  // Mock validation - replace with actual image dimension checking
  return {
    width: 800,
    height: 600,
    aspect_ratio: 4/3
  };
};

// Helper function to generate thumbnail (mock)
const generateThumbnail = (originalKey, thumbnailKey) => {
  // Mock thumbnail generation - replace with actual image processing
  return {
    original_key: originalKey,
    thumbnail_key: thumbnailKey,
    thumbnail_url: `https://picsum.photos/300/200?random=${Date.now()}`
  };
};

// Upload image
router.post('/image', auth, upload.single('image'), [
  body('alt_text').optional().isString().withMessage('Alt text must be a string'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('category').optional().isString().withMessage('Category must be a string'),
  body('description').optional().isString().withMessage('Description must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const { alt_text, tags, category, description } = req.body;
    const userId = req.user.id;

    // Validate file size
    if (req.file.size > 10 * 1024 * 1024) { // 10MB limit for images
      return res.status(400).json({ error: 'Image file too large. Maximum size is 10MB.' });
    }

    // Generate file key
    const fileKey = generateFileKey(req.file.originalname, 'images', userId);
    const thumbnailKey = fileKey.replace('/images/', '/thumbnails/').replace(/\.[^/.]+$/, '_thumb.jpg');

    // Get file metadata
    const metadata = getFileMetadata(req.file, userId, {
      alt_text,
      tags: tags || [],
      category: category || 'general',
      description
    });

    // Upload to MinIO
    const uploadResult = await minioClient.putObject(
      config.MINIO_BUCKET,
      fileKey,
      req.file.buffer,
      metadata
    );

    // Generate thumbnail
    const thumbnailResult = generateThumbnail(fileKey, thumbnailKey);

    // Create file record
    const uploadedFile = {
      id: uploadResult.id,
      filename: path.basename(fileKey),
      original_name: req.file.originalname,
      mime_type: req.file.mimetype,
      size: req.file.size,
      url: `${config.MINIO_ENDPOINT}:${config.MINIO_PORT}/${config.MINIO_BUCKET}/${fileKey}`,
      thumbnail_url: thumbnailResult.thumbnail_url,
      key: fileKey,
      thumbnail_key: thumbnailKey,
      metadata,
      uploaded_at: new Date(),
      uploaded_by: userId
    };

    logger.info(`Image uploaded: ${fileKey} by user ${userId}`);

    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully',
      data: uploadedFile
    });
  } catch (error) {
    logger.error('Error uploading image:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload video
router.post('/video', auth, upload.single('video'), [
  body('title').optional().isString().withMessage('Title must be a string'),
  body('description').optional().isString().withMessage('Description must be a string'),
  body('duration').optional().isFloat({ min: 0 }).withMessage('Duration must be a positive number'),
  body('tags').optional().isArray().withMessage('Tags must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No video file provided' });
    }

    const { title, description, duration, tags } = req.body;
    const userId = req.user.id;

    // Validate file size
    if (req.file.size > 100 * 1024 * 1024) { // 100MB limit for videos
      return res.status(400).json({ error: 'Video file too large. Maximum size is 100MB.' });
    }

    // Generate file key
    const fileKey = generateFileKey(req.file.originalname, 'videos', userId);
    const thumbnailKey = fileKey.replace('/videos/', '/thumbnails/').replace(/\.[^/.]+$/, '_thumb.jpg');

    // Get file metadata
    const metadata = getFileMetadata(req.file, userId, {
      title: title || req.file.originalname,
      description,
      duration: duration || 0,
      tags: tags || []
    });

    // Upload to MinIO
    const uploadResult = await minioClient.putObject(
      config.MINIO_BUCKET,
      fileKey,
      req.file.buffer,
      metadata
    );

    // Generate thumbnail
    const thumbnailResult = generateThumbnail(fileKey, thumbnailKey);

    // Create file record
    const uploadedFile = {
      id: uploadResult.id,
      filename: path.basename(fileKey),
      original_name: req.file.originalname,
      mime_type: req.file.mimetype,
      size: req.file.size,
      url: `${config.MINIO_ENDPOINT}:${config.MINIO_PORT}/${config.MINIO_BUCKET}/${fileKey}`,
      thumbnail_url: thumbnailResult.thumbnail_url,
      key: fileKey,
      thumbnail_key: thumbnailKey,
      metadata,
      uploaded_at: new Date(),
      uploaded_by: userId
    };

    logger.info(`Video uploaded: ${fileKey} by user ${userId}`);

    res.status(201).json({
      success: true,
      message: 'Video uploaded successfully',
      data: uploadedFile
    });
  } catch (error) {
    logger.error('Error uploading video:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload document
router.post('/document', auth, upload.single('document'), [
  body('title').optional().isString().withMessage('Title must be a string'),
  body('description').optional().isString().withMessage('Description must be a string'),
  body('category').optional().isString().withMessage('Category must be a string'),
  body('tags').optional().isArray().withMessage('Tags must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No document file provided' });
    }

    const { title, description, category, tags } = req.body;
    const userId = req.user.id;

    // Validate file size
    if (req.file.size > 25 * 1024 * 1024) { // 25MB limit for documents
      return res.status(400).json({ error: 'Document file too large. Maximum size is 25MB.' });
    }

    // Generate file key
    const fileKey = generateFileKey(req.file.originalname, 'documents', userId);

    // Get file metadata
    const metadata = getFileMetadata(req.file, userId, {
      title: title || req.file.originalname,
      description,
      category: category || 'general',
      tags: tags || []
    });

    // Upload to MinIO
    const uploadResult = await minioClient.putObject(
      config.MINIO_BUCKET,
      fileKey,
      req.file.buffer,
      metadata
    );

    // Create file record
    const uploadedFile = {
      id: uploadResult.id,
      filename: path.basename(fileKey),
      original_name: req.file.originalname,
      mime_type: req.file.mimetype,
      size: req.file.size,
      url: `${config.MINIO_ENDPOINT}:${config.MINIO_PORT}/${config.MINIO_BUCKET}/${fileKey}`,
      key: fileKey,
      metadata,
      uploaded_at: new Date(),
      uploaded_by: userId
    };

    logger.info(`Document uploaded: ${fileKey} by user ${userId}`);

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully',
      data: uploadedFile
    });
  } catch (error) {
    logger.error('Error uploading document:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Bulk upload multiple files
router.post('/bulk', auth, upload.array('files', 10), [
  body('category').optional().isString().withMessage('Category must be a string'),
  body('tags').optional().isArray().withMessage('Tags must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }

    const { category, tags } = req.body;
    const userId = req.user.id;
    const uploadedFiles = [];

    // Process each file
    for (const file of req.files) {
      try {
        // Determine file type
        let fileType = 'documents';
        if (file.mimetype.startsWith('image/')) fileType = 'images';
        else if (file.mimetype.startsWith('video/')) fileType = 'videos';

        // Generate file key
        const fileKey = generateFileKey(file.originalname, fileType, userId);
        let thumbnailKey = null;

        if (fileType === 'images') {
          thumbnailKey = fileKey.replace('/images/', '/thumbnails/').replace(/\.[^/.]+$/, '_thumb.jpg');
        }

        // Get file metadata
        const metadata = getFileMetadata(file, userId, {
          category: category || 'general',
          tags: tags || []
        });

        // Upload to MinIO
        const uploadResult = await minioClient.putObject(
          config.MINIO_BUCKET,
          fileKey,
          file.buffer,
          metadata
        );

        // Generate thumbnail for images
        let thumbnailResult = null;
        if (fileType === 'images') {
          thumbnailResult = generateThumbnail(fileKey, thumbnailKey);
        }

        // Create file record
        const uploadedFile = {
          id: uploadResult.id,
          filename: path.basename(fileKey),
          original_name: file.originalname,
          mime_type: file.mimetype,
          size: file.size,
          url: `${config.MINIO_ENDPOINT}:${config.MINIO_PORT}/${config.MINIO_BUCKET}/${fileKey}`,
          thumbnail_url: thumbnailResult ? thumbnailResult.thumbnail_url : null,
          key: fileKey,
          thumbnail_key: thumbnailKey,
          metadata,
          uploaded_at: new Date(),
          uploaded_by: userId
        };

        uploadedFiles.push(uploadedFile);
        logger.info(`File uploaded in bulk: ${fileKey} by user ${userId}`);

      } catch (fileError) {
        logger.error(`Error uploading file ${file.originalname}:`, fileError);
        // Continue with other files
      }
    }

    res.status(201).json({
      success: true,
      message: `${uploadedFiles.length} files uploaded successfully`,
      data: uploadedFiles,
      total: req.files.length,
      successful: uploadedFiles.length,
      failed: req.files.length - uploadedFiles.length
    });
  } catch (error) {
    logger.error('Error in bulk upload:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete uploaded file
router.delete('/:fileId', auth, [
  param('fileId').isUUID().withMessage('Invalid file ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { fileId } = req.params;
    const userId = req.user.id;

    // Get file info from MinIO
    const fileInfo = await minioClient.getObject(config.MINIO_BUCKET, fileId);
    
    if (!fileInfo) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check if user owns the file or is admin
    if (fileInfo.metadata.uploaded_by !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Delete from MinIO
    await minioClient.removeObject(config.MINIO_BUCKET, fileInfo.name);

    // Delete thumbnail if exists
    if (fileInfo.metadata.file_type === 'image' && fileInfo.metadata.thumbnail_key) {
      await minioClient.removeObject(config.MINIO_BUCKET, fileInfo.metadata.thumbnail_key);
    }

    logger.info(`File deleted: ${fileId} by user ${userId}`);

    res.json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting file:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's files
router.get('/my-files', auth, [
  query('type').optional().isIn(['image', 'video', 'document']).withMessage('Invalid file type'),
  query('category').optional().isString().withMessage('Category must be a string'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { type, category, page = 1, limit = 20 } = req.query;
    const userId = req.user.id;

    // List objects from MinIO
    let objects = await minioClient.listObjects(config.MINIO_BUCKET, `${type || ''}/`);
    
    // Filter by user and additional criteria
    objects = objects.filter(obj => {
      if (obj.metadata.uploaded_by !== userId) return false;
      
      if (type && obj.metadata.file_type !== type) return false;
      if (category && obj.metadata.category !== category) return false;
      
      return true;
    });

    // Apply pagination
    const offset = (page - 1) * limit;
    const paginatedObjects = objects.slice(offset, offset + parseInt(limit));

    // Format response
    const files = paginatedObjects.map(obj => ({
      id: obj.id,
      filename: obj.name,
      original_name: obj.metadata.original_name,
      mime_type: obj.metadata.mime_type,
      size: obj.size,
      url: `${config.MINIO_ENDPOINT}:${config.MINIO_PORT}/${config.MINIO_BUCKET}/${obj.name}`,
      thumbnail_url: obj.metadata.file_type === 'image' ? 
        `https://picsum.photos/300/200?random=${Date.now()}` : null,
      metadata: obj.metadata,
      uploaded_at: obj.uploaded_at
    }));

    res.json({
      success: true,
      data: files,
      total: objects.length,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(objects.length / parseInt(limit))
    });
  } catch (error) {
    logger.error('Error fetching user files:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get file info
router.get('/:fileId', auth, [
  param('fileId').isUUID().withMessage('Invalid file ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { fileId } = req.params;
    const userId = req.user.id;

    // Get file info from MinIO
    const fileInfo = await minioClient.getObject(config.MINIO_BUCKET, fileId);
    
    if (!fileInfo) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check if user owns the file or is admin
    if (fileInfo.metadata.uploaded_by !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Format response
    const file = {
      id: fileInfo.id,
      filename: fileInfo.name,
      original_name: fileInfo.metadata.original_name,
      mime_type: fileInfo.metadata.mime_type,
      size: fileInfo.size,
      url: `${config.MINIO_ENDPOINT}:${config.MINIO_PORT}/${config.MINIO_BUCKET}/${fileInfo.name}`,
      thumbnail_url: fileInfo.metadata.file_type === 'image' ? 
        `https://picsum.photos/300/200?random=${Date.now()}` : null,
      metadata: fileInfo.metadata,
      uploaded_at: fileInfo.uploaded_at
    };

    res.json({
      success: true,
      data: file
    });
  } catch (error) {
    logger.error('Error fetching file info:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update file metadata
router.put('/:fileId', auth, [
  param('fileId').isUUID().withMessage('Invalid file ID'),
  body('alt_text').optional().isString().withMessage('Alt text must be a string'),
  body('title').optional().isString().withMessage('Title must be a string'),
  body('description').optional().isString().withMessage('Description must be a string'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('category').optional().isString().withMessage('Category must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { fileId } = req.params;
    const { alt_text, title, description, tags, category } = req.body;
    const userId = req.user.id;

    // Get file info from MinIO
    const fileInfo = await minioClient.getObject(config.MINIO_BUCKET, fileId);
    
    if (!fileInfo) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check if user owns the file or is admin
    if (fileInfo.metadata.uploaded_by !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Update metadata
    const updatedMetadata = {
      ...fileInfo.metadata,
      ...(alt_text && { alt_text }),
      ...(title && { title }),
      ...(description && { description }),
      ...(tags && { tags }),
      ...(category && { category }),
      updated_at: new Date()
    };

    // Update in MinIO
    await minioClient.putObject(
      config.MINIO_BUCKET,
      fileInfo.name,
      Buffer.alloc(0), // Empty buffer for metadata update
      updatedMetadata
    );

    logger.info(`File metadata updated: ${fileId} by user ${userId}`);

    res.json({
      success: true,
      message: 'File metadata updated successfully',
      data: {
        id: fileId,
        metadata: updatedMetadata
      }
    });
  } catch (error) {
    logger.error('Error updating file metadata:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// MinIO health check
router.get('/health/minio', async (req, res) => {
  try {
    // Mock MinIO health check - replace with actual MinIO client health check
    const health = {
      status: 'healthy',
      endpoint: config.MINIO_ENDPOINT,
      port: config.MINIO_PORT,
      bucket: config.MINIO_BUCKET,
      timestamp: new Date().toISOString()
    };
    
    res.json({
      success: true,
      data: health
    });
  } catch (error) {
    logger.error('Error checking MinIO health:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
