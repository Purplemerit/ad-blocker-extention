/**
 * AegisBlock Background Service Worker
 * Handles declarativeNetRequest rule registration, filter updates, and license verification
 */

import { FilterLoader } from '../lib/filterLoader.js';
import { Storage } from '../storage/storage.js';
import { LicenseVerifier } from '../lib/licenseVerifier.js';
import { TrialManager } from '../lib/trialManager.js';

const API = typeof chrome !== 'undefined' ? chrome : browser;

// DEVELOPMENT MODE: Set to true to bypass trial/license checks
const DEV_MODE = true;

class BackgroundService {
  constructor() {
    this.filterLoader = new FilterLoader();
    this.storage = new Storage();
    this.licenseVerifier = new LicenseVerifier();
    this.trialManager = new TrialManager();
    this.rulesRegistered = false;
    this.updateInterval = null;
    this.paymentPromptCheckInterval = null;
  }

  async init() {
    console.log('[AegisBlock] Background service initializing...');
    
    // Start trial for new users
    await this.trialManager.startTrial();
    
    // Load settings
    const settings = await this.storage.getSettings();
    
    // Initialize filter loader
    await this.filterLoader.init();
    
    // Check if user can use the extension (trial or license)
    const license = await this.licenseVerifier.verify();
    const canUse = DEV_MODE || license.valid || (license.inTrial && !license.trialExpired);

    // Register declarativeNetRequest rules only if enabled and user has access
    if (settings.enabled && canUse) {
      await this.registerRules();
    } else if (!canUse) {
      // If trial expired and no license, show payment prompt
      await this.checkAndShowPaymentPrompt();
    }
    
    // Set up update scheduler
    this.scheduleUpdates();
    
    // Set up payment prompt checker
    this.schedulePaymentPromptCheck();
    
    // Listen for settings changes
    API.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'sync' || areaName === 'local') {
        this.handleSettingsChange(changes);
      }
    });
    
    // Listen for messages from content scripts
    API.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep channel open for async response
    });
    
    console.log('[AegisBlock] Background service initialized');
  }

  async registerRules() {
    // Check if user has valid license or active trial
    const license = await this.licenseVerifier.verify();
    const canUse = DEV_MODE || license.valid || (license.inTrial && !license.trialExpired);

    if (!canUse) {
      console.log('[AegisBlock] Cannot register rules - trial expired and no license');
      // Remove rules if they exist
      const ruleIds = await this.getDynamicRuleIds();
      if (ruleIds.length > 0) {
        await API.declarativeNetRequest.updateDynamicRules({
          removeRuleIds: ruleIds
        });
        this.rulesRegistered = false;
      }
      return;
    }

    if (this.rulesRegistered) {
      console.log('[AegisBlock] Rules already registered');
      return;
    }

    try {
      const rules = await this.filterLoader.getDeclarativeRules();

      // MV3 limit: 5,000 dynamic rules
      // Use only the highest priority rules
      const dynamicRules = rules.slice(0, 5000);

      // Clear existing rules
      await API.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: await this.getDynamicRuleIds()
      });

      // Register dynamic rules with proper format
      await API.declarativeNetRequest.updateDynamicRules({
        addRules: dynamicRules.map((rule, idx) => ({
          id: idx + 1,
          priority: rule.priority || 1,
          action: {
            type: 'block'
          },
          condition: {
            urlFilter: rule.urlFilter,
            resourceTypes: rule.resourceTypes || ['main_frame', 'sub_frame', 'stylesheet', 'script', 'image', 'font', 'object', 'xmlhttprequest', 'ping', 'csp_report', 'media', 'websocket', 'webtransport', 'webbundle']
          }
        }))
      });

      this.rulesRegistered = true;
      console.log(`[AegisBlock] Registered ${dynamicRules.length} rules`);
    } catch (error) {
      console.error('[AegisBlock] Error registering rules:', error);
    }
  }

  async getDynamicRuleIds() {
    try {
      const rules = await API.declarativeNetRequest.getDynamicRules();
      return rules.map(r => r.id);
    } catch (error) {
      return [];
    }
  }

  async handleSettingsChange(changes) {
    if (changes.enabled) {
      const enabled = changes.enabled.newValue;
      if (enabled) {
        await this.registerRules();
      } else {
        // Remove rules when disabled
        const ruleIds = await this.getDynamicRuleIds();
        await API.declarativeNetRequest.updateDynamicRules({
          removeRuleIds: ruleIds
        });
        this.rulesRegistered = false;
      }
    }
  }

  async handleMessage(message, sender, sendResponse) {
    switch (message.type) {
      case 'GET_BLOCKED_COUNT':
        const count = await this.storage.getBlockedCount(sender.tab?.id);
        sendResponse({ count });
        break;
      
      case 'INCREMENT_BLOCKED_COUNT':
        await this.storage.incrementBlockedCount(sender.tab?.id);
        sendResponse({ success: true });
        break;
      
      case 'WHITELIST_SITE':
        await this.storage.whitelistSite(message.domain);
        sendResponse({ success: true });
        break;
      
      case 'CHECK_LICENSE':
        const license = await this.licenseVerifier.verify();
        sendResponse({ valid: license.valid, isPro: license.isPro });
        break;
      
      case 'GET_ELEMENT_FILTERS':
        const elementFilters = this.filterLoader.getElementFilters();
        sendResponse({ filters: elementFilters });
        break;
      
      case 'UPDATE_FILTERS':
        await this.filterLoader.updateFilters();
        await this.registerRules();
        sendResponse({ success: true });
        break;
      
      case 'TOGGLE_ENABLED':
        await this.storage.updateSetting('enabled', message.enabled);
        if (message.enabled) {
          await this.registerRules();
        } else {
          const ruleIds = await this.getDynamicRuleIds();
          await API.declarativeNetRequest.updateDynamicRules({
            removeRuleIds: ruleIds
          });
          this.rulesRegistered = false;
        }
        sendResponse({ success: true });
        break;
      
      case 'GET_RULES_COUNT':
        sendResponse({ count: this.filterLoader.urlFilters?.length || 0 });
        break;
      
      case 'CLEAR_TELEMETRY':
        await this.storage.clearTelemetry();
        sendResponse({ success: true });
        break;
      
      case 'GET_TRIAL_STATUS':
        const trialStatus = await this.trialManager.getTrialStatus();
        sendResponse({ status: trialStatus });
        break;
      
      case 'SHOULD_SHOW_PAYMENT_PROMPT':
        const shouldShow = await this.trialManager.shouldShowPaymentPrompt();
        sendResponse({ shouldShow });
        break;
      
      case 'DISMISS_PAYMENT_PROMPT':
        await this.trialManager.dismissPaymentPrompt();
        sendResponse({ success: true });
        break;
      
      case 'VERIFY_PAYMENT':
        // In production, verify payment with server and issue license
        // For now, return success (you'll need to implement actual verification)
        sendResponse({ success: true });
        break;
      
      default:
        sendResponse({ error: 'Unknown message type' });
    }
  }

  scheduleUpdates() {
    // Check for filter updates every 24 hours
    const UPDATE_INTERVAL_MS = 24 * 60 * 60 * 1000;
    
    this.updateInterval = setInterval(async () => {
      console.log('[AegisBlock] Checking for filter updates...');
      await this.filterLoader.updateFilters();
      await this.registerRules(); // Re-register with updated rules
    }, UPDATE_INTERVAL_MS);
    
    // Also check on startup
    this.filterLoader.updateFilters();
  }

  schedulePaymentPromptCheck() {
    // Check every hour if payment prompt should be shown
    const CHECK_INTERVAL_MS = 60 * 60 * 1000;
    
    this.paymentPromptCheckInterval = setInterval(async () => {
      await this.checkAndShowPaymentPrompt();
    }, CHECK_INTERVAL_MS);
    
    // Also check on startup
    this.checkAndShowPaymentPrompt();
  }

  async checkAndShowPaymentPrompt() {
    const shouldShow = await this.trialManager.shouldShowPaymentPrompt();
    
    if (shouldShow) {
      // Simple approach: Open options page where user can see trial status and upgrade
      // Or redirect to your payment website
      try {
        // Option 1: Open options page (simpler)
        await API.runtime.openOptionsPage();
        
        // Option 2: Open your payment website (uncomment if you prefer)
        // await API.tabs.create({ url: 'https://yourwebsite.com/upgrade' });
      } catch (error) {
        console.error('[AegisBlock] Error showing payment prompt:', error);
      }
    }
  }
}

// Initialize on service worker startup
const service = new BackgroundService();
service.init().catch(error => {
  console.error('[AegisBlock] Failed to initialize:', error);
  console.error('[AegisBlock] Stack:', error.stack);
});

