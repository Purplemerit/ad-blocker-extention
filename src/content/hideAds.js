/**
 * Content Script for DOM-based Ad Hiding
 * Uses mutation observers and element filters to hide ads
 */

(function() {
  'use strict';

  const API = typeof chrome !== 'undefined' ? chrome : browser;
  let blockedCount = 0;
  let elementFilters = [];
  let observer = null;

  // Initialize
  init();

  async function init() {
    // Get element filters from background
    const response = await API.runtime.sendMessage({ type: 'GET_ELEMENT_FILTERS' });
    if (response && response.filters) {
      elementFilters = response.filters;
    }

    // Start observing DOM
    startObserver();

    // Hide existing ads
    hideAds();

    // Listen for filter updates
    API.runtime.onMessage.addListener((message) => {
      if (message.type === 'UPDATE_ELEMENT_FILTERS') {
        elementFilters = message.filters;
        hideAds();
      }
    });
  }

  function startObserver() {
    if (observer) {
      observer.disconnect();
    }

    observer = new MutationObserver((mutations) => {
      let shouldCheck = false;
      
      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
          shouldCheck = true;
          break;
        }
      }

      if (shouldCheck) {
        hideAds();
      }
    });

    observer.observe(document, {
      childList: true,
      subtree: true
    });
  }

  function hideAds() {
    // Check all elements against filters
    const allElements = document.querySelectorAll('*');
    
    for (const element of allElements) {
      if (shouldHideElement(element)) {
        hideElement(element);
        blockedCount++;
      }
    }

    // Report blocked count
    if (blockedCount > 0) {
      reportBlockedCount();
    }
  }

  function shouldHideElement(element) {
    // Skip if already hidden
    if (element.style.display === 'none' || element.dataset.aegisblockHidden) {
      return false;
    }

    // Check against element filters
    for (const filter of elementFilters) {
      try {
        if (element.matches && element.matches(filter.selector)) {
          return true;
        }
      } catch (e) {
        // Invalid selector
      }
    }

    // Heuristic checks
    if (isAdByHeuristics(element)) {
      return true;
    }

    return false;
  }

  function isAdByHeuristics(element) {
    // Check class names
    const className = element.className || '';
    const adKeywords = ['ad', 'advertisement', 'ads', 'banner', 'sponsor', 'promo'];
    if (adKeywords.some(keyword => className.toLowerCase().includes(keyword))) {
      return true;
    }

    // Check ID
    const id = element.id || '';
    if (adKeywords.some(keyword => id.toLowerCase().includes(keyword))) {
      return true;
    }

    // Check data attributes
    if (element.dataset.ad || element.dataset.advertisement) {
      return true;
    }

    // Check if element contains ad-like content
    const text = element.textContent || '';
    if (text.length < 50 && adKeywords.some(keyword => text.toLowerCase().includes(keyword))) {
      return true;
    }

    return false;
  }

  function hideElement(element) {
    element.style.display = 'none';
    element.dataset.aegisblockHidden = 'true';
    
    // Also hide parent if it seems to be an ad container
    const parent = element.parentElement;
    if (parent && isAdByHeuristics(parent)) {
      parent.style.display = 'none';
      parent.dataset.aegisblockHidden = 'true';
    }
  }

  function reportBlockedCount() {
    // Get current tab ID
    API.runtime.sendMessage({
      type: 'INCREMENT_BLOCKED_COUNT',
      count: blockedCount
    }).catch(() => {
      // Ignore errors (might be in iframe)
    });
  }

  // Anti-anti-adblock: detect and counter common detection methods
  function detectAntiAdblock() {
    // Check for common anti-adblock scripts
    const scripts = document.querySelectorAll('script');
    for (const script of scripts) {
      const src = script.src || '';
      const content = script.textContent || '';
      
      if (src.includes('adblock') || content.includes('adblock')) {
        // Try to neutralize
        script.remove();
      }
    }
  }

  // Run anti-anti-adblock detection
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', detectAntiAdblock);
  } else {
    detectAntiAdblock();
  }
})();

