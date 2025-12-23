/**
 * Health Check Routes
 * Monitor API status and dependencies
 */

const express = require('express');
const router = express.Router();

/**
 * GET /api/health
 * Basic health check
 */
router.get('/', (req, res) => {
  const uptime = process.uptime();
  const memoryUsage = process.memoryUsage();

  res.json({
    status: 'healthy',
    uptime: {
      seconds: Math.floor(uptime),
      formatted: formatUptime(uptime)
    },
    timestamp: new Date().toISOString(),
    memory: {
      rss: `${Math.round(memoryUsage.rss / 1024 / 1024)}MB`,
      heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
      heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`
    },
    environment: process.env.NODE_ENV || 'development'
  });
});

/**
 * GET /api/health/detailed
 * Detailed health check with service status
 */
router.get('/detailed', (req, res) => {
  const services = {
    stripe: {
      enabled: !!process.env.STRIPE_SECRET_KEY,
      configured: !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET)
    },
    razorpay: {
      enabled: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      configured: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
    },
    phonepe: {
      enabled: !!(process.env.PHONEPE_MERCHANT_ID && process.env.PHONEPE_SALT_KEY),
      configured: !!(process.env.PHONEPE_MERCHANT_ID && process.env.PHONEPE_SALT_KEY)
    },
    upi: {
      enabled: !!process.env.UPI_ID,
      configured: !!process.env.UPI_ID
    },
    jwt: {
      enabled: !!process.env.JWT_SECRET,
      configured: !!process.env.JWT_SECRET
    }
  };

  const allServicesHealthy = Object.values(services).every(s => s.enabled);

  res.json({
    status: allServicesHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    services,
    warnings: getWarnings(services)
  });
});

/**
 * GET /api/health/ready
 * Kubernetes readiness probe
 */
router.get('/ready', (req, res) => {
  const isReady = !!process.env.JWT_SECRET; // Minimum requirement

  if (isReady) {
    res.status(200).json({ ready: true });
  } else {
    res.status(503).json({ ready: false, reason: 'Missing JWT_SECRET' });
  }
});

/**
 * GET /api/health/live
 * Kubernetes liveness probe
 */
router.get('/live', (req, res) => {
  res.status(200).json({ alive: true });
});

// Helper functions
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  parts.push(`${secs}s`);

  return parts.join(' ');
}

function getWarnings(services) {
  const warnings = [];

  if (!services.stripe.enabled) {
    warnings.push('Stripe not configured - card payments unavailable');
  }
  if (!services.razorpay.enabled) {
    warnings.push('Razorpay not configured - UPI/wallet payments via Razorpay unavailable');
  }
  if (!services.phonepe.enabled) {
    warnings.push('PhonePe not configured - PhonePe payments unavailable');
  }
  if (!services.jwt.enabled) {
    warnings.push('JWT_SECRET missing - license system may not work');
  }

  return warnings;
}

module.exports = router;
