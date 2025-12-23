# AegisBlock Developer Mode Guide

This guide is for power users who want to customize AegisBlock beyond the standard options.

## Adding Custom Filter Lists

1. Open the options page
2. Go to "Filter Lists" section
3. Click "Import Custom List"
4. Paste your filter list URL or upload a file
5. The extension will parse and apply the filters

## Using the Logger

1. Open the diagnostics page
2. Navigate to "Blocked Resources"
3. See all blocked URLs in real-time
4. Export logs for analysis

## Custom Element Hiding

Add custom CSS selectors in the options page:

```
##.ad-banner
###advertisement
##div[class*="ad"]
```

## Troubleshooting

### Extension Not Blocking

1. Check if extension is enabled (popup toggle)
2. Verify filter lists are loaded (diagnostics page)
3. Check if site is whitelisted
4. Clear cache and reload filters

### Performance Issues

1. Enable "Low Memory Mode" in options
2. Disable unnecessary filter lists
3. Clear old blocked resource logs
4. Restart browser

### False Positives

1. Whitelist the affected site
2. Report false positive (include URL and element)
3. Check if custom filters are causing issues

## Advanced Settings

### Manual Filter Update

```javascript
// In browser console (options page)
chrome.runtime.sendMessage({ type: 'UPDATE_FILTERS' });
```

### Clear All Data

```javascript
// In browser console
chrome.storage.sync.clear();
chrome.storage.local.clear();
```

### Export Debug Info

1. Open diagnostics page
2. Click "Export Debug Info"
3. Share with support if needed

## API Reference

### Messages

- `GET_BLOCKED_COUNT`: Get blocked count for current tab
- `WHITELIST_SITE`: Whitelist a domain
- `CHECK_LICENSE`: Verify Pro license
- `UPDATE_FILTERS`: Force filter update

### Storage Keys

- `settings`: Extension settings
- `blocked_{tabId}`: Blocked count per tab
- `telemetry_*`: Telemetry data (if enabled)

## Contributing Filters

Submit Indian ad network filters:

1. Identify ad network domain
2. Test filter rules
3. Submit via GitHub issue
4. Include test URLs

## Support

For developer questions: dev@aegisblock.example.com

