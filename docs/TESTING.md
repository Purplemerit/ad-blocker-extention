# Testing Guide

## Running Tests

### Unit Tests

```bash
npm test
```

Runs all unit tests with Jest. These tests don't require browsers and should always pass.

### E2E Tests

E2E tests require browser binaries to be installed.

#### Chrome E2E Tests

```bash
npm run test:e2e:chrome
```

**Note**: Chrome E2E tests use Puppeteer. If you encounter WebSocket errors, this is a known issue in some environments. The tests will gracefully skip if browsers can't be launched.

#### Firefox E2E Tests

```bash
# First, install Playwright browsers
npx playwright install

# Then run Firefox E2E tests
npm run test:e2e:firefox
```

**Important**: The command is `npx playwright install` (not "playwrite").

### Test Coverage

```bash
npm run test:coverage
```

Generates a coverage report. Target is 90%+ coverage.

## Test Structure

```
tests/
├── unit/              # Unit tests (fast, no browsers needed)
│   ├── filterLoader.test.js
│   └── storage.test.js
├── e2e/               # End-to-end tests (require browsers)
│   ├── ad-blocking.chrome.test.js
│   └── ad-blocking.firefox.test.js
└── setup.js           # Test setup and mocks
```

## Troubleshooting

### "Browser launch failed"

- **Chrome**: WebSocket errors are common in some environments. Tests will gracefully skip.
- **Firefox**: Run `npx playwright install` to download browser binaries.

### "Extension not built"

Run `npm run build` or `npm run build:chrome` / `npm run build:firefox` first.

### Tests timing out

Increase timeout in Jest config files or use `--testTimeout` flag:
```bash
npm test -- --testTimeout=60000
```

## CI/CD

Tests run automatically in CI. E2E tests may be skipped in headless environments without display servers.

