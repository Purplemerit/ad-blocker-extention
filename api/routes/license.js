/**
 * License Management Routes
 * Handles license issuance and verification
 */

const express = require('express');
const jwt = require('jsonwebtoken');
const { asyncHandler } = require('../middleware/errorHandler');
const { licenseRateLimiter } = require('../middleware/rateLimiter');
const {
  createOrGetUser,
  createLicense,
  getActiveLicenseByEmail,
  revokeLicenseByEmail,
  getLicensesByEmail
} = require('../database/models');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '365d';

/**
 * POST /api/license/issue
 * Issue a new license token
 */
router.post('/issue', asyncHandler(async (req, res) => {
  const { email, tier = 'pro', paymentId, transactionId } = req.body;

  // Validation
  if (!email || !email.includes('@')) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Valid email is required'
    });
  }

  if (!['pro', 'basic'].includes(tier)) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Tier must be either "pro" or "basic"'
    });
  }

  // Generate license token
  const issuedAt = Date.now();
  const expiresAt = issuedAt + (365 * 24 * 60 * 60 * 1000); // 1 year

  const token = jwt.sign(
    {
      email,
      tier,
      issuedAt,
      expiresAt,
      paymentId: paymentId || null,
      transactionId: transactionId || null
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  // Get or create user
  const user = createOrGetUser(email);

  // Store license in database
  createLicense({
    userId: user.id,
    token,
    tier,
    issuedAt,
    expiresAt,
    paymentId,
    transactionId
  });

  console.log(`✅ License issued for ${email} (${tier} tier)`);

  res.json({
    success: true,
    token,
    tier,
    issuedAt,
    expiresAt,
    validFor: '1 year',
    message: 'License successfully issued'
  });
}));

/**
 * POST /api/license/verify
 * Verify a license token
 */
router.post('/verify', licenseRateLimiter, asyncHandler(async (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'License token is required',
      valid: false
    });
  }

  try {
    // Verify JWT signature and expiration
    const decoded = jwt.verify(token, JWT_SECRET);

    // Additional validation: check if license is still valid
    const now = Date.now();
    if (decoded.expiresAt && decoded.expiresAt < now) {
      return res.json({
        valid: false,
        expired: true,
        message: 'License has expired'
      });
    }

    // Check if license is revoked (check database)
    const storedLicense = getActiveLicenseByEmail(decoded.email);
    if (!storedLicense || storedLicense.revoked || !storedLicense.active) {
      return res.json({
        valid: false,
        revoked: true,
        message: 'License has been revoked'
      });
    }

    // License is valid
    res.json({
      valid: true,
      isPro: decoded.tier === 'pro',
      tier: decoded.tier,
      email: decoded.email,
      issuedAt: decoded.issuedAt,
      expiresAt: decoded.expiresAt,
      daysRemaining: Math.floor((decoded.expiresAt - now) / (1000 * 60 * 60 * 24)),
      token: token // Include token for storage
    });

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        valid: false,
        error: 'Invalid Token',
        message: 'The license token is invalid or corrupted'
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.json({
        valid: false,
        expired: true,
        message: 'License token has expired'
      });
    }

    throw error; // Let error handler handle it
  }
}));

/**
 * POST /api/license/revoke
 * Revoke a license (admin only - add auth middleware in production)
 */
router.post('/revoke', asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Email is required'
    });
  }

  const revoked = revokeLicenseByEmail(email);

  if (!revoked) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'No active license found for this email'
    });
  }

  console.log(`⚠️  License revoked for ${email}`);

  res.json({
    success: true,
    message: 'License successfully revoked'
  });
}));

/**
 * GET /api/license/status/:email
 * Get license status for an email (admin only - add auth in production)
 */
router.get('/status/:email', asyncHandler(async (req, res) => {
  const { email } = req.params;

  const license = getActiveLicenseByEmail(email);
  if (!license) {
    return res.status(404).json({
      error: 'Not Found',
      message: 'No license found for this email'
    });
  }

  res.json({
    email,
    tier: license.tier,
    active: license.active,
    issuedAt: license.issuedAt,
    expiresAt: license.expiresAt,
    paymentId: license.paymentId
  });
}));

module.exports = router;
