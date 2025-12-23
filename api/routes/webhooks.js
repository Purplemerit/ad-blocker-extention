/**
 * Payment Webhook Routes
 * Handles payment confirmations from Stripe, Razorpay, and PhonePe
 */

const express = require('express');
const crypto = require('crypto');
const { asyncHandler } = require('../middleware/errorHandler');
const {
  getTransactionByMerchantId,
  updateTransaction,
  logPaymentEvent
} = require('../database/models');

const router = express.Router();

// Initialize Stripe
const stripe = process.env.STRIPE_SECRET_KEY
  ? require('stripe')(process.env.STRIPE_SECRET_KEY)
  : null;

// Helper: Issue license after successful payment
const issueLicense = async (email, tier, paymentId, provider) => {
  try {
    // Call license issuance endpoint
    const response = await fetch(`http://localhost:${process.env.PORT || 3000}/api/license/issue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        tier,
        paymentId,
        transactionId: `${provider}_${paymentId}`
      })
    });

    const data = await response.json();

    if (data.success) {
      console.log(`✅ License auto-issued for ${email} via ${provider}`);

      // TODO: Send email with license token
      // await sendLicenseEmail(email, data.token);

      return data.token;
    } else {
      console.error(`❌ Failed to issue license for ${email}:`, data);
      return null;
    }
  } catch (error) {
    console.error(`❌ Error issuing license for ${email}:`, error);
    return null;
  }
};

/**
 * POST /api/webhook/stripe
 * Handle Stripe webhook events
 */
router.post('/stripe', asyncHandler(async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Stripe not configured' });
  }

  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error('⚠️  Stripe webhook secret not configured');
    return res.status(500).json({ error: 'Webhook secret not configured' });
  }

  let event;

  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('⚠️  Stripe webhook signature verification failed:', err.message);
    return res.status(400).json({ error: `Webhook Error: ${err.message}` });
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object;

      console.log('💰 Stripe payment successful:', {
        sessionId: session.id,
        email: session.customer_email,
        amount: session.amount_total / 100,
        tier: session.metadata.tier
      });

      // Auto-issue license
      await issueLicense(
        session.customer_email,
        session.metadata.tier || 'pro',
        session.id,
        'stripe'
      );

      break;

    case 'checkout.session.expired':
      console.log('⏰ Stripe session expired:', event.data.object.id);
      break;

    case 'payment_intent.payment_failed':
      console.log('❌ Stripe payment failed:', event.data.object.id);
      break;

    default:
      console.log(`Unhandled Stripe event type: ${event.type}`);
  }

  res.json({ received: true });
}));

/**
 * POST /api/webhook/razorpay
 * Handle Razorpay webhook events
 */
router.post('/razorpay', asyncHandler(async (req, res) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;

  if (!secret) {
    console.error('⚠️  Razorpay secret not configured');
    return res.status(500).json({ error: 'Webhook secret not configured' });
  }

  // Verify webhook signature
  const shasum = crypto.createHmac('sha256', secret);
  shasum.update(JSON.stringify(req.body));
  const digest = shasum.digest('hex');

  const razorpaySignature = req.headers['x-razorpay-signature'];

  if (digest !== razorpaySignature) {
    console.error('⚠️  Razorpay webhook signature verification failed');
    return res.status(400).json({ error: 'Invalid signature' });
  }

  const event = req.body.event;
  const payload = req.body.payload.payment.entity;

  // Handle events
  switch (event) {
    case 'payment.captured':
      console.log('💰 Razorpay payment captured:', {
        paymentId: payload.id,
        orderId: payload.order_id,
        amount: payload.amount / 100,
        email: payload.email
      });

      // Extract email and tier from order notes
      const email = payload.email || payload.notes?.email;
      const tier = payload.notes?.tier || 'pro';

      if (email) {
        await issueLicense(email, tier, payload.id, 'razorpay');
      } else {
        console.error('❌ No email found in Razorpay payment');
      }

      break;

    case 'payment.failed':
      console.log('❌ Razorpay payment failed:', payload.id);
      break;

    default:
      console.log(`Unhandled Razorpay event: ${event}`);
  }

  res.json({ received: true });
}));

/**
 * POST /api/webhook/phonepe
 * Handle PhonePe webhook/callback
 */
router.post('/phonepe', asyncHandler(async (req, res) => {
  const saltKey = process.env.PHONEPE_SALT_KEY;
  const saltIndex = process.env.PHONEPE_SALT_INDEX || 1;

  if (!saltKey) {
    console.error('⚠️  PhonePe salt key not configured');
    return res.status(500).json({ error: 'Webhook not configured' });
  }

  // PhonePe sends base64 encoded response
  const base64Response = req.body.response;
  const xVerify = req.headers['x-verify'];

  if (!base64Response || !xVerify) {
    return res.status(400).json({ error: 'Invalid request' });
  }

  // Verify signature
  const expectedXVerify = crypto
    .createHash('sha256')
    .update(base64Response + saltKey)
    .digest('hex') + '###' + saltIndex;

  if (xVerify !== expectedXVerify) {
    console.error('⚠️  PhonePe webhook signature verification failed');
    return res.status(400).json({ error: 'Invalid signature' });
  }

  // Decode response
  const decodedResponse = JSON.parse(Buffer.from(base64Response, 'base64').toString());

  console.log('PhonePe webhook received:', decodedResponse);

  // Log payment event
  try {
    logPaymentEvent({
      merchantTransactionId: decodedResponse.data?.merchantTransactionId,
      eventType: decodedResponse.code,
      eventData: decodedResponse
    });
  } catch (error) {
    console.error('Failed to log payment event:', error);
  }

  // Handle success
  if (decodedResponse.success && decodedResponse.code === 'PAYMENT_SUCCESS') {
    const data = decodedResponse.data;

    console.log('💰 PhonePe payment successful:', {
      merchantTransactionId: data.merchantTransactionId,
      transactionId: data.transactionId,
      amount: data.amount / 100
    });

    try {
      // Get transaction from database
      const transaction = getTransactionByMerchantId(data.merchantTransactionId);

      if (transaction) {
        // Update transaction status
        updateTransaction(data.merchantTransactionId, {
          status: 'success',
          providerTransactionId: data.transactionId,
          paymentMethod: data.paymentInstrument?.type || 'unknown',
          metadata: JSON.stringify(decodedResponse)
        });

        // Issue license
        await issueLicense(transaction.email, transaction.tier, data.transactionId, 'phonepe');

        console.log(`✅ PhonePe payment processed for ${transaction.email}`);
      } else {
        console.error('❌ Transaction not found in database:', data.merchantTransactionId);
      }
    } catch (error) {
      console.error('Error processing PhonePe webhook:', error);
    }
  } else {
    console.log('❌ PhonePe payment failed:', decodedResponse);

    // Update transaction status to failed
    try {
      if (decodedResponse.data?.merchantTransactionId) {
        updateTransaction(decodedResponse.data.merchantTransactionId, {
          status: 'failed',
          metadata: JSON.stringify(decodedResponse)
        });
      }
    } catch (error) {
      console.error('Failed to update transaction status:', error);
    }
  }

  res.json({ received: true });
}));

/**
 * GET /api/webhook/phonepe/status/:merchantTransactionId
 * Check PhonePe payment status (client polling endpoint)
 */
router.get('/phonepe/status/:merchantTransactionId', asyncHandler(async (req, res) => {
  const { merchantTransactionId } = req.params;
  const merchantId = process.env.PHONEPE_MERCHANT_ID;
  const saltKey = process.env.PHONEPE_SALT_KEY;
  const saltIndex = process.env.PHONEPE_SALT_INDEX || 1;
  const env = process.env.PHONEPE_ENV || 'UAT';

  if (!merchantId || !saltKey) {
    return res.status(503).json({ error: 'PhonePe not configured' });
  }

  // Generate X-VERIFY for status check
  const xVerify = crypto
    .createHash('sha256')
    .update(`/pg/v1/status/${merchantId}/${merchantTransactionId}` + saltKey)
    .digest('hex') + '###' + saltIndex;

  const phonePeUrl = env === 'PROD'
    ? 'https://api.phonepe.com/apis/hermes'
    : 'https://api-preprod.phonepe.com/apis/pg-sandbox';

  // Call PhonePe status API
  const response = await fetch(
    `${phonePeUrl}/pg/v1/status/${merchantId}/${merchantTransactionId}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY': xVerify,
        'X-MERCHANT-ID': merchantId
      }
    }
  );

  const data = await response.json();

  res.json(data);
}));

module.exports = router;
