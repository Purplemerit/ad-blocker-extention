module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/e2e/**/*.firefox.test.js'],
  testTimeout: 90000,
  maxWorkers: 1,
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  // Skip E2E tests if browsers aren't available (e.g., in CI without display)
  bail: false
};
