/**
 * AegisBlock Background Script for Firefox
 * Uses webRequest API for blocking (MV2 compatible)
 */

importScripts('../lib/filterLoader.js');
importScripts('../storage/storage.js');
importScripts('../lib/licenseVerifier.js');

const API = typeof chrome !== 'undefined' ? chrome : browser;

class BackgroundServiceFirefox {
  constructor() {
    this.filterLoader = null;
    this.storage = null;
    this.licenseVerifier = null;
    this.blockedUrls = new Set();
  }

  async init() {
    console.log('[AegisBlock] Firefox background initializing...');
    
    this.filterLoader = new FilterLoader();
    this.storage = new Storage();
    this.licenseVerifier = new LicenseVerifier();
    
    await this.filterLoader.init();
    await this.loadBlockedUrls();
    
    // Set up webRequest listener
    API.webRequest.onBeforeRequest.addListener(
      (details) => {
        if (this.shouldBlock(details.url)) {
          return { cancel: true };
        }
      },
      { urls: ['<all_urls>'] },
      ['blocking']
    );
    
    // Listen for settings changes
    API.storage.onChanged.addListener((changes) => {
      if (changes.enabled) {
        this.loadBlockedUrls();
      }
    });
    
    // Listen for messages
    API.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true;
    });
    
    // Schedule updates
    this.scheduleUpdates();
    
    console.log('[AegisBlock] Firefox background initialized');
  }

  async loadBlockedUrls() {
    const settings = await this.storage.getSettings();
    if (!settings.enabled) {
      this.blockedUrls.clear();
      return;
    }
    
    const rules = await this.filterLoader.getUrlFilters();
    this.blockedUrls = new Set(rules);
  }

  shouldBlock(url) {
    // Check whitelist first
    try {
      const domain = new URL(url).hostname;
      if (this.storage.isWhitelisted(domain)) {
        return false;
      }
    } catch (e) {
      // Invalid URL
    }
    
    // Check against blocked URLs
    return this.filterLoader.matchUrl(url);
  }

  async handleMessage(message, sender, sendResponse) {
    switch (message.type) {
      case 'GET_BLOCKED_COUNT':
        const count = await this.storage.getBlockedCount(sender.tab?.id);
        sendResponse({ count });
        break;
      
      case 'WHITELIST_SITE':
        await this.storage.whitelistSite(message.domain);
        sendResponse({ success: true });
        break;
      
      case 'CHECK_LICENSE':
        const license = await this.licenseVerifier.verify();
        sendResponse({ valid: license.valid, isPro: license.isPro });
        break;
      
      default:
        sendResponse({ error: 'Unknown message type' });
    }
  }

  scheduleUpdates() {
    const UPDATE_INTERVAL_MS = 24 * 60 * 60 * 1000;
    setInterval(async () => {
      console.log('[AegisBlock] Checking for filter updates...');
      await this.filterLoader.updateFilters();
      await this.loadBlockedUrls();
    }, UPDATE_INTERVAL_MS);
    
    this.filterLoader.updateFilters();
  }
}

const service = new BackgroundServiceFirefox();
service.init();

