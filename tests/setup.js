/**
 * Jest Setup File
 */

// Mock chrome/browser APIs
global.chrome = {
  storage: {
    sync: {
      get: jest.fn(),
      set: jest.fn(),
      remove: jest.fn()
    },
    local: {
      get: jest.fn(),
      set: jest.fn(),
      remove: jest.fn()
    },
    onChanged: {
      addListener: jest.fn()
    }
  },
  runtime: {
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn()
    },
    openOptionsPage: jest.fn(),
    getURL: jest.fn((path) => `chrome-extension://test/${path}`)
  },
  tabs: {
    query: jest.fn(),
    sendMessage: jest.fn()
  },
  declarativeNetRequest: {
    updateDynamicRules: jest.fn(),
    getDynamicRules: jest.fn(() => Promise.resolve([]))
  }
};

global.browser = global.chrome;

// Mock fetch
global.fetch = jest.fn();

// Mock IndexedDB (idb library)
// Note: In actual implementation, you may need to mock idb differently
// This is a simplified mock

