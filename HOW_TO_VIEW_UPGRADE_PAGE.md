# How to View the Upgrade Page

## 🎯 Method 1: From Extension Options Page (Recommended)

1. **Build the extension**:
   ```bash
   npm run build:chrome
   ```

2. **Load extension in Chrome**:
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select `dist/chrome` folder

3. **Open Options page**:
   - Click the extension icon
   - Click "Options" button
   - OR right-click extension icon → "Options"

4. **Click "Upgrade to Pro" button**:
   - Scroll to "License" section
   - Click the "Upgrade to Pro" button
   - Upgrade page will open in new tab

## 🎯 Method 2: Direct File Access (For Testing)

1. **Build the extension**:
   ```bash
   npm run build:chrome
   ```

2. **Open directly in browser**:
   - Navigate to: `chrome-extension://bbckglmfdacfilikhdnpnkmlfhkmpmgo/ui/upgrade.html`
   - To find your extension ID:
     - Go to `chrome://extensions/`
     - Find AegisBlock extension
     - Copy the ID (long string)
     - Replace `[EXTENSION_ID]` in the URL above

## 🎯 Method 3: Local File (Quick Test)

1. **Open the file directly**:
   - Navigate to: `ads-main/src/ui/upgrade.html`
   - Right-click → "Open with" → Your browser
   - Note: Some features won't work (trial status won't load)

## 📝 What You'll See

The upgrade page shows:
- ✅ Trial status (if in extension context)
- ✅ Pricing: ₹499/year
- ✅ Feature list
- ✅ Payment method buttons (Stripe, Razorpay, UPI)
- ✅ Security note

## 🔧 Customization

### Change Pricing
Edit `src/ui/upgrade.html`:
```html
<div class="price">₹499</div>  <!-- Change this -->
```

### Change Payment URL
Edit `src/ui/upgrade.html` (in JavaScript):
```javascript
const checkoutUrl = 'https://your-checkout-server.com';
```

### Change Features List
Edit `src/ui/upgrade.html` (in the `<ul>` section):
```html
<li>Your feature here</li>
```

## 🚀 Next Steps

1. **Test the upgrade page** using Method 1
2. **Customize** the pricing and features
3. **Set up** your payment server
4. **Update** the checkout URL in the JavaScript

## 💡 Tips

- The upgrade page automatically shows trial status when opened from extension
- Payment buttons are placeholders - connect them to your payment server
- You can style it further by editing the `<style>` section

---

**Quick Test**: Build → Load extension → Open Options → Click "Upgrade to Pro" ✅

