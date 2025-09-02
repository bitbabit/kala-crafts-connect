const logger = require('../utils/logger');
const config = require('../config');

/**
 * Custom error classes for better error handling
 */
class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = {}) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, details = {}) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND');
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

class ForbiddenError extends AppError {
  constructor(message = 'Access forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

class ConflictError extends AppError {
  constructor(message, details = {}) {
    super(message, 409, 'CONFLICT', details);
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Too many requests') {
    super(message, 429, 'RATE_LIMIT_EXCEEDED');
  }
}

/**
 * Error handler middleware
 */
const errorHandler = (error, req, res, next) => {
  // Don't handle if response is already sent
  if (res.headersSent) {
    return next(error);
  }

  // Default error properties
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Internal server error';
  let details = {};

  // Handle known error types
  if (error instanceof AppError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (error.name === 'ValidationError') {
    // Mongoose/Joi validation errors
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = extractValidationErrors(error);
  } else if (error.name === 'SequelizeValidationError') {
    // Sequelize validation errors
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Database validation failed';
    details = extractSequelizeValidationErrors(error);
  } else if (error.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    code = 'DUPLICATE_ENTRY';
    message = 'Duplicate entry found';
    details = extractSequelizeConstraintErrors(error);
  } else if (error.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400;
    code = 'FOREIGN_KEY_CONSTRAINT';
    message = 'Foreign key constraint violation';
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid authentication token';
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Authentication token expired';
  } else if (error.name === 'MulterError') {
    statusCode = 400;
    code = 'FILE_UPLOAD_ERROR';
    message = getMulterErrorMessage(error);
  } else if (error.code === 'ENOENT') {
    statusCode = 404;
    code = 'FILE_NOT_FOUND';
    message = 'File not found';
  } else if (error.code === 'EMFILE' || error.code === 'ENFILE') {
    statusCode = 503;
    code = 'TOO_MANY_FILES';
    message = 'Too many open files';
  }

  // Log error with context
  const errorContext = {
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id,
    adminUserId: req.adminUser?.id,
    body: sanitizeRequestBody(req.body),
    query: req.query,
    params: req.params,
    statusCode,
    code
  };

  if (statusCode >= 500) {
    logger.error('Server Error', {
      message: error.message,
      stack: error.stack,
      ...errorContext
    });
  } else {
    logger.warn('Client Error', {
      message: error.message,
      ...errorContext
    });
  }

  // Prepare response
  const response = {
    error: {
      code,
      message,
      ...(Object.keys(details).length > 0 && { details }),
      ...(config.isDevelopment && { stack: error.stack }),
      timestamp: new Date().toISOString(),
      path: req.path,
      method: req.method
    }
  };

  // Add request ID if available
  if (req.id) {
    response.error.requestId = req.id;
  }

  res.status(statusCode).json(response);
};

/**
 * Extract validation errors from different sources
 */
function extractValidationErrors(error) {
  const details = {};

  if (error.details) {
    // Joi validation errors
    details.fields = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message,
      value: detail.context?.value
    }));
  } else if (error.errors) {
    // Mongoose validation errors
    details.fields = Object.keys(error.errors).map(field => ({
      field,
      message: error.errors[field].message,
      value: error.errors[field].value
    }));
  }

  return details;
}

function extractSequelizeValidationErrors(error) {
  const details = {};
  
  if (error.errors) {
    details.fields = error.errors.map(err => ({
      field: err.path,
      message: err.message,
      value: err.value,
      type: err.type
    }));
  }

  return details;
}

function extractSequelizeConstraintErrors(error) {
  const details = {};
  
  if (error.fields) {
    details.fields = Object.keys(error.fields).map(field => ({
      field,
      value: error.fields[field],
      constraint: error.parent?.constraint
    }));
  }

  return details;
}

function getMulterErrorMessage(error) {
  switch (error.code) {
    case 'LIMIT_FILE_SIZE':
      return 'File size too large';
    case 'LIMIT_FILE_COUNT':
      return 'Too many files';
    case 'LIMIT_FIELD_KEY':
      return 'Field name too long';
    case 'LIMIT_FIELD_VALUE':
      return 'Field value too long';
    case 'LIMIT_FIELD_COUNT':
      return 'Too many fields';
    case 'LIMIT_UNEXPECTED_FILE':
      return 'Unexpected file field';
    default:
      return 'File upload error';
  }
}

/**
 * Sanitize request body for logging (remove sensitive fields)
 */
function sanitizeRequestBody(body) {
  if (!body || typeof body !== 'object') {
    return body;
  }

  const sensitiveFields = ['password', 'password_hash', 'token', 'secret', 'key', 'creditCard'];
  const sanitized = { ...body };

  function sanitizeObject(obj) {
    for (const key in obj) {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        obj[key] = '[REDACTED]';
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitizeObject(obj[key]);
      }
    }
  }

  sanitizeObject(sanitized);
  return sanitized;
}

/**
 * 404 handler for unknown routes
 */
const notFound = (req, res, next) => {
  const error = new NotFoundError(`Route ${req.method} ${req.path} not found`);
  next(error);
};

/**
 * Async wrapper to catch async errors
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = {
  errorHandler,
  notFound,
  asyncHandler,
  // Error classes
  AppError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  RateLimitError
};
