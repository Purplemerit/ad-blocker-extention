# Payment Setup Guide: PhonePe & Card Payments

This guide explains what you need to attach/implement for PhonePe and card payment handling in AegisBlock.

## 📋 Overview

Currently, your checkout server has:
- ✅ Stripe integration (card payments) - **needs configuration**
- ✅ Razorpay integration (partial) - **needs SDK**
- ❌ PhonePe integration - **needs to be added**

---

## 💳 Card Payment Setup (Stripe)

### What You Need:

1. **Stripe Account & API Keys**
   - Sign up at [stripe.com](https://stripe.com)
   - Get your **Secret Key** (starts with `sk_test_` for testing, `sk_live_` for production)
   - Get your **Publishable Key** (starts with `pk_test_` or `pk_live_`)

2. **Environment Variables**
   Add to `server/.env`:
   ```env
   STRIPE_SECRET_KEY=sk_test_your_secret_key_here
   STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
   STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
   ```

3. **Webhook Endpoint**
   - In Stripe Dashboard → Developers → Webhooks
   - Add endpoint: `https://your-server.com/api/webhook/stripe`
   - Copy the webhook signing secret to `.env`

4. **Frontend Integration**
   - Add Stripe.js to `upgrade.html`:
   ```html
   <script src="https://js.stripe.com/v3/"></script>
   ```

### Current Status:
- ✅ Backend endpoint exists (`/api/checkout/stripe`)
- ❌ Frontend needs Stripe.js integration
- ❌ Webhook handler needs license token issuance

---

## 📱 PhonePe Integration

### What You Need:

1. **PhonePe Merchant Account**
   - Sign up at [phonepe.com/business](https://www.phonepe.com/business/)
   - Complete KYC verification
   - Get your **Merchant ID** and **Salt Key**

2. **PhonePe SDK**
   Install the package:
   ```bash
   cd server
   npm install phonepe-sdk
   ```

3. **Environment Variables**
   Add to `server/.env`:
   ```env
   PHONEPE_MERCHANT_ID=your_merchant_id
   PHONEPE_SALT_KEY=your_salt_key
   PHONEPE_SALT_INDEX=1
   PHONEPE_ENVIRONMENT=sandbox  # or 'production'
   ```

4. **Backend Endpoint** (needs to be added)
   - Create `/api/checkout/phonepe` endpoint
   - Handle payment initiation
   - Handle payment status callback

5. **Frontend Integration**
   - Add PhonePe payment button to `upgrade.html`
   - Integrate PhonePe checkout flow

### Implementation Steps:

#### Step 1: Install PhonePe SDK
```bash
cd ads-main/server
npm install phonepe-sdk
```

#### Step 2: Add PhonePe Endpoint to `checkout-server.js`
You'll need to add:
- Payment initiation endpoint
- Payment status callback endpoint
- Payment verification logic

#### Step 3: Update Frontend
- Add PhonePe button to `upgrade.html`
- Implement payment flow

---

## 🏦 Razorpay Setup (For Cards/UPI/Net Banking)

### What You Need:

1. **Razorpay Account**
   - Sign up at [razorpay.com](https://razorpay.com)
   - Get **Key ID** and **Key Secret**

2. **Razorpay SDK**
   Install the package:
   ```bash
   cd server
   npm install razorpay
   ```

3. **Environment Variables**
   Add to `server/.env`:
   ```env
   RAZORPAY_KEY_ID=rzp_test_your_key_id
   RAZORPAY_KEY_SECRET=rzp_test_your_key_secret
   ```

4. **Webhook Setup**
   - In Razorpay Dashboard → Settings → Webhooks
   - Add endpoint: `https://your-server.com/api/webhook/razorpay`
   - Copy webhook secret

### Current Status:
- ⚠️ Backend endpoint exists but uses simplified implementation
- ❌ Needs Razorpay SDK for proper order creation
- ❌ Needs webhook handler

---

## 📦 Required NPM Packages

Add these to `server/package.json`:

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "jsonwebtoken": "^9.0.2",
    "stripe": "^13.6.0",
    "razorpay": "^2.9.2",
    "phonepe-sdk": "^1.0.0"
  }
}
```

Then run:
```bash
cd server
npm install
```

---

## 🔧 Complete Setup Checklist

### For Card Payments (Stripe):
- [ ] Create Stripe account
- [ ] Get API keys (Secret + Publishable)
- [ ] Set up webhook endpoint
- [ ] Add environment variables
- [ ] Install Stripe.js in frontend
- [ ] Update `upgrade.html` with Stripe checkout
- [ ] Test payment flow

### For PhonePe:
- [ ] Create PhonePe merchant account
- [ ] Complete KYC verification
- [ ] Get Merchant ID and Salt Key
- [ ] Install `phonepe-sdk` package
- [ ] Add environment variables
- [ ] Implement `/api/checkout/phonepe` endpoint
- [ ] Implement payment callback handler
- [ ] Add PhonePe button to `upgrade.html`
- [ ] Test payment flow

### For Razorpay:
- [ ] Create Razorpay account
- [ ] Get Key ID and Key Secret
- [ ] Install `razorpay` package
- [ ] Add environment variables
- [ ] Update Razorpay endpoint with SDK
- [ ] Set up webhook handler
- [ ] Test payment flow

---

## 🔐 Security Considerations

1. **Never expose secret keys in frontend code**
2. **Always verify payments server-side via webhooks**
3. **Use HTTPS in production**
4. **Validate payment amounts server-side**
5. **Store sensitive keys in environment variables only**

---

## 📝 Next Steps

1. **Choose your payment methods** (Stripe, PhonePe, Razorpay, or all)
2. **Set up accounts** for chosen payment gateways
3. **Install required SDKs**
4. **Add environment variables**
5. **Implement missing endpoints** (especially PhonePe)
6. **Update frontend** to integrate payment flows
7. **Test thoroughly** in sandbox/test mode
8. **Set up webhooks** for payment verification
9. **Issue license tokens** after successful payment

---

## 🆘 Need Help?

- **Stripe Docs**: https://stripe.com/docs
- **PhonePe Docs**: https://developer.phonepe.com/
- **Razorpay Docs**: https://razorpay.com/docs/

---

**Quick Start**: Start with Stripe (easiest) → Add Razorpay → Add PhonePe



