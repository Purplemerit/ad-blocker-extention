/**
 * Storage Module
 * Handles settings, blocked counts, whitelist using chrome.storage.sync/local
 */

const API = typeof chrome !== 'undefined' ? chrome : browser;

export class Storage {
  constructor() {
    this.defaultSettings = {
      enabled: true,
      telemetry: false,
      language: 'en',
      lowMemoryMode: false,
      blockedCount: 0,
      whitelist: [],
      filterLists: {
        easylist: true,
        easyprivacy: true,
        india: true
      }
    };
  }

  async getSettings() {
    try {
      const result = await API.storage.sync.get(['settings']);
      return { ...this.defaultSettings, ...(result.settings || {}) };
    } catch (e) {
      // Fallback to local storage if sync fails
      const result = await API.storage.local.get(['settings']);
      return { ...this.defaultSettings, ...(result.settings || {}) };
    }
  }

  async saveSettings(settings) {
    try {
      await API.storage.sync.set({ settings });
    } catch (e) {
      // Fallback to local storage
      await API.storage.local.set({ settings });
    }
  }

  async updateSetting(key, value) {
    const settings = await this.getSettings();
    settings[key] = value;
    await this.saveSettings(settings);
  }

  async getBlockedCount(tabId) {
    if (!tabId) return 0;
    
    const key = `blocked_${tabId}`;
    const result = await API.storage.local.get([key]);
    return result[key] || 0;
  }

  async incrementBlockedCount(tabId) {
    if (!tabId) return;
    
    const key = `blocked_${tabId}`;
    const current = await this.getBlockedCount(tabId);
    await API.storage.local.set({ [key]: current + 1 });
    
    // Update global count
    const settings = await this.getSettings();
    settings.blockedCount = (settings.blockedCount || 0) + 1;
    await this.saveSettings(settings);
  }

  async whitelistSite(domain) {
    const settings = await this.getSettings();
    if (!settings.whitelist) {
      settings.whitelist = [];
    }
    if (!settings.whitelist.includes(domain)) {
      settings.whitelist.push(domain);
    }
    // Always save to ensure consistency, even if domain already exists
    await this.saveSettings(settings);
  }

  async unwhitelistSite(domain) {
    const settings = await this.getSettings();
    if (settings.whitelist) {
      settings.whitelist = settings.whitelist.filter(d => d !== domain);
      await this.saveSettings(settings);
    }
  }

  async isWhitelisted(domain) {
    const settings = await this.getSettings();
    const whitelist = settings.whitelist || [];
    return whitelist.includes(domain) || whitelist.some(w => domain.endsWith('.' + w));
  }

  async getWhitelist() {
    const settings = await this.getSettings();
    return settings.whitelist || [];
  }

  async exportSettings() {
    const settings = await this.getSettings();
    return JSON.stringify(settings, null, 2);
  }

  async importSettings(jsonString) {
    try {
      const settings = JSON.parse(jsonString);
      await this.saveSettings(settings);
      return true;
    } catch (e) {
      return false;
    }
  }

  async clearTelemetry() {
    // Remove all telemetry data
    const keys = await API.storage.local.get(null);
    const telemetryKeys = Object.keys(keys).filter(k => k.startsWith('telemetry_'));
    await API.storage.local.remove(telemetryKeys);
  }
}

