/**
 * AegisBlock Popup Script
 */

const API = typeof chrome !== 'undefined' ? chrome : browser;

class PopupController {
  constructor() {
    this.settings = null;
    this.currentTab = null;
  }

  async init() {
    // Get current tab
    const tabs = await API.tabs.query({ active: true, currentWindow: true });
    this.currentTab = tabs[0];

    // Load settings
    await this.loadSettings();

    // Set up event listeners
    this.setupListeners();

    // Update UI
    await this.updateUI();

    // Start periodic updates
    setInterval(() => this.updateUI(), 2000);
  }

  async loadSettings() {
    const result = await API.storage.sync.get(['settings']);
    this.settings = result.settings || { enabled: true };
  }

  setupListeners() {
    const toggle = document.getElementById('toggleEnabled');
    toggle.addEventListener('change', async (e) => {
      await this.toggleEnabled(e.target.checked);
    });

    const whitelistBtn = document.getElementById('whitelistBtn');
    whitelistBtn.addEventListener('click', () => this.whitelistSite());

    const optionsBtn = document.getElementById('optionsBtn');
    optionsBtn.addEventListener('click', () => {
      API.runtime.openOptionsPage();
    });
  }

  async toggleEnabled(enabled) {
    this.settings.enabled = enabled;
    await API.storage.sync.set({ settings: this.settings });
    
    // Notify background
    API.runtime.sendMessage({ type: 'TOGGLE_ENABLED', enabled });
    
    await this.updateUI();
  }

  async whitelistSite() {
    if (!this.currentTab) return;
    
    try {
      const url = new URL(this.currentTab.url);
      const domain = url.hostname;
      
      await API.runtime.sendMessage({
        type: 'WHITELIST_SITE',
        domain
      });
      
      // Show feedback
      const btn = document.getElementById('whitelistBtn');
      const originalText = btn.textContent;
      btn.textContent = 'Whitelisted!';
      btn.disabled = true;
      
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 2000);
    } catch (e) {
      console.error('Error whitelisting site:', e);
    }
  }

  async updateUI() {
    // Update toggle
    const toggle = document.getElementById('toggleEnabled');
    toggle.checked = this.settings.enabled;
    
    const statusText = document.getElementById('statusText');
    statusText.textContent = this.settings.enabled ? 'Enabled' : 'Disabled';
    
    // Update blocked counts
    const response = await API.runtime.sendMessage({
      type: 'GET_BLOCKED_COUNT',
      tabId: this.currentTab?.id
    });
    
    if (response) {
      document.getElementById('currentTabCount').textContent = response.count || 0;
    }
    
    // Get total blocked count
    const settings = await API.storage.sync.get(['settings']);
    if (settings.settings) {
      document.getElementById('blockedCount').textContent = 
        settings.settings.blockedCount || 0;
    }
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new PopupController().init();
  });
} else {
  new PopupController().init();
}

