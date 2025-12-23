/**
 * Filter Loader Module
 * Parses EasyList/EasyPrivacy filters, stores in IndexedDB, provides matching
 * Uses bloom filters and trie for efficient matching
 */

import { openDB } from 'idb';
import { BloomFilter } from 'bloom-filters';

const FILTER_DB_NAME = 'aegisblock-filters';
const FILTER_DB_VERSION = 1;
const FILTER_STORE = 'filters';
const BLOOM_STORE = 'bloom';

export class FilterLoader {
  constructor() {
    this.db = null;
    this.bloomFilter = null;
    this.urlFilters = [];
    this.elementFilters = [];
    this.trie = null;
  }

  async init() {
    this.db = await openDB(FILTER_DB_NAME, FILTER_DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(FILTER_STORE)) {
          db.createObjectStore(FILTER_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(BLOOM_STORE)) {
          db.createObjectStore(BLOOM_STORE);
        }
      }
    });
    
    await this.loadFilters();
  }

  async loadFilters() {
    // Try to load from IndexedDB first
    const cached = await this.db.get(BLOOM_STORE, 'bloom');
    if (cached) {
      this.bloomFilter = BloomFilter.fromJSON(cached);
      const filters = await this.db.getAll(FILTER_STORE);
      this.urlFilters = filters.filter(f => f.type === 'url');
      this.elementFilters = filters.filter(f => f.type === 'element');
      this.buildTrie();
      return;
    }
    
    // If no cache, download and parse
    await this.updateFilters();
  }

  async updateFilters() {
    console.log('[FilterLoader] Updating filters...');

    const API = typeof chrome !== 'undefined' ? chrome : browser;

    const filterLists = [
      { url: 'https://easylist.to/easylist/easylist.txt', name: 'easylist' },
      { url: 'https://easylist.to/easylist/easyprivacy.txt', name: 'easyprivacy' },
      { url: API.runtime.getURL('filters/india.txt'), name: 'india' } // Local Indian filters
    ];
    
    const allFilters = [];
    
    for (const list of filterLists) {
      try {
        const response = await fetch(list.url);
        const text = await response.text();
        const parsed = this.parseFilterList(text, list.name);
        allFilters.push(...parsed);
      } catch (error) {
        console.error(`[FilterLoader] Error loading ${list.name}:`, error);
        // Try to load from local fallback
        try {
          const localResponse = await fetch(API.runtime.getURL(`filters/${list.name}.txt`));
          const localText = await localResponse.text();
          const parsed = this.parseFilterList(localText, list.name);
          allFilters.push(...parsed);
        } catch (e) {
          console.error(`[FilterLoader] Local fallback failed for ${list.name}`);
        }
      }
    }
    
    // Separate URL and element filters
    this.urlFilters = allFilters.filter(f => f.type === 'url');
    this.elementFilters = allFilters.filter(f => f.type === 'element');
    
    // Build bloom filter
    this.buildBloomFilter();
    
    // Build trie
    this.buildTrie();
    
    // Store in IndexedDB
    await this.storeFilters();
    
    console.log(`[FilterLoader] Loaded ${this.urlFilters.length} URL filters and ${this.elementFilters.length} element filters`);
  }

  parseFilterList(text, source) {
    const filters = [];
    const lines = text.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // Skip comments and empty lines
      if (!trimmed || trimmed.startsWith('!') || trimmed.startsWith('[Adblock')) {
        continue;
      }
      
      // Parse filter
      const filter = this.parseFilter(trimmed, source);
      if (filter) {
        filters.push(filter);
      }
    }
    
    return filters;
  }

  parseFilter(line, source) {
    // Element hiding: ##selector
    if (line.startsWith('##')) {
      return {
        type: 'element',
        selector: line.substring(2),
        source,
        original: line
      };
    }
    
    // Exception: @@
    if (line.startsWith('@@')) {
      return {
        type: 'exception',
        pattern: line.substring(2),
        source,
        original: line
      };
    }
    
    // URL filter
    return {
      type: 'url',
      pattern: line,
      source,
      original: line,
      priority: this.calculatePriority(line)
    };
  }

  calculatePriority(pattern) {
    // Higher priority for more specific patterns
    let priority = 1;
    
    // Domain anchor (||) gets higher priority
    if (pattern.startsWith('||')) priority += 10;
    
    // Specific domains get higher priority
    if (pattern.includes('^')) priority += 5;
    
    // Shorter patterns (more specific) get higher priority
    priority += Math.max(0, 50 - pattern.length);
    
    return priority;
  }

  buildBloomFilter() {
    // Create bloom filter with estimated size
    const estimatedSize = Math.max(this.urlFilters.length, 1000);
    const errorRate = 0.01; // 1% false positive rate
    
    this.bloomFilter = BloomFilter.create(estimatedSize, errorRate);
    
    // Add all URL patterns to bloom filter
    for (const filter of this.urlFilters) {
      // Extract domain/keyword from pattern for bloom
      const key = this.extractBloomKey(filter.pattern);
      if (key) {
        this.bloomFilter.add(key);
      }
      // Also add the pattern itself for path-based matching (if it's a simple contains pattern)
      if (filter.pattern && !filter.pattern.startsWith('||') && !filter.pattern.startsWith('|') && !filter.pattern.endsWith('|')) {
        // For simple contains patterns, add a substring for quick checking
        const patternKey = filter.pattern.substring(0, Math.min(20, filter.pattern.length));
        if (patternKey && patternKey.length > 3) {
          this.bloomFilter.add(patternKey);
        }
      }
    }
  }

  extractBloomKey(pattern) {
    // Extract a meaningful key for bloom filter
    // Remove anchors and special chars
    let key = pattern
      .replace(/^\|\|/, '')
      .replace(/\^.*$/, '')
      .replace(/^\*/, '')
      .replace(/\*$/, '');
    
    // Extract domain if present
    const domainMatch = key.match(/^([a-z0-9.-]+)/);
    if (domainMatch) {
      return domainMatch[1];
    }
    
    // For patterns without domain anchor, extract first meaningful part
    if (key.length > 0 && key.length < 50) {
      return key;
    }
    
    return key.length > 0 ? key.substring(0, 30) : null;
  }

  buildTrie() {
    this.trie = {};
    
    for (const filter of this.urlFilters) {
      const key = this.extractBloomKey(filter.pattern);
      if (key) {
        let node = this.trie;
        for (const char of key) {
          if (!node[char]) {
            node[char] = {};
          }
          node = node[char];
        }
        if (!node.filters) {
          node.filters = [];
        }
        node.filters.push(filter);
      }
    }
  }

  async storeFilters() {
    // Store bloom filter
    await this.db.put(BLOOM_STORE, this.bloomFilter.saveAsJSON(), 'bloom');
    
    // Store individual filters
    const tx = this.db.transaction(FILTER_STORE, 'readwrite');
    await tx.store.clear();
    
    let id = 1;
    for (const filter of [...this.urlFilters, ...this.elementFilters]) {
      await tx.store.put({ ...filter, id: id++ });
    }
    
    await tx.done;
  }

  matchUrl(url) {
    if (!this.urlFilters || this.urlFilters.length === 0) {
      return false;
    }
    
    // If no bloom filter, skip pre-filtering and go straight to detailed matching
    if (!this.bloomFilter) {
      try {
        const urlObj = new URL(url);
        return this.matchUrlDetailed(url, urlObj.hostname, urlObj.pathname);
      } catch (e) {
        return false;
      }
    }
    
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname;
      const path = urlObj.pathname;
      const fullUrl = url;
      
      // Quick bloom filter check for domain-based patterns
      const hostKey = hostname.split('.')[0];
      const hasHostMatch = this.bloomFilter.has(hostKey) || this.bloomFilter.has(hostname);
      
      // Check for path-based patterns (patterns that don't start with || or |)
      // These patterns can match anywhere in the URL
      let mightMatchPath = false;
      if (!hasHostMatch) {
        // Check if any non-domain pattern might match
        for (const filter of this.urlFilters) {
          const pattern = filter.pattern;
          // If pattern doesn't start with || or |, it's a contains pattern
          if (!pattern.startsWith('||') && !pattern.startsWith('|')) {
            // Check if pattern substring is in bloom filter or URL
            const patternKey = pattern.substring(0, Math.min(20, pattern.length));
            if (this.bloomFilter.has(patternKey) || fullUrl.includes(pattern)) {
              mightMatchPath = true;
              break;
            }
          }
        }
        if (!hasHostMatch && !mightMatchPath) {
          return false;
        }
      }
      
      // Detailed matching
      return this.matchUrlDetailed(url, hostname, path);
    } catch (e) {
      return false;
    }
  }

  matchUrlDetailed(url, hostname, path) {
    // Check against all URL filters
    for (const filter of this.urlFilters) {
      if (this.matchesPattern(url, filter.pattern)) {
        return true;
      }
    }
    
    return false;
  }

  matchesPattern(url, pattern) {
    // Simple pattern matching (simplified version)
    // Full implementation would handle all Adblock Plus syntax
    
    // Domain anchor: ||example.com^
    if (pattern.startsWith('||')) {
      const domain = pattern.substring(2).replace(/\^.*$/, '');
      return url.includes(domain);
    }
    
    // Starts with
    if (pattern.startsWith('|')) {
      const suffix = pattern.substring(1);
      return url.startsWith(suffix);
    }
    
    // Ends with
    if (pattern.endsWith('|')) {
      const prefix = pattern.slice(0, -1);
      return url.endsWith(prefix);
    }
    
    // Contains
    return url.includes(pattern);
  }

  matchElement(node) {
    // Check element filters
    for (const filter of this.elementFilters) {
      try {
        if (node.matches && node.matches(filter.selector)) {
          return true;
        }
      } catch (e) {
        // Invalid selector
      }
    }
    
    return false;
  }

  getElementFilters() {
    return this.elementFilters;
  }

  convertAdblockPatternToDeclarative(pattern) {
    // Convert Adblock Plus pattern to declarativeNetRequest urlFilter
    // Reference: https://developer.chrome.com/docs/extensions/reference/declarativeNetRequest/

    if (!pattern || pattern.length === 0) {
      return null;
    }

    // Skip exception rules (@@)
    if (pattern.startsWith('@@')) {
      return null;
    }

    // Remove options like $script,third-party
    let cleanPattern = pattern.split('$')[0];

    // Handle domain anchor: ||domain.com^ -> ||domain.com
    if (cleanPattern.startsWith('||')) {
      cleanPattern = cleanPattern.substring(2);
      // Remove separator (^)
      cleanPattern = cleanPattern.replace(/\^/g, '');
      // Remove trailing wildcards
      cleanPattern = cleanPattern.replace(/\*+$/, '');
      // Return as domain pattern
      return `||${cleanPattern}`;
    }

    // Handle URL anchor at start: |http:// -> |http://
    if (cleanPattern.startsWith('|') && !cleanPattern.startsWith('||')) {
      cleanPattern = cleanPattern.substring(1);
      cleanPattern = cleanPattern.replace(/\^/g, '/');
      return `|${cleanPattern}`;
    }

    // Handle URL anchor at end: .jpg| -> .jpg|
    if (cleanPattern.endsWith('|')) {
      cleanPattern = cleanPattern.slice(0, -1);
      cleanPattern = cleanPattern.replace(/\^/g, '/');
      return `${cleanPattern}|`;
    }

    // Handle separator (^) - convert to wildcard for paths
    cleanPattern = cleanPattern.replace(/\^/g, '*');

    // Handle multiple wildcards - collapse to single
    cleanPattern = cleanPattern.replace(/\*+/g, '*');

    // If pattern doesn't have wildcards, add them for contains matching
    if (!cleanPattern.includes('*') && !cleanPattern.startsWith('||') && !cleanPattern.startsWith('|')) {
      cleanPattern = `*${cleanPattern}*`;
    }

    return cleanPattern;
  }

  async getDeclarativeRules() {
    // Convert URL filters to declarativeNetRequest rules
    const rules = [];

    // Sort by priority (higher priority first)
    const sortedFilters = [...this.urlFilters].sort((a, b) => (b.priority || 1) - (a.priority || 1));

    for (const filter of sortedFilters) {
      const urlFilter = this.convertAdblockPatternToDeclarative(filter.pattern);

      // Skip invalid patterns
      if (!urlFilter) {
        continue;
      }

      // Skip patterns that are too generic (just wildcards)
      if (urlFilter === '*' || urlFilter === '**') {
        continue;
      }

      rules.push({
        urlFilter: urlFilter,
        priority: filter.priority || 1,
        resourceTypes: ['main_frame', 'sub_frame', 'stylesheet', 'script', 'image', 'font', 'object', 'xmlhttprequest', 'ping', 'csp_report', 'media', 'websocket']
      });
    }

    return rules;
  }

  async getUrlFilters() {
    return this.urlFilters.map(f => f.pattern);
  }
}

