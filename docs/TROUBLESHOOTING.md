# AegisBlock Troubleshooting Guide

## Common Issues

### Extension Not Blocking Ads

**Symptoms**: Ads still appear on websites

**Solutions**:
1. Check if extension is enabled
   - Open popup and verify toggle is ON
2. Verify filter lists are loaded
   - Open diagnostics page
   - Check "Filter Status" section
3. Check site whitelist
   - Open options page
   - Check "Whitelist" section
4. Update filters manually
   - Options page → Filter Lists → "Update Filters Now"
5. Reload the page
   - Hard refresh (Ctrl+Shift+R / Cmd+Shift+R)

### Popup Not Opening

**Symptoms**: Clicking extension icon does nothing

**Solutions**:
1. Reload the extension
   - Chrome: `chrome://extensions/` → Reload
   - Firefox: `about:debugging` → Reload
2. Check for errors
   - Open browser console (F12)
   - Look for error messages
3. Reinstall extension
   - Remove and re-add extension

### High Memory Usage

**Symptoms**: Browser using more memory than expected

**Solutions**:
1. Enable "Low Memory Mode"
   - Options page → Performance → Low Memory Mode
2. Disable unnecessary filter lists
   - Options page → Filter Lists
3. Clear old blocked resource logs
   - Diagnostics page → Clear logs
4. Restart browser

### Settings Not Saving

**Symptoms**: Changes in options page don't persist

**Solutions**:
1. Check browser storage permissions
   - Ensure storage is not disabled
2. Clear browser cache
   - Clear cache and cookies
3. Export and re-import settings
   - Options page → Import/Export

### False Positives

**Symptoms**: Legitimate content is blocked

**Solutions**:
1. Whitelist the site
   - Popup → "Whitelist This Site"
2. Report false positive
   - Include URL and description
   - Email: support@aegisblock.example.com

### Performance Issues

**Symptoms**: Pages load slowly

**Solutions**:
1. Enable "Low Memory Mode"
2. Disable some filter lists
3. Clear browser cache
4. Check diagnostics page for performance metrics

## Advanced Troubleshooting

### Reset Extension

1. Open options page
2. Export settings (backup)
3. Clear all data:
   ```javascript
   // In browser console (options page)
   chrome.storage.sync.clear();
   chrome.storage.local.clear();
   ```
4. Reload extension
5. Re-import settings if needed

### Debug Mode

1. Open diagnostics page
2. Check "Blocked Resources"
3. Check "Performance Metrics"
4. Export debug info if needed

### Check Filter Lists

1. Open diagnostics page
2. Check "Filter Status"
3. Verify all lists are "Active"
4. Update if needed

## Getting Help

If issues persist:

1. Check FAQ: `docs/FAQ.md`
2. Check GitHub issues
3. Email support: support@aegisblock.example.com
4. Include:
   - Browser and version
   - Extension version
   - Steps to reproduce
   - Screenshots if applicable

---

**Last Updated: 2024**

