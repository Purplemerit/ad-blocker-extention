/**
 * AegisBlock Unified API Server
 * Handles license verification and payment processing
 * Supports: Stripe, Razorpay, PhonePe, and UPI payments
 */

require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

// Import routes
const licenseRoutes = require('./routes/license');
const checkoutRoutes = require('./routes/checkout');
const webhookRoutes = require('./routes/webhooks');
const healthRoutes = require('./routes/health');

// Import middleware
const { errorHandler } = require('./middleware/errorHandler');
const { rateLimiter, paymentRateLimiter } = require('./middleware/rateLimiter');

// Initialize database
const { initializeDatabase } = require('./database/db');

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Initialize database on startup
try {
  initializeDatabase();
  console.log('✅ Database initialized successfully');
} catch (error) {
  console.error('❌ Failed to initialize database:', error);
  process.exit(1);
}

// =====================================================
// SECURITY MIDDLEWARE
// =====================================================

// Helmet for security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS configuration
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['http://localhost:3000'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow chrome extension origins and configured origins
    if (!origin ||
        allowedOrigins.includes(origin) ||
        origin.startsWith('chrome-extension://') ||
        origin.startsWith('moz-extension://')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Request logging
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));

// Global rate limiting
app.use(rateLimiter);

// =====================================================
// WEBHOOK ROUTES (Raw body parsing for signature verification)
// =====================================================

// Webhooks need raw body for signature verification
app.use('/api/webhook', express.raw({ type: 'application/json' }), webhookRoutes);

// =====================================================
// BODY PARSING (After webhook routes)
// =====================================================

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// =====================================================
// API ROUTES
// =====================================================

// Health check (no rate limiting)
app.use('/api/health', healthRoutes);

// License verification routes
app.use('/api/license', licenseRoutes);

// Payment checkout routes (with stricter rate limiting)
app.use('/api/checkout', paymentRateLimiter, checkoutRoutes);

// =====================================================
// ROOT ENDPOINT
// =====================================================

app.get('/', (req, res) => {
  res.json({
    name: 'AegisBlock API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/api/health',
      license: {
        verify: 'POST /api/license/verify',
        issue: 'POST /api/license/issue'
      },
      checkout: {
        stripe: 'POST /api/checkout/stripe',
        razorpay: 'POST /api/checkout/razorpay',
        phonepe: 'POST /api/checkout/phonepe',
        upi: 'POST /api/checkout/upi'
      },
      webhooks: {
        stripe: 'POST /api/webhook/stripe',
        razorpay: 'POST /api/webhook/razorpay',
        phonepe: 'POST /api/webhook/phonepe'
      }
    },
    documentation: 'https://docs.aegisblock.com'
  });
});

// =====================================================
// 404 HANDLER
// =====================================================

app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    availableEndpoints: '/api/health, /api/license, /api/checkout'
  });
});

// =====================================================
// ERROR HANDLER (Must be last)
// =====================================================

app.use(errorHandler);

// =====================================================
// START SERVER
// =====================================================

app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║          🛡️  AegisBlock API Server                   ║
║                                                       ║
║  Environment: ${NODE_ENV.padEnd(37)}  ║
║  Port:        ${PORT.toString().padEnd(37)}  ║
║  URL:         http://localhost:${PORT}${' '.repeat(21)}  ║
║                                                       ║
║  Status:      ✅ Running                              ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝

📋 Available Endpoints:
   GET  /                    - API info
   GET  /api/health         - Health check
   POST /api/license/verify - Verify license token
   POST /api/license/issue  - Issue new license
   POST /api/checkout/*     - Payment endpoints (Stripe, Razorpay, PhonePe, UPI)
   POST /api/webhook/*      - Payment webhooks

🔒 Security Features:
   ✅ Helmet security headers
   ✅ CORS protection
   ✅ Rate limiting
   ✅ Request validation
   ✅ Error handling

💳 Supported Payment Methods:
   • Stripe (Cards, International)
   • Razorpay (Cards, UPI, Net Banking, Wallets)
   • PhonePe (UPI, Cards, Wallets)
   • Direct UPI

Ready to accept requests!
  `);
});

// =====================================================
// GRACEFUL SHUTDOWN
// =====================================================

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\nSIGINT received, shutting down gracefully...');
  process.exit(0);
});

module.exports = app;
