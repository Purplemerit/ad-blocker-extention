/**
 * Rate Limiting Middleware
 * Prevents abuse and DDoS attacks
 */

const rateLimit = require('express-rate-limit');

// General API rate limiter
const rateLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // 100 requests per window
  message: {
    error: 'Too Many Requests',
    message: 'You have exceeded the rate limit. Please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  // Skip successful requests from rate limiting (optional)
  skipSuccessfulRequests: false,
  // Skip failed requests from rate limiting
  skipFailedRequests: false,
});

// Stricter rate limiter for payment endpoints
const paymentRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.PAYMENT_RATE_LIMIT_MAX) || 5, // Only 5 payment requests per 15 minutes
  message: {
    error: 'Payment Rate Limit Exceeded',
    message: 'Too many payment attempts. Please wait before trying again.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Unique key generator based on IP + user identifier
  keyGenerator: (req) => {
    return req.ip + (req.body.email || '');
  }
});

// License verification rate limiter
const licenseRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 20, // 20 verification requests per 5 minutes
  message: {
    error: 'License Verification Rate Limit Exceeded',
    message: 'Too many verification attempts. Please try again later.',
    retryAfter: '5 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  rateLimiter,
  paymentRateLimiter,
  licenseRateLimiter
};
