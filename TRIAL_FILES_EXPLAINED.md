# Trial System Files - What's Required?

## ✅ ESSENTIAL FILES (Must Have)

### 1. `src/lib/trialManager.js` - **REQUIRED**
- Core trial logic (tracks trial dates, checks expiration)
- **Size**: ~230 lines
- **Can't remove**: This is the brain of the trial system

### 2. `src/lib/licenseVerifier.js` - **REQUIRED** (Modified)
- Checks both license AND trial status
- **Change**: Added trial checking
- **Can't remove**: Needed to verify access

### 3. `src/background/background.js` - **REQUIRED** (Modified)
- Enforces trial (stops blocking when expired)
- **Change**: Added trial check before blocking
- **Can't remove**: Controls ad blocking

## 🟡 OPTIONAL FILES (Can Simplify)

### 4. `src/ui/payment-prompt.html/css/js` - **OPTIONAL**
- Full payment UI page
- **Can simplify**: Instead of separate page, show alert or use popup
- **Alternative**: Simple browser alert or redirect to website

### 5. `src/ui/popup.html/js/css` - **OPTIONAL** (Modified)
- Shows trial banner in popup
- **Can simplify**: Remove banner, just show in options page
- **Alternative**: Only show trial status in options page

## 💡 SIMPLIFIED VERSION

If you want **MINIMAL files**, you only need:

1. ✅ `trialManager.js` - Track trial
2. ✅ `licenseVerifier.js` - Check access  
3. ✅ `background.js` - Enforce blocking

**Remove these:**
- ❌ `payment-prompt.html/css/js` - Use simple alert or redirect
- ❌ Popup trial banner - Show only in options

## 🎯 RECOMMENDED SIMPLIFICATION

Instead of full payment page, use:
- Simple `alert()` or `confirm()` dialog
- Redirect to your website for payment
- Show trial status only in options page

Would you like me to create a simplified version with fewer files?

