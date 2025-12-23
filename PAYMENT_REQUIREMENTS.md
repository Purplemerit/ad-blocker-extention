# Payment Requirements: Quick Checklist

## What You Need to Attach/Implement

### 💳 **Card Payments (Stripe)**

**Attach/Configure:**
1. ✅ Stripe account credentials
2. ✅ Environment variables: `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`
3. ✅ Stripe.js library in frontend (`upgrade.html`)
4. ✅ Webhook endpoint for payment verification
5. ✅ License token issuance after successful payment

**Status:** Backend endpoint exists, needs frontend integration

---

### 📱 **PhonePe Payments**

**Attach/Implement:**
1. ❌ PhonePe merchant account (Merchant ID + Salt Key)
2. ❌ Install `phonepe-sdk` package: `npm install phonepe-sdk`
3. ❌ Add `/api/checkout/phonepe` endpoint in `checkout-server.js`
4. ❌ Add `/api/webhook/phonepe` callback handler
5. ❌ Add PhonePe button to `upgrade.html`
6. ❌ Environment variables: `PHONEPE_MERCHANT_ID`, `PHONEPE_SALT_KEY`, `PHONEPE_SALT_INDEX`

**Status:** Not implemented - needs full integration

---

### 🏦 **Razorpay (Cards/UPI/Net Banking)**

**Attach/Configure:**
1. ⚠️ Razorpay account credentials (Key ID + Key Secret)
2. ⚠️ Install `razorpay` package: `npm install razorpay`
3. ⚠️ Update Razorpay endpoint to use SDK (currently simplified)
4. ⚠️ Add webhook handler for Razorpay
5. ⚠️ Environment variables: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`

**Status:** Partially implemented, needs SDK integration

---

## 📦 Required NPM Packages

```bash
cd ads-main/server
npm install razorpay phonepe-sdk
```

---

## 🔑 Environment Variables Needed

Create `server/.env` file with:

```env
# Stripe (Card Payments)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Razorpay
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=rzp_test_...

# PhonePe
PHONEPE_MERCHANT_ID=your_merchant_id
PHONEPE_SALT_KEY=your_salt_key
PHONEPE_SALT_INDEX=1
PHONEPE_ENVIRONMENT=sandbox

# Server
PORT=3001
JWT_SECRET=your_jwt_secret
```

---

## 🎯 Priority Order

1. **Stripe (Card)** - Easiest, most common
2. **Razorpay** - Good for Indian market (UPI + Cards)
3. **PhonePe** - Popular in India, needs full implementation

---

## 📝 Files to Modify

1. `server/checkout-server.js` - Add PhonePe endpoint, update Razorpay
2. `server/package.json` - Add dependencies
3. `src/ui/upgrade.html` - Add payment buttons and integration
4. `server/.env` - Add all API keys

---

**See `PAYMENT_SETUP_GUIDE.md` for detailed implementation steps.**





