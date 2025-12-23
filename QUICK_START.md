# ⚡ AegisBlock - Quick Start Guide

Get your AegisBlock application up and running in minutes!

## 🚀 30-Minute Setup (Local Development)

### Prerequisites
- Node.js 18+ installed
- npm installed
- Git installed

### Step 1: Clone & Install (5 min)

```bash
# Clone repository
git clone https://github.com/yourusername/aegisblock.git
cd aegisblock

# Install API dependencies
cd api
npm install
cd ..

# Install website dependencies
cd website
npm install
cd ..

# Install extension dependencies
npm install
```

### Step 2: Set Up Environment Variables (5 min)

```bash
# Create API .env file
cd api
cp .env.example .env
```

Edit `api/.env` and add minimal config:
```env
NODE_ENV=development
PORT=3000
JWT_SECRET=your-test-secret-key-min-32-chars
FRONTEND_URL=http://localhost:4321

# For testing, use Stripe test keys (get from https://dashboard.stripe.com/test/apikeys)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...

# Optional: Add Razorpay/PhonePe later
```

### Step 3: Start Development Servers (2 min)

Open 3 terminal windows:

**Terminal 1 - API Server:**
```bash
cd api
npm run dev
```
API running at: http://localhost:3000

**Terminal 2 - Website:**
```bash
cd website
npm run dev
```
Website running at: http://localhost:4321

**Terminal 3 - Extension (optional):**
```bash
npm run build:chrome
```

### Step 4: Test Everything (5 min)

**Test API:**
```bash
curl http://localhost:3000/api/health
```

**Test Website:**
Open http://localhost:4321 in browser

**Test Extension:**
1. Open Chrome → `chrome://extensions`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select `dist/chrome` folder
5. Click extension icon → Start trial

### Step 5: Test Payment Flow (10 min)

1. **Get Stripe Test Card:**
   - Card: `4242 4242 4242 4242`
   - Expiry: Any future date
   - CVC: Any 3 digits

2. **Test Checkout:**
   ```bash
   curl -X POST http://localhost:3000/api/checkout/stripe \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","tier":"pro"}'
   ```

3. **Open returned URL** → Complete test payment

4. **Test License:**
   ```bash
   curl -X POST http://localhost:3000/api/license/issue \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","tier":"pro"}'
   ```

---

## 🎯 Next Steps

Now that everything works locally:

1. **Deploy to Production** - Follow [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
2. **Configure Real Payment Gateways** - Add Razorpay, PhonePe
3. **Publish Extensions** - Submit to Chrome/Firefox stores
4. **Set Up Monitoring** - Add Sentry, UptimeRobot

---

## 📁 Project Structure

```
aegisblock/
├── api/                    # Backend API server
│   ├── server.js          # Main server file
│   ├── routes/            # API routes
│   ├── middleware/        # Security, rate limiting
│   └── package.json
│
├── website/               # Landing page
│   ├── src/
│   │   ├── pages/        # Astro pages
│   │   ├── layouts/      # Page layouts
│   │   └── styles/       # CSS
│   └── package.json
│
├── src/                   # Browser extension
│   ├── background/       # Service worker
│   ├── content/          # Content scripts
│   ├── lib/              # Core libraries
│   └── ui/               # Extension UI
│
├── .github/              # CI/CD workflows
├── docs/                 # Documentation
└── DEPLOYMENT_GUIDE.md   # Full deployment guide
```

---

## 🔧 Common Commands

### Development
```bash
# Start API dev server with hot reload
cd api && npm run dev

# Start website dev server
cd website && npm run dev

# Build extension for Chrome
npm run build:chrome

# Build extension for Firefox
npm run build:firefox
```

### Testing
```bash
# Run API tests
cd api && npm test

# Run extension tests
npm test

# Run E2E tests
npm run test:e2e
```

### Production Build
```bash
# Build website for production
cd website && npm run build

# Build extensions for production
npm run build
```

---

## 💡 Tips

1. **Use Test Mode First**: Always test with Stripe test keys before going live
2. **Check Logs**: Railway/Vercel provide excellent log viewers
3. **Monitor Health**: Use `/api/health/detailed` to check service status
4. **Rate Limiting**: Payment endpoints are rate-limited (5 requests per 15 min)
5. **CORS**: Extension origins are auto-allowed in dev mode

---

## ❓ FAQ

**Q: Can I skip payment gateway setup for testing?**
A: Yes! The app works without payment gateways. Trial system and local testing don't require them.

**Q: Do I need a custom domain?**
A: No, Railway and Vercel provide URLs. Custom domains are optional but recommended for production.

**Q: Can I use a different payment gateway?**
A: Yes! The checkout system is modular. Add new routes in `api/routes/checkout.js`.

**Q: How do I update filter lists?**
A: Filter lists auto-update every 24 hours. Manual update: Extension options → Update filters.

**Q: Is there a database?**
A: Currently no database - JWT tokens are stateless. For production at scale, add PostgreSQL/MongoDB.

---

## 🆘 Troubleshooting

**Port already in use:**
```bash
# Kill process on port 3000
npx kill-port 3000
```

**Extension not loading:**
```bash
# Rebuild extension
npm run build:chrome
# Refresh in chrome://extensions
```

**CORS errors:**
```bash
# Check ALLOWED_ORIGINS in api/.env includes your frontend URL
```

**Payment webhook not working locally:**
```bash
# Use ngrok to expose local server
npx ngrok http 3000
# Update webhook URL in Stripe dashboard
```

---

## 📚 Further Reading

- [Full Deployment Guide](./DEPLOYMENT_GUIDE.md) - Complete production deployment steps
- [Architecture Overview](./docs/IMPLEMENTATION_PLAN.md) - Detailed technical architecture
- [Contributing](./docs/CONTRIBUTING.md) - How to contribute
- [Privacy Policy](./docs/PRIVACY_POLICY.md) - Privacy practices

---

**Happy building! 🎉**

Need help? Create an issue on GitHub or email support@aegisblock.com
