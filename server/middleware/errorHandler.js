import { env } from '../config/env.js';

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || err.error?.description || 'Internal Server Error';
  let code = err.code || err.error?.code || 'INTERNAL_ERROR';
  let details = err.details || null;

  if (err.error?.description && !err.isOperational) {
    // Third-party gateway error (e.g., Razorpay) should map to 502 Bad Gateway rather than masquerading as user 401
    statusCode = statusCode === 401 ? 502 : statusCode;
    message = `Payment gateway error: ${err.error.description}`;
    code = err.error.code || 'GATEWAY_ERROR';
  }

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}`;
    code = 'INVALID_ID';
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `An entry with this ${duplicateField} already exists.`;
    code = 'DUPLICATE_ENTRY';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const firstMsg = Object.values(err.errors || {})[0]?.message;
    message = firstMsg || 'Data validation error';
    code = 'MONGOOSE_VALIDATION_ERROR';
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds maximum 5MB limit.' : err.message;
    code = 'UPLOAD_ERROR';
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[VELORA Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    code,
    ...(details ? { details } : {}),
    ...(env.nodeEnv === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
  });
};
