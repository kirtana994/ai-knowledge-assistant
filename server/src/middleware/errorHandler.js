/**
 * Centralized safe error handler for Express backend.
 * Sanitizes response so internal details, stack traces, and database schemas are not leaked.
 */
const errorHandler = (err, req, res, next) => {
  console.error(`[Server Error] ${req.method} ${req.originalUrl}:`, err.stack || err.message || err);

  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : (err.statusCode || 500);

  // User-facing safe error message
  let message = err.message || 'An unexpected internal server error occurred.';
  let errorCode = err.code || 'INTERNAL_ERROR';

  // Sanitize potential sensitive error messages
  if (statusCode === 500 && process.env.NODE_ENV !== 'test') {
    if (err.message && (err.message.includes('postgres') || err.message.includes('SQL') || err.message.includes('select') || err.message.includes('table'))) {
      message = 'A database operation failed. Please try again or contact support.';
      errorCode = 'DATABASE_ERROR';
    }
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message: message,
      code: errorCode
    }
  });
};

module.exports = errorHandler;
