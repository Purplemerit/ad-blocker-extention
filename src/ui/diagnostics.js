/**
 * AegisBlock Diagnostics Page Script
 */

const API = typeof chrome !== 'undefined' ? chrome : browser;

class DiagnosticsController {
  constructor() {
    this.blockedResources = [];
  }

  async init() {
    document.getElementById('refreshBtn').addEventListener('click', () => this.refresh());
    await this.refresh();
    setInterval(() => this.refresh(), 5000); // Auto-refresh every 5 seconds
  }

  async refresh() {
    await this.loadBlockedResources();
    await this.loadPerformanceMetrics();
    await this.loadActiveTabs();
    await this.loadFilterStatus();
  }

  async loadBlockedResources() {
    const container = document.getElementById('blockedResources');
    
    try {
      // Get blocked resources from storage
      const result = await API.storage.local.get(null);
      const resources = Object.keys(result)
        .filter(k => k.startsWith('blocked_resource_'))
        .map(k => result[k])
        .slice(-100); // Last 100 resources
      
      if (resources.length === 0) {
        container.innerHTML = '<p class="loading">No blocked resources recorded</p>';
        return;
      }
      
      container.innerHTML = resources.map(resource => `
        <div class="resource-item">
          ${resource.url}
        </div>
      `).join('');
    } catch (e) {
      container.innerHTML = '<p class="loading">Error loading resources</p>';
    }
  }

  async loadPerformanceMetrics() {
    const settings = await API.storage.sync.get(['settings']);
    const totalBlocked = settings.settings?.blockedCount || 0;
    document.getElementById('totalBlocked').textContent = totalBlocked.toLocaleString();
    
    // Memory usage (if available)
    if (API.system && API.system.memory) {
      try {
        const memory = await API.system.memory();
        const mb = (memory.usedJSHeapSize / 1024 / 1024).toFixed(2);
        document.getElementById('memoryUsage').textContent = `${mb} MB`;
      } catch (e) {
        document.getElementById('memoryUsage').textContent = 'N/A';
      }
    } else {
      document.getElementById('memoryUsage').textContent = 'N/A';
    }
    
    // Rules loaded (approximate)
    const response = await API.runtime.sendMessage({ type: 'GET_RULES_COUNT' });
    if (response) {
      document.getElementById('rulesLoaded').textContent = response.count?.toLocaleString() || '0';
    }
  }

  async loadActiveTabs() {
    const tabs = await API.tabs.query({});
    const container = document.getElementById('activeTabs');
    
    const tabsWithCounts = await Promise.all(
      tabs.map(async (tab) => {
        const count = await API.storage.local.get([`blocked_${tab.id}`]);
        return {
          tab,
          count: count[`blocked_${tab.id}`] || 0
        };
      })
    );
    
    const activeTabs = tabsWithCounts
      .filter(t => t.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    
    if (activeTabs.length === 0) {
      container.innerHTML = '<p class="loading">No active tabs with blocked content</p>';
      return;
    }
    
    container.innerHTML = activeTabs.map(({ tab, count }) => `
      <div class="tab-item">
        <div class="tab-item-info">
          <div class="tab-item-title">${tab.title || 'Untitled'}</div>
          <div class="tab-item-url">${tab.url || ''}</div>
        </div>
        <div class="tab-item-count">${count}</div>
      </div>
    `).join('');
  }

  async loadFilterStatus() {
    const settings = await API.storage.sync.get(['settings']);
    const filterLists = settings.settings?.filterLists || {};
    
    const container = document.getElementById('filterStatus');
    
    const filters = [
      { name: 'EasyList', key: 'easylist' },
      { name: 'EasyPrivacy', key: 'easyprivacy' },
      { name: 'Indian Filters', key: 'india' }
    ];
    
    container.innerHTML = filters.map(filter => {
      const active = filterLists[filter.key];
      return `
        <div class="filter-status-item ${active ? 'active' : 'inactive'}">
          <span>${filter.name}</span>
          <span>${active ? '✓ Active' : '✗ Inactive'}</span>
        </div>
      `;
    }).join('');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new DiagnosticsController().init();
  });
} else {
  new DiagnosticsController().init();
}

