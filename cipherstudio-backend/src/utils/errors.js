// Custom Error Classes
export class AppError extends Error {
  constructor(message, statusCode = 500, isOperational = true, stack = '') {
    super(message);
    
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = isOperational;
    
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export class ValidationError extends AppError {
  constructor(message, field = null) {
    super(message, 400);
    this.name = 'ValidationError';
    this.field = field;
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super(message, 401);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Not authorized to access this resource') {
    super(message, 403);
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Too many requests') {
    super(message, 429);
    this.name = 'RateLimitError';
  }
}

// Error codes for specific business logic errors
export const ErrorCodes = {
  // Authentication & Authorization
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  
  // User errors
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  USER_ALREADY_EXISTS: 'USER_ALREADY_EXISTS',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  USERNAME_ALREADY_EXISTS: 'USERNAME_ALREADY_EXISTS',
  
  // Project errors
  PROJECT_NOT_FOUND: 'PROJECT_NOT_FOUND',
  PROJECT_ACCESS_DENIED: 'PROJECT_ACCESS_DENIED',
  PROJECT_NAME_TAKEN: 'PROJECT_NAME_TAKEN',
  PROJECT_LIMIT_EXCEEDED: 'PROJECT_LIMIT_EXCEEDED',
  
  // File errors
  FILE_NOT_FOUND: 'FILE_NOT_FOUND',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  FILE_ALREADY_EXISTS: 'FILE_ALREADY_EXISTS',
  INVALID_FILE_PATH: 'INVALID_FILE_PATH',
  
  // Collaboration errors
  INVALID_PERMISSION_LEVEL: 'INVALID_PERMISSION_LEVEL',
  CANNOT_MODIFY_OWNER: 'CANNOT_MODIFY_OWNER',
  ALREADY_COLLABORATOR: 'ALREADY_COLLABORATOR',
  
  // AWS S3 errors
  S3_UPLOAD_FAILED: 'S3_UPLOAD_FAILED',
  S3_DELETE_FAILED: 'S3_DELETE_FAILED',
  S3_ACCESS_DENIED: 'S3_ACCESS_DENIED',
  
  // Database errors
  DATABASE_CONNECTION_ERROR: 'DATABASE_CONNECTION_ERROR',
  DUPLICATE_KEY_ERROR: 'DUPLICATE_KEY_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  
  // Rate limiting
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  
  // General
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  BAD_REQUEST: 'BAD_REQUEST',
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND'
};

// Error messages
export const ErrorMessages = {
  [ErrorCodes.INVALID_CREDENTIALS]: 'Invalid email or password',
  [ErrorCodes.TOKEN_EXPIRED]: 'Authentication token has expired',
  [ErrorCodes.TOKEN_INVALID]: 'Invalid authentication token',
  [ErrorCodes.INSUFFICIENT_PERMISSIONS]: 'You do not have permission to perform this action',
  
  [ErrorCodes.USER_NOT_FOUND]: 'User not found',
  [ErrorCodes.USER_ALREADY_EXISTS]: 'User already exists',
  [ErrorCodes.EMAIL_ALREADY_EXISTS]: 'Email address is already registered',
  [ErrorCodes.USERNAME_ALREADY_EXISTS]: 'Username is already taken',
  
  [ErrorCodes.PROJECT_NOT_FOUND]: 'Project not found',
  [ErrorCodes.PROJECT_ACCESS_DENIED]: 'You do not have access to this project',
  [ErrorCodes.PROJECT_NAME_TAKEN]: 'A project with this name already exists',
  [ErrorCodes.PROJECT_LIMIT_EXCEEDED]: 'You have reached your project limit',
  
  [ErrorCodes.FILE_NOT_FOUND]: 'File not found',
  [ErrorCodes.FILE_TOO_LARGE]: 'File size exceeds the maximum allowed limit',
  [ErrorCodes.INVALID_FILE_TYPE]: 'File type is not supported',
  [ErrorCodes.FILE_ALREADY_EXISTS]: 'A file with this name already exists',
  [ErrorCodes.INVALID_FILE_PATH]: 'Invalid file path',
  
  [ErrorCodes.INVALID_PERMISSION_LEVEL]: 'Invalid permission level',
  [ErrorCodes.CANNOT_MODIFY_OWNER]: 'Cannot modify owner permissions',
  [ErrorCodes.ALREADY_COLLABORATOR]: 'User is already a collaborator on this project',
  
  [ErrorCodes.S3_UPLOAD_FAILED]: 'Failed to upload file to cloud storage',
  [ErrorCodes.S3_DELETE_FAILED]: 'Failed to delete file from cloud storage',
  [ErrorCodes.S3_ACCESS_DENIED]: 'Access denied to cloud storage',
  
  [ErrorCodes.DATABASE_CONNECTION_ERROR]: 'Database connection error',
  [ErrorCodes.DUPLICATE_KEY_ERROR]: 'Duplicate entry found',
  [ErrorCodes.VALIDATION_ERROR]: 'Validation error',
  
  [ErrorCodes.RATE_LIMIT_EXCEEDED]: 'Too many requests. Please try again later',
  
  [ErrorCodes.INTERNAL_SERVER_ERROR]: 'Internal server error',
  [ErrorCodes.BAD_REQUEST]: 'Bad request',
  [ErrorCodes.RESOURCE_NOT_FOUND]: 'Resource not found'
};

// Create error with code and custom message
export const createError = (code, customMessage = null, statusCode = null) => {
  const message = customMessage || ErrorMessages[code] || 'An error occurred';
  const status = statusCode || getStatusCodeFromError(code);
  
  return new AppError(message, status);
};

// Get appropriate status code based on error code
const getStatusCodeFromError = (errorCode) => {
  const statusMap = {
    // 400 Bad Request
    [ErrorCodes.BAD_REQUEST]: 400,
    [ErrorCodes.VALIDATION_ERROR]: 400,
    [ErrorCodes.INVALID_FILE_TYPE]: 400,
    [ErrorCodes.FILE_TOO_LARGE]: 400,
    [ErrorCodes.INVALID_FILE_PATH]: 400,
    [ErrorCodes.INVALID_PERMISSION_LEVEL]: 400,
    [ErrorCodes.FILE_ALREADY_EXISTS]: 400,
    [ErrorCodes.ALREADY_COLLABORATOR]: 400,
    
    // 401 Unauthorized
    [ErrorCodes.INVALID_CREDENTIALS]: 401,
    [ErrorCodes.TOKEN_EXPIRED]: 401,
    [ErrorCodes.TOKEN_INVALID]: 401,
    
    // 403 Forbidden
    [ErrorCodes.INSUFFICIENT_PERMISSIONS]: 403,
    [ErrorCodes.PROJECT_ACCESS_DENIED]: 403,
    [ErrorCodes.CANNOT_MODIFY_OWNER]: 403,
    [ErrorCodes.S3_ACCESS_DENIED]: 403,
    
    // 404 Not Found
    [ErrorCodes.USER_NOT_FOUND]: 404,
    [ErrorCodes.PROJECT_NOT_FOUND]: 404,
    [ErrorCodes.FILE_NOT_FOUND]: 404,
    [ErrorCodes.RESOURCE_NOT_FOUND]: 404,
    
    // 409 Conflict
    [ErrorCodes.USER_ALREADY_EXISTS]: 409,
    [ErrorCodes.EMAIL_ALREADY_EXISTS]: 409,
    [ErrorCodes.USERNAME_ALREADY_EXISTS]: 409,
    [ErrorCodes.PROJECT_NAME_TAKEN]: 409,
    [ErrorCodes.DUPLICATE_KEY_ERROR]: 409,
    
    // 429 Too Many Requests
    [ErrorCodes.RATE_LIMIT_EXCEEDED]: 429,
    [ErrorCodes.PROJECT_LIMIT_EXCEEDED]: 429,
    
    // 500 Internal Server Error
    [ErrorCodes.INTERNAL_SERVER_ERROR]: 500,
    [ErrorCodes.DATABASE_CONNECTION_ERROR]: 500,
    [ErrorCodes.S3_UPLOAD_FAILED]: 500,
    [ErrorCodes.S3_DELETE_FAILED]: 500
  };
  
  return statusMap[errorCode] || 500;
};

// Handle MongoDB errors
export const handleMongoError = (error) => {
  // Duplicate key error
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern)[0];
    const value = error.keyValue[field];
    
    if (field === 'email') {
      return createError(ErrorCodes.EMAIL_ALREADY_EXISTS);
    } else if (field === 'username') {
      return createError(ErrorCodes.USERNAME_ALREADY_EXISTS);
    } else if (field === 'name') {
      return createError(ErrorCodes.PROJECT_NAME_TAKEN);
    }
    
    return new ConflictError(`${field} '${value}' already exists`);
  }
  
  // Validation error
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map(val => val.message);
    return new ValidationError(messages.join('. '));
  }
  
  // Cast error (invalid ObjectId)
  if (error.name === 'CastError') {
    return new ValidationError(`Invalid ${error.path}: ${error.value}`);
  }
  
  // Default to internal server error
  return new AppError('Database operation failed', 500);
};

// Handle JWT errors
export const handleJWTError = (error) => {
  if (error.name === 'JsonWebTokenError') {
    return createError(ErrorCodes.TOKEN_INVALID);
  } else if (error.name === 'TokenExpiredError') {
    return createError(ErrorCodes.TOKEN_EXPIRED);
  }
  
  return createError(ErrorCodes.TOKEN_INVALID);
};

// Handle AWS S3 errors
export const handleS3Error = (error) => {
  if (error.code === 'NoSuchKey') {
    return createError(ErrorCodes.FILE_NOT_FOUND);
  } else if (error.code === 'AccessDenied') {
    return createError(ErrorCodes.S3_ACCESS_DENIED);
  } else if (error.code === 'InvalidBucketName' || error.code === 'NoSuchBucket') {
    return new AppError('Cloud storage configuration error', 500);
  }
  
  return new AppError('Cloud storage operation failed', 500);
};

// Log error details
export const logError = (error, req = null) => {
  const errorDetails = {
    message: error.message,
    stack: error.stack,
    statusCode: error.statusCode,
    timestamp: new Date().toISOString(),
    ...(req && {
      url: req.originalUrl,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: req.user?.id
    })
  };
  
  // In production, you would send this to a logging service
  console.error('Error occurred:', errorDetails);
  
  // You can integrate with logging services like Winston, Loggly, etc.
  // logger.error(errorDetails);
};

export default {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ErrorCodes,
  ErrorMessages,
  createError,
  handleMongoError,
  handleJWTError,
  handleS3Error,
  logError
};