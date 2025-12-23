/**
 * AegisBlock Options Page Script
 */

const API = typeof chrome !== 'undefined' ? chrome : browser;

class OptionsController {
  constructor() {
    this.settings = null;
  }

  async init() {
    await this.loadSettings();
    this.setupListeners();
    this.updateUI();
  }

  async loadSettings() {
    const result = await API.storage.sync.get(['settings']);
    this.settings = result.settings || {
      enabled: true,
      telemetry: false,
      language: 'en',
      lowMemoryMode: false,
      filterLists: {
        easylist: true,
        easyprivacy: true,
        india: true
      },
      whitelist: []
    };
  }

  async saveSettings() {
    await API.storage.sync.set({ settings: this.settings });
  }

  setupListeners() {
    // Filter lists
    document.getElementById('filterEasylist').addEventListener('change', (e) => {
      this.settings.filterLists.easylist = e.target.checked;
      this.saveSettings();
    });

    document.getElementById('filterEasyprivacy').addEventListener('change', (e) => {
      this.settings.filterLists.easyprivacy = e.target.checked;
      this.saveSettings();
    });

    document.getElementById('filterIndia').addEventListener('change', (e) => {
      this.settings.filterLists.india = e.target.checked;
      this.saveSettings();
    });

    // Update filters
    document.getElementById('updateFiltersBtn').addEventListener('click', async () => {
      const btn = document.getElementById('updateFiltersBtn');
      btn.disabled = true;
      btn.textContent = 'Updating...';
      
      await API.runtime.sendMessage({ type: 'UPDATE_FILTERS' });
      
      setTimeout(() => {
        btn.disabled = false;
        btn.textContent = 'Update Filters Now';
        alert('Filters updated successfully!');
      }, 2000);
    });

    // Telemetry
    document.getElementById('telemetryOptIn').addEventListener('change', (e) => {
      this.settings.telemetry = e.target.checked;
      this.saveSettings();
    });

    document.getElementById('clearTelemetryBtn').addEventListener('click', async () => {
      await API.runtime.sendMessage({ type: 'CLEAR_TELEMETRY' });
      alert('Telemetry data cleared.');
    });

    // Low memory mode
    document.getElementById('lowMemoryMode').addEventListener('change', (e) => {
      this.settings.lowMemoryMode = e.target.checked;
      this.saveSettings();
    });

    // Language
    document.getElementById('languageSelect').addEventListener('change', (e) => {
      this.settings.language = e.target.value;
      this.saveSettings();
    });

    // Whitelist
    document.getElementById('addWhitelistBtn').addEventListener('click', () => {
      const domain = prompt('Enter domain to whitelist (e.g., example.com):');
      if (domain) {
        this.addWhitelist(domain);
      }
    });

    // Import/Export
    document.getElementById('exportBtn').addEventListener('click', () => this.exportSettings());
    document.getElementById('importBtn').addEventListener('click', () => {
      document.getElementById('importFile').click();
    });
    document.getElementById('importFile').addEventListener('change', (e) => {
      this.importSettings(e.target.files[0]);
    });

    // License
    document.getElementById('upgradeBtn').addEventListener('click', () => {
      // Option 1: Open local upgrade page (for testing)
      const upgradeUrl = chrome.runtime.getURL('ui/upgrade.html');
      window.open(upgradeUrl, '_blank');
      
      // Option 2: Redirect to your payment website (uncomment when ready)
      // window.open('https://yourwebsite.com/upgrade', '_blank');
    });

    this.checkLicense();
    this.updateTrialStatus();
  }

  updateUI() {
    // Filter lists
    document.getElementById('filterEasylist').checked = this.settings.filterLists.easylist;
    document.getElementById('filterEasyprivacy').checked = this.settings.filterLists.easyprivacy;
    document.getElementById('filterIndia').checked = this.settings.filterLists.india;

    // Telemetry
    document.getElementById('telemetryOptIn').checked = this.settings.telemetry;

    // Low memory mode
    document.getElementById('lowMemoryMode').checked = this.settings.lowMemoryMode;

    // Language
    document.getElementById('languageSelect').value = this.settings.language || 'en';

    // Whitelist
    this.updateWhitelistUI();
  }

  async addWhitelist(domain) {
    if (!this.settings.whitelist) {
      this.settings.whitelist = [];
    }
    if (!this.settings.whitelist.includes(domain)) {
      this.settings.whitelist.push(domain);
      await this.saveSettings();
      this.updateWhitelistUI();
    }
  }

  async removeWhitelist(domain) {
    this.settings.whitelist = this.settings.whitelist.filter(d => d !== domain);
    await this.saveSettings();
    this.updateWhitelistUI();
  }

  updateWhitelistUI() {
    const container = document.getElementById('whitelistContainer');
    container.innerHTML = '';

    if (!this.settings.whitelist || this.settings.whitelist.length === 0) {
      container.innerHTML = '<p style="color: #999; font-size: 14px;">No whitelisted domains</p>';
      return;
    }

    for (const domain of this.settings.whitelist) {
      const item = document.createElement('div');
      item.className = 'whitelist-item';
      item.innerHTML = `
        <span>${domain}</span>
        <button onclick="optionsController.removeWhitelist('${domain}')">Remove</button>
      `;
      container.appendChild(item);
    }
  }

  exportSettings() {
    const dataStr = JSON.stringify(this.settings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aegisblock-settings.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  async importSettings(file) {
    const text = await file.text();
    try {
      const imported = JSON.parse(text);
      this.settings = { ...this.settings, ...imported };
      await this.saveSettings();
      this.updateUI();
      alert('Settings imported successfully!');
    } catch (e) {
      alert('Error importing settings: ' + e.message);
    }
  }

  async checkLicense() {
    const response = await API.runtime.sendMessage({ type: 'CHECK_LICENSE' });
    if (response && response.isPro) {
      document.getElementById('licenseText').textContent = 'Pro Version (Active)';
      document.getElementById('upgradeBtn').textContent = 'Manage License';
    }
  }

  async updateTrialStatus() {
    const response = await API.runtime.sendMessage({ type: 'GET_TRIAL_STATUS' });
    
    if (response && response.status) {
      const status = response.status;
      const licenseText = document.getElementById('licenseText');
      const upgradeBtn = document.getElementById('upgradeBtn');
      
      if (status.hasLicense) {
        licenseText.textContent = 'Pro Version (Active)';
        upgradeBtn.textContent = 'Manage License';
      } else if (status.expired) {
        licenseText.textContent = 'Trial Expired - Upgrade Required';
        licenseText.style.color = '#f44336';
        upgradeBtn.textContent = 'Upgrade to Pro';
        upgradeBtn.style.background = '#f44336';
      } else if (status.inTrial) {
        if (status.daysRemaining > 1) {
          licenseText.textContent = `Free Trial: ${status.daysRemaining} days remaining`;
        } else {
          licenseText.textContent = `Free Trial: ${status.hoursRemaining} hours remaining`;
        }
        licenseText.style.color = '#4caf50';
        upgradeBtn.textContent = 'Upgrade to Pro';
      } else {
        licenseText.textContent = `Free Trial: ${status.daysRemaining} days available`;
        licenseText.style.color = '#2196f3';
        upgradeBtn.textContent = 'Start Free Trial';
      }
    }
  }
}

// Make optionsController available globally for inline handlers
const optionsController = new OptionsController();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    optionsController.init();
  });
} else {
  optionsController.init();
}

