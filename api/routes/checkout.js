/**
 * Payment Checkout Routes
 * Supports: Stripe, Razorpay, PhonePe, and Direct UPI
 */

const express = require('express');
const crypto = require('crypto');
const { asyncHandler } = require('../middleware/errorHandler');
const { createTransaction } = require('../database/models');

const router = express.Router();

// Initialize payment gateways
const stripe = process.env.STRIPE_SECRET_KEY
  ? require('stripe')(process.env.STRIPE_SECRET_KEY)
  : null;

const Razorpay = require('razorpay');
const razorpay = (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    })
  : null;

// Pricing configuration
const PRICING = {
  pro: {
    amount: 49900, // ₹499 in paise
    currency: 'INR',
    name: 'AegisBlock Pro - Yearly',
    description: 'Premium ad-blocking with advanced features'
  },
  basic: {
    amount: 29900, // ₹299 in paise
    currency: 'INR',
    name: 'AegisBlock Basic - Yearly',
    description: 'Essential ad-blocking features'
  }
};

/**
 * POST /api/checkout/stripe
 * Create Stripe checkout session
 * Supports: Credit/Debit Cards, International payments
 */
router.post('/stripe', asyncHandler(async (req, res) => {
  if (!stripe) {
    return res.status(503).json({
      error: 'Service Unavailable',
      message: 'Stripe is not configured. Please contact support.'
    });
  }

  const { email, tier = 'pro' } = req.body;

  // Validation
  if (!email || !email.includes('@')) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Valid email is required'
    });
  }

  if (!PRICING[tier]) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Invalid pricing tier'
    });
  }

  const pricing = PRICING[tier];
  const successUrl = `${process.env.FRONTEND_URL || req.headers.origin}/success?session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = `${process.env.FRONTEND_URL || req.headers.origin}/cancel`;

  // Create Stripe checkout session
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [{
      price_data: {
        currency: pricing.currency.toLowerCase(),
        product_data: {
          name: pricing.name,
          description: pricing.description,
          images: ['https://aegisblock.com/images/logo.png']
        },
        unit_amount: pricing.amount
      },
      quantity: 1
    }],
    mode: 'payment',
    success_url: successUrl,
    cancel_url: cancelUrl,
    customer_email: email,
    metadata: {
      tier,
      email,
      product: 'aegisblock'
    }
  });

  console.log(`💳 Stripe checkout created for ${email} (${tier})`);

  res.json({
    success: true,
    provider: 'stripe',
    sessionId: session.id,
    url: session.url,
    tier,
    amount: pricing.amount / 100,
    currency: pricing.currency
  });
}));

/**
 * POST /api/checkout/razorpay
 * Create Razorpay order
 * Supports: UPI, Cards, Net Banking, Wallets (Paytm, PhonePe, etc.)
 */
router.post('/razorpay', asyncHandler(async (req, res) => {
  if (!razorpay) {
    return res.status(503).json({
      error: 'Service Unavailable',
      message: 'Razorpay is not configured. Please contact support.'
    });
  }

  const { email, tier = 'pro' } = req.body;

  // Validation
  if (!email || !email.includes('@')) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Valid email is required'
    });
  }

  if (!PRICING[tier]) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Invalid pricing tier'
    });
  }

  const pricing = PRICING[tier];

  // Create Razorpay order
  const order = await razorpay.orders.create({
    amount: pricing.amount,
    currency: pricing.currency,
    receipt: `receipt_${Date.now()}`,
    notes: {
      tier,
      email,
      product: 'aegisblock'
    }
  });

  console.log(`💳 Razorpay order created for ${email} (${tier})`);

  res.json({
    success: true,
    provider: 'razorpay',
    orderId: order.id,
    amount: pricing.amount,
    currency: pricing.currency,
    key: process.env.RAZORPAY_KEY_ID,
    name: 'AegisBlock',
    description: pricing.description,
    prefill: {
      email,
      name: email.split('@')[0]
    },
    tier
  });
}));

/**
 * POST /api/checkout/phonepe
 * Create PhonePe payment
 * Supports: UPI, Cards, Wallets, Net Banking
 */
router.post('/phonepe', asyncHandler(async (req, res) => {
  const { email, tier = 'pro', phone } = req.body;

  // Validation
  if (!email || !email.includes('@')) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Valid email is required'
    });
  }

  if (!PRICING[tier]) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Invalid pricing tier'
    });
  }

  const pricing = PRICING[tier];
  const merchantId = process.env.PHONEPE_MERCHANT_ID;
  const saltKey = process.env.PHONEPE_SALT_KEY;
  const saltIndex = process.env.PHONEPE_SALT_INDEX || 1;
  const env = process.env.PHONEPE_ENV || 'UAT'; // UAT or PROD

  if (!merchantId || !saltKey) {
    return res.status(503).json({
      error: 'Service Unavailable',
      message: 'PhonePe is not configured. Please use other payment methods.'
    });
  }

  // Generate unique transaction ID
  const merchantTransactionId = `TXN_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  const merchantUserId = `USER_${crypto.createHash('md5').update(email).digest('hex').substring(0, 16)}`;

  // PhonePe payment request payload
  const paymentPayload = {
    merchantId: merchantId,
    merchantTransactionId: merchantTransactionId,
    merchantUserId: merchantUserId,
    amount: pricing.amount * 100, // PhonePe expects amount in paise
    redirectUrl: `${process.env.FRONTEND_URL || 'https://aegisblock.com'}/payment/callback`,
    redirectMode: 'REDIRECT',
    callbackUrl: process.env.PHONEPE_CALLBACK_URL,
    mobileNumber: phone || undefined,
    paymentInstrument: {
      type: 'PAY_PAGE' // Shows all payment options
    }
  };

  // Base64 encode the payload
  const base64Payload = Buffer.from(JSON.stringify(paymentPayload)).toString('base64');

  // Generate X-VERIFY header (SHA256 hash)
  const xVerify = crypto
    .createHash('sha256')
    .update(base64Payload + '/pg/v1/pay' + saltKey)
    .digest('hex') + '###' + saltIndex;

  // PhonePe API endpoint
  const phonePeUrl = env === 'PROD'
    ? 'https://api.phonepe.com/apis/hermes'
    : 'https://api-preprod.phonepe.com/apis/pg-sandbox';

  // Store transaction in database
  try {
    createTransaction({
      merchantTransactionId,
      email,
      tier,
      amount: pricing.amount,
      currency: pricing.currency,
      provider: 'phonepe',
      phone,
      metadata: JSON.stringify({
        merchantUserId,
        redirectUrl: paymentPayload.redirectUrl,
        callbackUrl: paymentPayload.callbackUrl
      })
    });
    console.log(`💳 PhonePe payment initiated and stored in DB for ${email} (${tier})`);
  } catch (dbError) {
    console.error('Failed to store transaction in database:', dbError);
    // Continue even if database fails (for now)
  }

  res.json({
    success: true,
    provider: 'phonepe',
    merchantTransactionId,
    amount: pricing.amount / 100,
    currency: pricing.currency,
    // Client should POST this data to PhonePe
    phonePeRequest: {
      url: `${phonePeUrl}/pg/v1/pay`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY': xVerify
      },
      body: {
        request: base64Payload
      }
    },
    // For testing/display
    redirectUrl: paymentPayload.redirectUrl,
    tier,
    // Return decoded payload for client debugging
    payloadPreview: paymentPayload
  });
}));

/**
 * POST /api/checkout/upi
 * Generate Direct UPI payment link
 * Supports: Google Pay, PhonePe, Paytm, BHIM, any UPI app
 */
router.post('/upi', asyncHandler(async (req, res) => {
  const { email, tier = 'pro' } = req.body;

  // Validation
  if (!email || !email.includes('@')) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Valid email is required'
    });
  }

  if (!PRICING[tier]) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Invalid pricing tier'
    });
  }

  const pricing = PRICING[tier];
  const upiId = process.env.UPI_ID || 'aegisblock@paytm';
  const amount = pricing.amount / 100; // Convert to rupees

  // Generate unique transaction ID
  const transactionId = `TXN${Date.now()}`;
  const transactionNote = `AegisBlock ${tier.toUpperCase()} License`;

  // Generate UPI deep link (works with all UPI apps)
  const upiDeepLink = `upi://pay?pa=${upiId}&pn=AegisBlock&am=${amount}&tn=${encodeURIComponent(transactionNote)}&cu=INR&tr=${transactionId}`;

  // Generate QR code data (same as deep link)
  const qrCodeData = upiDeepLink;

  console.log(`💳 UPI payment link generated for ${email} (${tier})`);

  res.json({
    success: true,
    provider: 'upi',
    upiId,
    amount,
    currency: 'INR',
    transactionId,
    transactionNote,
    // UPI deep link (opens UPI apps directly)
    upiDeepLink,
    // QR code data (for QR code generation)
    qrCodeData,
    // Individual app links
    appLinks: {
      googlePay: `gpay://upi/pay?pa=${upiId}&pn=AegisBlock&am=${amount}&tn=${encodeURIComponent(transactionNote)}&cu=INR&tr=${transactionId}`,
      phonePe: `phonepe://pay?pa=${upiId}&pn=AegisBlock&am=${amount}&tn=${encodeURIComponent(transactionNote)}&cu=INR&tr=${transactionId}`,
      paytm: `paytmmp://pay?pa=${upiId}&pn=AegisBlock&am=${amount}&tn=${encodeURIComponent(transactionNote)}&cu=INR&tr=${transactionId}`
    },
    tier,
    instructions: 'Scan QR code or click the UPI link to pay using any UPI app. After payment, enter the transaction ID to activate your license.'
  });
}));

/**
 * GET /api/checkout/pricing
 * Get pricing information
 */
router.get('/pricing', (req, res) => {
  res.json({
    currency: 'INR',
    tiers: {
      pro: {
        price: PRICING.pro.amount / 100,
        name: PRICING.pro.name,
        description: PRICING.pro.description,
        features: [
          'Unlimited ad blocking',
          'Advanced filter lists',
          'Priority support',
          'Custom filter rules',
          'Multi-device support',
          'Regular updates'
        ]
      },
      basic: {
        price: PRICING.basic.amount / 100,
        name: PRICING.basic.name,
        description: PRICING.basic.description,
        features: [
          'Essential ad blocking',
          'Basic filter lists',
          'Email support',
          'Regular updates'
        ]
      }
    },
    paymentMethods: [
      {
        id: 'stripe',
        name: 'Credit/Debit Card',
        description: 'International cards via Stripe',
        supported: !!stripe
      },
      {
        id: 'razorpay',
        name: 'Razorpay',
        description: 'UPI, Cards, Net Banking, Wallets',
        supported: !!razorpay
      },
      {
        id: 'phonepe',
        name: 'PhonePe',
        description: 'UPI, Cards, Wallets',
        supported: !!(process.env.PHONEPE_MERCHANT_ID && process.env.PHONEPE_SALT_KEY)
      },
      {
        id: 'upi',
        name: 'Direct UPI',
        description: 'Google Pay, PhonePe, Paytm, BHIM',
        supported: true
      }
    ]
  });
});

module.exports = router;
