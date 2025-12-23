# AegisBlock

A high-performance, privacy-first ad-blocker optimized for India. Built for Chrome (Manifest V3), Firefox (Manifest V2), and Brave.

## Features

- **Privacy-First**: No telemetry by default, opt-in only
- **High Performance**: Bloom filters and trie-based matching for minimal overhead
- **Indian-Optimized**: Curated filters for Indian ad networks and trackers
- **Cross-Browser**: Works on Chrome, Firefox, and Brave
- **Developer-Friendly**: Full diagnostics, custom filter support, and logging

## Development

### Prerequisites

- Node.js 18+ and npm
- Chrome/Chromium for Chrome build testing
- Firefox for Firefox build testing

### Setup

```bash
npm install
```

### Build

```bash
# Build both Chrome and Firefox
npm run build

# Build Chrome only
npm run build:chrome

# Build Firefox only
npm run build:firefox
```

### Testing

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

**Note**: For E2E tests, you need to install browser binaries first:
```bash
# Install Playwright browsers (for Firefox E2E tests)
npx playwright install

# Puppeteer browsers are usually auto-installed with npm install
```

### Development Mode

1. Build the extension: `npm run build:chrome` or `npm run build:firefox`
2. Load unpacked extension:
   - **Chrome**: Go to `chrome://extensions/`, enable Developer mode, click "Load unpacked", select `dist/chrome`
   - **Firefox**: Go to `about:debugging`, click "This Firefox", click "Load Temporary Add-on", select `dist/firefox/manifest.json`

## Project Structure

```
├── src/
│   ├── background/          # Service worker
│   ├── content/             # Content scripts
│   ├── lib/                 # Core libraries (filter loader, matcher)
│   ├── ui/                  # Popup, options, diagnostics
│   ├── storage/             # Storage utilities
│   └── locales/            # i18n translations
├── filters/                 # Filter lists
├── tests/                   # Test suites
├── docs/                    # Documentation
├── security.txt             # Security contact and policy (RFC 9116)
├── llms.txt                 # LLM discovery file
└── build.js                 # Build script
```

## Security

If you discover a security vulnerability, please report it to **security@aegisblock.example.com**. See [security.txt](security.txt) for our security policy and reporting guidelines.

## Contributing

See [CONTRIBUTING.md](docs/CONTRIBUTING.md) for guidelines.

## License

MIT

