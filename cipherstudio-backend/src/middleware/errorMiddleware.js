import { AppError, handleMongoError, handleJWTError, logError } from '../utils/errors.js';
import { createResponse } from '../utils/helpers.js';

// Error handling middleware
export const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  logError(error, req);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = new AppError(message, 404);
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    error = handleMongoError(err);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    error = handleMongoError(err);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    error = handleJWTError(err);
  }

  // Handle operational errors vs programming errors
  if (error.isOperational === undefined) {
    error.isOperational = false;
  }

  res.status(error.statusCode || 500).json(
    createResponse(
      false,
      error.message || 'Internal Server Error',
      null,
      process.env.NODE_ENV === 'development' ? { stack: error.stack } : null
    )
  );
};

// Handle 404 errors
export const notFound = (req, res, next) => {
  const error = new AppError(`Route ${req.originalUrl} not found`, 404);
  next(error);
};

// Handle unhandled promise rejections
export const handleUnhandledRejection = (server) => {
  process.on('unhandledRejection', (err) => {
    console.log('UNHANDLED REJECTION! 💥 Shutting down...');
    console.log(err.name, err.message);
    server.close(() => {
      process.exit(1);
    });
  });
};

// Handle uncaught exceptions
export const handleUncaughtException = () => {
  process.on('uncaughtException', (err) => {
    console.log('UNCAUGHT EXCEPTION! 💥 Shutting down...');
    console.log(err.name, err.message);
    process.exit(1);
  });
};

export default {
  errorHandler,
  notFound,
  handleUnhandledRejection,
  handleUncaughtException
};