/**
 * Checkout Server for AegisBlock
 * Handles Stripe and Razorpay payments
 * Run with: node server/checkout-server.js
 */

const express = require('express');
const cors = require('cors');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Stripe checkout
app.post('/api/checkout/stripe', async (req, res) => {
  try {
    const { email, tier = 'pro' } = req.body;
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'inr',
            product_data: {
              name: 'AegisBlock Pro',
              description: 'Premium ad-blocking features'
            },
            unit_amount: tier === 'pro' ? 49900 : 29900 // ₹499 or ₹299
          },
          quantity: 1
        }
      ],
      mode: 'payment',
      success_url: `${req.headers.origin}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.origin}/cancel`,
      customer_email: email
    });
    
    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Razorpay checkout
app.post('/api/checkout/razorpay', async (req, res) => {
  try {
    const { email, tier = 'pro' } = req.body;
    const amount = tier === 'pro' ? 49900 : 29900; // in paise
    
    // Create Razorpay order (simplified - use Razorpay SDK in production)
    const orderId = `order_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    
    res.json({
      orderId,
      amount,
      currency: 'INR',
      key: process.env.RAZORPAY_KEY_ID,
      name: 'AegisBlock',
      description: 'Premium ad-blocking features',
      prefill: {
        email
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// UPI/Google Pay (simplified)
app.post('/api/checkout/upi', async (req, res) => {
  try {
    const { email, tier = 'pro' } = req.body;
    const amount = tier === 'pro' ? 499 : 299;
    
    // Generate UPI payment link
    const upiId = process.env.UPI_ID || 'your-upi-id@paytm';
    const transactionId = `TXN${Date.now()}`;
    
    res.json({
      upiId,
      amount,
      transactionId,
      note: 'AegisBlock Pro License'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Payment webhook (Stripe)
app.post('/api/webhook/stripe', express.raw({ type: 'application/json' }), (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    // Issue license token here
    // Call license server to issue token
  }
  
  res.json({ received: true });
});

app.listen(PORT, () => {
  console.log(`Checkout server running on port ${PORT}`);
});

