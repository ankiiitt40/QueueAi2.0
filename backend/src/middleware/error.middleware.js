import { AppError } from '../utils/AppError.js';
import { config } from '../config/env.js';

export const globalErrorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  
  console.error(JSON.stringify({ requestId: req.id, method: req.method, statusCode, error: err.name }));
  // Operational errors (trusted errors thrown intentionally via AppError)
  if (err.isOperational) {
    return res.status(statusCode).json({
      success: false,
      message: err.message
    });
  }

  // Handle specific known library errors (e.g. Mongoose validation, JWT issues)
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    return res.status(400).json({ success: false, message });
  }

  if (err.code === 11000) {
    const value = Object.keys(err.keyValue)[0];
    return res.status(400).json({ success: false, message: `Duplicate field value entered for ${value}. Please use another value.` });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid token. Please log in again.' });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Your token has expired. Please log in again.' });
  }

  return res.status(500).json({ success: false, requestId: req.id, message: 'Internal server error' });
};
