# AegisBlock Quick Start Guide

## Installation

### Prerequisites
- Node.js 18+ and npm
- Chrome/Chromium or Firefox for testing

### Setup

```bash
# Clone the repository
git clone <repository-url>
cd aegisblock

# Install dependencies
npm install

# Build the extension
npm run build
```

## Development

### Chrome Development

1. Build Chrome extension:
   ```bash
   npm run build:chrome
   ```

2. Load in Chrome:
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select `dist/chrome` directory

3. Test:
   - Visit a website with ads
   - Click the extension icon
   - Verify ads are blocked

### Firefox Development

1. Build Firefox extension:
   ```bash
   npm run build:firefox
   ```

2. Load in Firefox:
   - Open `about:debugging`
   - Click "This Firefox"
   - Click "Load Temporary Add-on"
   - Select `dist/firefox/manifest.json`

3. Test:
   - Visit a website with ads
   - Click the extension icon
   - Verify ads are blocked

## Testing

```bash
# Unit tests
npm test

# E2E tests (Chrome)
npm run test:e2e:chrome

# E2E tests (Firefox)
npm run test:e2e:firefox

# Coverage
npm run test:coverage
```

## Building for Production

```bash
# Build both
npm run build

# Package Chrome (manual)
cd dist/chrome
zip -r ../../aegisblock-chrome.zip .

# Package Firefox (manual)
cd dist/firefox
zip -r ../../aegisblock-firefox.xpi .
```

## Configuration

### Environment Variables (Server)

Create `.env` file in `server/` directory:

```env
PORT=3000
JWT_SECRET=your-secret-key
STRIPE_SECRET_KEY=sk_test_...
RAZORPAY_KEY_ID=rzp_test_...
UPI_ID=your-upi-id@paytm
```

### Filter Lists

Default filter lists are configured in `src/lib/filterLoader.js`:
- EasyList
- EasyPrivacy
- Indian filters (local)

To add custom lists, edit the `filterLists` array.

## Troubleshooting

### Extension Not Loading
- Check browser console for errors
- Verify manifest.json is valid
- Ensure all files are in correct directories

### Filters Not Updating
- Check network connectivity
- Verify filter list URLs are accessible
- Check IndexedDB in browser DevTools

### Tests Failing
- Ensure extension is built first
- Check that test browsers are installed
- Verify test configuration files

## Next Steps

1. **Generate Icons**: Create icon files (see `scripts/generate-icons.js`)
2. **Configure Payments**: Set up Stripe/Razorpay API keys
3. **Deploy Servers**: Deploy license and checkout servers
4. **Test Thoroughly**: Run full test suite
5. **Store Submission**: Follow `docs/RELEASE_CHECKLIST.md`

## Resources

- **Documentation**: See `docs/` directory
- **Implementation Plan**: `docs/IMPLEMENTATION_PLAN.md`
- **FAQ**: `docs/FAQ.md`
- **Troubleshooting**: `docs/TROUBLESHOOTING.md`

## Support

- **Issues**: GitHub Issues
- **Email**: support@aegisblock.example.com
- **Developer**: dev@aegisblock.example.com

---

**Happy coding! 🚀**

