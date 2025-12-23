/**
 * Storage Module Unit Tests
 */

import { Storage } from '../../src/storage/storage.js';

describe('Storage', () => {
  let storage;

  beforeEach(() => {
    storage = new Storage();
    chrome.storage.sync.get.mockClear();
    chrome.storage.sync.set.mockClear();
    chrome.storage.local.get.mockClear();
    chrome.storage.local.set.mockClear();
  });

  describe('getSettings', () => {
    test('should return default settings when none exist', async () => {
      chrome.storage.sync.get.mockResolvedValue({});
      const settings = await storage.getSettings();
      expect(settings.enabled).toBe(true);
      expect(settings.telemetry).toBe(false);
    });

    test('should return saved settings', async () => {
      chrome.storage.sync.get.mockResolvedValue({
        settings: { enabled: false, telemetry: true }
      });
      const settings = await storage.getSettings();
      expect(settings.enabled).toBe(false);
      expect(settings.telemetry).toBe(true);
    });

    test('should fallback to local storage if sync fails', async () => {
      chrome.storage.sync.get.mockRejectedValue(new Error('Sync failed'));
      chrome.storage.local.get.mockResolvedValue({
        settings: { enabled: false }
      });
      const settings = await storage.getSettings();
      expect(settings.enabled).toBe(false);
    });
  });

  describe('whitelistSite', () => {
    test('should add domain to whitelist', async () => {
      chrome.storage.sync.get.mockResolvedValue({
        settings: { whitelist: [] }
      });
      chrome.storage.sync.set.mockResolvedValue();
      
      await storage.whitelistSite('example.com');
      
      expect(chrome.storage.sync.set).toHaveBeenCalledWith({
        settings: expect.objectContaining({
          whitelist: ['example.com']
        })
      });
    });

    test('should not add duplicate domains', async () => {
      chrome.storage.sync.get.mockResolvedValue({
        settings: { whitelist: ['example.com'] }
      });
      
      await storage.whitelistSite('example.com');
      
      expect(chrome.storage.sync.set).toHaveBeenCalledWith({
        settings: expect.objectContaining({
          whitelist: ['example.com']
        })
      });
    });
  });

  describe('exportSettings', () => {
    test('should export settings as JSON', async () => {
      chrome.storage.sync.get.mockResolvedValue({
        settings: { enabled: true, telemetry: false }
      });
      
      const exported = await storage.exportSettings();
      const parsed = JSON.parse(exported);
      
      expect(parsed.enabled).toBe(true);
      expect(parsed.telemetry).toBe(false);
    });
  });

  describe('importSettings', () => {
    test('should import valid JSON settings', async () => {
      const json = JSON.stringify({ enabled: false, telemetry: true });
      chrome.storage.sync.set.mockResolvedValue();
      
      const result = await storage.importSettings(json);
      
      expect(result).toBe(true);
      expect(chrome.storage.sync.set).toHaveBeenCalled();
    });

    test('should reject invalid JSON', async () => {
      const result = await storage.importSettings('invalid json');
      expect(result).toBe(false);
    });
  });
});

