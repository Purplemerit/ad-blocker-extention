# 🚀 AegisBlock - Complete Deployment Guide

This comprehensive guide covers EVERYTHING you need to deploy, host, and monetize AegisBlock ad blocker extension.

## 📖 What You'll Learn
1. **Complete understanding** of the AegisBlock architecture
2. **Chrome Web Store** publishing (public release)
3. **Backend API** deployment (multiple hosting options)
4. **Self-hosting** for private/enterprise use
5. **Monetization flow** and payment integration
6. **Configuration** and troubleshooting

This guide will help you deploy the entire AegisBlock application including the API server, landing page website, and browser extension.

## 📋 Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Prerequisites](#prerequisites)
3. [Environment Setup](#environment-setup)
4. [Deploy API Server (Railway)](#deploy-api-server-railway)
5. [Deploy Website (Vercel)](#deploy-website-vercel)
6. [Deploy Browser Extension](#deploy-browser-extension)
7. [Configure GitHub Actions CI/CD](#configure-github-actions-cicd)
8. [Post-Deployment Steps](#post-deployment-steps)
9. [Monitoring & Maintenance](#monitoring--maintenance)
10. [Troubleshooting](#troubleshooting)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                  PRODUCTION ARCHITECTURE                 │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  📱 USERS                                                │
│    ↓                                                      │
│    ├──→ Chrome Web Store → Browser Extension             │
│    ├──→ Firefox Add-ons  → Browser Extension             │
│    └──→ aegisblock.com   → Landing Page (Vercel)        │
│                                                           │
│  🌐 FRONTEND                                             │
│    Website: Vercel (Static)                              │
│    URL: https://aegisblock.com                           │
│    Tech: Astro, HTML, CSS                                │
│                                                           │
│  ⚙️  BACKEND                                             │
│    API Server: Railway                                   │
│    URL: https://api.aegisblock.com                       │
│    Tech: Node.js, Express                                │
│    Routes:                                               │
│      - POST /api/license/verify                          │
│      - POST /api/license/issue                           │
│      - POST /api/checkout/stripe                         │
│      - POST /api/checkout/razorpay                       │
│      - POST /api/checkout/phonepe                        │
│      - POST /api/checkout/upi                            │
│      - POST /api/webhook/*                               │
│                                                           │
│  💳 PAYMENT GATEWAYS                                     │
│    - Stripe (International cards)                        │
│    - Razorpay (UPI, cards, wallets)                      │
│    - PhonePe (UPI, wallets)                              │
│    - Direct UPI (GPay, Paytm)                            │
│                                                           │
│  🔄 CI/CD                                                │
│    GitHub Actions:                                       │
│      - Auto-deploy API on push to main                   │
│      - Auto-deploy website on push to main               │
│      - Run tests on pull requests                        │
│      - Build & package extensions                        │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

---

## ✅ Prerequisites

Before starting, ensure you have:

### Accounts
- ✅ GitHub account
- ✅ Railway account (https://railway.app)
- ✅ Vercel account (https://vercel.com)
- ✅ Stripe account (https://stripe.com) - for card payments
- ✅ Razorpay account (https://razorpay.com) - for UPI/wallet payments
- ✅ PhonePe merchant account (https://www.phonepe.com/business/) - for PhonePe payments
- ✅ Chrome Web Store developer account ($5 one-time fee)
- ✅ Firefox Add-ons developer account (free)

### Software
- ✅ Node.js 18+ installed
- ✅ npm or yarn installed
- ✅ Git installed

### Domain (Optional but Recommended)
- ✅ Custom domain (e.g., aegisblock.com) - ~$10-15/year

---

## 🔐 Environment Setup

### 1. Payment Gateway Setup

#### **Stripe**
1. Go to https://dashboard.stripe.com/
2. Get your API keys:
   - `STRIPE_SECRET_KEY`: Dashboard → Developers → API keys → Secret key
   - `STRIPE_PUBLISHABLE_KEY`: Dashboard → Developers → API keys → Publishable key
3. Set up webhooks:
   - Dashboard → Developers → Webhooks → Add endpoint
   - URL: `https://api.aegisblock.com/api/webhook/stripe`
   - Events: `checkout.session.completed`, `checkout.session.expired`
   - Copy `STRIPE_WEBHOOK_SECRET`

#### **Razorpay**
1. Go to https://dashboard.razorpay.com/
2. Get your API keys:
   - `RAZORPAY_KEY_ID`: Settings → API Keys → Key Id
   - `RAZORPAY_KEY_SECRET`: Settings → API Keys → Key Secret
3. Set up webhooks:
   - Settings → Webhooks → Add webhook
   - URL: `https://api.aegisblock.com/api/webhook/razorpay`
   - Events: `payment.captured`, `payment.failed`

#### **PhonePe**
1. Apply for PhonePe merchant account
2. Get credentials:
   - `PHONEPE_MERCHANT_ID`: Your merchant ID
   - `PHONEPE_SALT_KEY`: Salt key for signature generation
   - `PHONEPE_SALT_INDEX`: Salt index (usually 1)
3. Set up callback URL:
   - `PHONEPE_CALLBACK_URL`: `https://api.aegisblock.com/api/webhook/phonepe`

#### **UPI**
1. Set up a UPI ID for direct UPI payments (e.g., yourname@paytm)
2. `UPI_ID`: Your UPI ID

### 2. JWT Secret
Generate a secure JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
Save this as `JWT_SECRET`

---

## 🚂 Deploy API Server (Railway)

### Step 1: Push Code to GitHub
```bash
# Initialize git if not already done
git init
git add .
git commit -m "Initial commit - AegisBlock complete setup"

# Create GitHub repo and push
git remote add origin https://github.com/yourusername/aegisblock.git
git push -u origin main
```

### Step 2: Deploy to Railway

1. **Go to Railway Dashboard**
   - Visit https://railway.app
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your AegisBlock repository

2. **Configure Service**
   - Service name: `aegisblock-api`
   - Root directory: `api`
   - Start command: `npm start` (auto-detected)

3. **Add Environment Variables**
   Click on your service → Variables → Add all these:

   ```env
   NODE_ENV=production
   PORT=3000

   # JWT
   JWT_SECRET=<your-64-char-secret>
   JWT_EXPIRES_IN=365d

   # Stripe
   STRIPE_SECRET_KEY=sk_live_...
   STRIPE_PUBLISHABLE_KEY=pk_live_...
   STRIPE_WEBHOOK_SECRET=whsec_...

   # Razorpay
   RAZORPAY_KEY_ID=rzp_live_...
   RAZORPAY_KEY_SECRET=<your-secret>

   # PhonePe
   PHONEPE_MERCHANT_ID=<your-merchant-id>
   PHONEPE_SALT_KEY=<your-salt-key>
   PHONEPE_SALT_INDEX=1
   PHONEPE_ENV=PROD
   PHONEPE_CALLBACK_URL=https://api.aegisblock.com/api/webhook/phonepe

   # UPI
   UPI_ID=aegisblock@paytm

   # CORS
   ALLOWED_ORIGINS=https://aegisblock.com,chrome-extension://*
   FRONTEND_URL=https://aegisblock.com

   # Rate Limiting
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=100
   PAYMENT_RATE_LIMIT_MAX=5
   ```

4. **Deploy**
   - Railway will automatically deploy
   - Wait for deployment to complete (~2-3 minutes)
   - Copy your Railway URL: `https://aegisblock-api.up.railway.app`

5. **Test Deployment**
   ```bash
   curl https://aegisblock-api.up.railway.app/api/health
   ```
   Should return: `{"status":"healthy",...}`

### Step 3: Add Custom Domain (Optional)

1. **In Railway**:
   - Service → Settings → Domains
   - Click "Add custom domain"
   - Enter: `api.aegisblock.com`

2. **In your DNS provider** (Namecheap, Cloudflare, etc.):
   - Add CNAME record:
     ```
     Type: CNAME
     Name: api
     Value: aegisblock-api.up.railway.app
     ```

3. **Wait for DNS propagation** (~5-30 minutes)

4. **Update Environment Variables**:
   - Update `PHONEPE_CALLBACK_URL` and `FRONTEND_URL` to use custom domain

---

## 🌐 Deploy Website (Vercel)

### Step 1: Prepare Website

1. **Install dependencies**:
   ```bash
   cd website
   npm install
   ```

2. **Test build locally**:
   ```bash
   npm run build
   npm run preview
   ```
   Visit http://localhost:4321 to test

### Step 2: Deploy to Vercel

1. **Install Vercel CLI** (optional):
   ```bash
   npm install -g vercel
   ```

2. **Deploy via Vercel Dashboard** (Recommended):
   - Go to https://vercel.com/dashboard
   - Click "Add New" → "Project"
   - Import your GitHub repository
   - Framework Preset: Astro
   - Root Directory: `website`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Click "Deploy"

3. **Or deploy via CLI**:
   ```bash
   cd website
   vercel login
   vercel --prod
   ```

4. **Test Deployment**:
   - Vercel will provide a URL: `https://aegisblock.vercel.app`
   - Test all pages: Home, Pricing, Download

### Step 3: Add Custom Domain

1. **In Vercel Dashboard**:
   - Project → Settings → Domains
   - Add domain: `aegisblock.com`
   - Add domain: `www.aegisblock.com` (redirect to main)

2. **In your DNS provider**:
   - Add A record:
     ```
     Type: A
     Name: @
     Value: 76.76.21.21 (Vercel's IP)
     ```
   - Add CNAME record:
     ```
     Type: CNAME
     Name: www
     Value: cname.vercel-dns.com
     ```

3. **Wait for DNS propagation** (~5-30 minutes)

4. **Vercel auto-provisions SSL certificate** (Let's Encrypt)

---

## 🧩 Deploy Browser Extension

### Step 1: Build Extensions

```bash
# Build for Chrome
npm run build:chrome

# Build for Firefox
npm run build:firefox
```

Output:
- `dist/chrome/` - Chrome extension
- `dist/firefox/` - Firefox extension

### Step 2: Update Extension Configuration

1. **Update API URLs in extension code**:
   ```javascript
   // src/lib/licenseVerifier.js
   const LICENSE_SERVER = 'https://api.aegisblock.com/api/license/verify';

   // src/ui/upgrade.html
   const checkoutUrl = 'https://api.aegisblock.com';
   ```

2. **Rebuild extensions** after updating URLs

### Step 3: Deploy to Chrome Web Store

1. **Create ZIP file**:
   ```bash
   cd dist/chrome
   zip -r ../../aegisblock-chrome.zip .
   ```

2. **Upload to Chrome Web Store**:
   - Go to https://chrome.google.com/webstore/devconsole
   - Pay $5 developer registration fee (one-time)
   - Click "New Item"
   - Upload `aegisblock-chrome.zip`
   - Fill in store listing details (use `docs/STORE_LISTING.md`)
   - Add screenshots, icons, description
   - Submit for review (1-3 days)

3. **Update Website**:
   - Update download links once approved
   - Chrome Web Store URL: `https://chrome.google.com/webstore/detail/[extension-id]`

### Step 4: Deploy to Firefox Add-ons

1. **Create ZIP file**:
   ```bash
   cd dist/firefox
   zip -r ../../aegisblock-firefox.xpi .
   ```

2. **Upload to Firefox Add-ons**:
   - Go to https://addons.mozilla.org/developers/
   - Create account (free)
   - Click "Submit a New Add-on"
   - Upload `aegisblock-firefox.xpi`
   - Fill in listing details
   - Submit for review (1-5 days)

3. **Update Website**:
   - Firefox Add-ons URL: `https://addons.mozilla.org/firefox/addon/[addon-name]`

---

## ⚙️ Configure GitHub Actions CI/CD

### Step 1: Add GitHub Secrets

Go to your GitHub repo → Settings → Secrets and variables → Actions

Add these secrets:

```
RAILWAY_TOKEN=<get-from-railway-dashboard>
API_URL=https://api.aegisblock.com
VERCEL_TOKEN=<get-from-vercel-settings>
VERCEL_ORG_ID=<get-from-vercel-project-settings>
VERCEL_PROJECT_ID=<get-from-vercel-project-settings>
```

#### How to get tokens:

**Railway Token**:
1. Railway Dashboard → Account Settings → Tokens
2. Create new token → Copy

**Vercel Token**:
1. Vercel Dashboard → Settings → Tokens
2. Create new token → Copy

**Vercel Org/Project IDs**:
1. Vercel Dashboard → Project Settings → General
2. Copy "Project ID" and "Team ID"

### Step 2: Test CI/CD

1. **Make a change**:
   ```bash
   echo "# Test" >> README.md
   git add .
   git commit -m "Test CI/CD"
   git push origin main
   ```

2. **Watch GitHub Actions**:
   - Go to Actions tab in GitHub
   - See workflows running
   - ✅ Deploy API should succeed
   - ✅ Deploy Website should succeed

3. **Verify deployments**:
   - API: `curl https://api.aegisblock.com/api/health`
   - Website: Visit https://aegisblock.com

---

## ✨ Post-Deployment Steps

### 1. Test Payment Flow End-to-End

```bash
# Test Stripe
curl -X POST https://api.aegisblock.com/api/checkout/stripe \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","tier":"pro"}'

# Test Razorpay
curl -X POST https://api.aegisblock.com/api/checkout/razorpay \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","tier":"pro"}'

# Test PhonePe
curl -X POST https://api.aegisblock.com/api/checkout/phonepe \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","tier":"pro"}'

# Test UPI
curl -X POST https://api.aegisblock.com/api/checkout/upi \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","tier":"pro"}'
```

### 2. Test License Flow

```bash
# Issue test license
curl -X POST https://api.aegisblock.com/api/license/issue \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","tier":"pro"}'

# Verify license (use token from above response)
curl -X POST https://api.aegisblock.com/api/license/verify \
  -H "Content-Type: application/json" \
  -d '{"token":"<token-from-above>"}'
```

### 3. Set Up Monitoring

#### **UptimeRobot** (Free):
1. Go to https://uptimerobot.com
2. Add monitor: `https://api.aegisblock.com/api/health`
3. Set alert email

#### **Sentry** (Error Tracking):
1. Go to https://sentry.io
2. Create new project
3. Get DSN
4. Add to Railway env vars: `SENTRY_DSN=<your-dsn>`
5. Install in API:
   ```bash
   cd api
   npm install @sentry/node
   ```
6. Add to `api/server.js`:
   ```javascript
   const Sentry = require('@sentry/node');
   Sentry.init({ dsn: process.env.SENTRY_DSN });
   ```

### 4. Test Extension

1. **Install your published extension**
2. **Start free trial**
3. **Let trial expire** (or manually set `trialEndDate` in past)
4. **Verify payment prompt appears**
5. **Complete test payment**
6. **Enter license token**
7. **Verify extension activates**

---

## 📊 Monitoring & Maintenance

### Daily Checks
- ✅ Check Railway logs for errors
- ✅ Check Vercel deployment status
- ✅ Monitor UptimeRobot alerts

### Weekly Tasks
- ✅ Review Sentry errors
- ✅ Check payment gateway dashboards
- ✅ Review user feedback/support tickets

### Monthly Tasks
- ✅ Update dependencies (`npm update`)
- ✅ Review and update filter lists
- ✅ Check SSL certificate expiration
- ✅ Review API usage and costs

### Quarterly Tasks
- ✅ Security audit (`npm audit`)
- ✅ Performance optimization
- ✅ User survey for feedback

---

## 🔧 Troubleshooting

### API Server Issues

**Problem**: API not responding
```bash
# Check Railway logs
railway logs --service aegisblock-api

# Check health endpoint
curl https://api.aegisblock.com/api/health
```

**Problem**: Payment webhooks not working
- Verify webhook URLs in Stripe/Razorpay/PhonePe dashboards
- Check Railway logs for webhook errors
- Test webhook signature verification

**Problem**: CORS errors
- Add extension origin to `ALLOWED_ORIGINS` env var
- Check `api/server.js` CORS configuration

### Website Issues

**Problem**: Website not updating
```bash
# Check Vercel deployment logs
vercel logs
```

**Problem**: 404 errors
- Check Vercel routing configuration
- Verify build output directory is `dist`

### Extension Issues

**Problem**: Extension not connecting to API
- Check API URL in extension code
- Verify CORS headers allow extension origin
- Check browser console for errors

**Problem**: Trial not working
- Check extension storage (DevTools → Application → Storage)
- Verify trial dates are set correctly
- Check background script logs

---

## 🎉 Success Checklist

- [ ] API deployed to Railway
- [ ] Website deployed to Vercel
- [ ] Custom domains configured
- [ ] SSL certificates active
- [ ] Payment gateways configured
- [ ] Webhooks tested
- [ ] Chrome extension published
- [ ] Firefox extension published
- [ ] CI/CD pipeline working
- [ ] Monitoring set up
- [ ] Error tracking configured
- [ ] End-to-end payment flow tested
- [ ] License verification working
- [ ] Trial system working

---

## 📞 Support

If you encounter issues:

1. Check this guide thoroughly
2. Review Railway/Vercel logs
3. Check GitHub Actions workflow logs
4. Review payment gateway dashboard logs
5. Test with curl commands above

---

**Congratulations! 🎉 Your AegisBlock application is now live!**

Users can:
- Visit https://aegisblock.com to learn about your product
- Download extension from Chrome/Firefox stores
- Complete payments via Stripe, Razorpay, PhonePe, or UPI
- Activate licenses and enjoy ad-free browsing

---

*Last updated: 2025-12-22*
