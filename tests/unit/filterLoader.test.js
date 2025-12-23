/**
 * Filter Loader Unit Tests
 */

import { FilterLoader } from '../../src/lib/filterLoader.js';

describe('FilterLoader', () => {
  let filterLoader;

  beforeEach(() => {
    filterLoader = new FilterLoader();
  });

  describe('parseFilter', () => {
    test('should parse element hiding filters', () => {
      const filter = filterLoader.parseFilter('##.ad-banner', 'test');
      expect(filter.type).toBe('element');
      expect(filter.selector).toBe('.ad-banner');
    });

    test('should parse exception filters', () => {
      const filter = filterLoader.parseFilter('@@example.com', 'test');
      expect(filter.type).toBe('exception');
      expect(filter.pattern).toBe('example.com');
    });

    test('should parse URL filters', () => {
      const filter = filterLoader.parseFilter('||ads.example.com^', 'test');
      expect(filter.type).toBe('url');
      expect(filter.pattern).toBe('||ads.example.com^');
    });

    test('should calculate priority correctly', () => {
      const filter1 = filterLoader.parseFilter('||example.com^', 'test');
      const filter2 = filterLoader.parseFilter('example.com', 'test');
      expect(filter1.priority).toBeGreaterThan(filter2.priority);
    });
  });

  describe('parseFilterList', () => {
    test('should skip comments and empty lines', () => {
      const text = `
! This is a comment
||ads.example.com^
! Another comment
##.ad-banner
      `.trim();
      
      const filters = filterLoader.parseFilterList(text, 'test');
      expect(filters.length).toBe(2);
      expect(filters[0].type).toBe('url');
      expect(filters[1].type).toBe('element');
    });
  });

  describe('matchUrl', () => {
    beforeEach(async () => {
      // Mock filters
      filterLoader.urlFilters = [
        { pattern: '||ads.example.com^', type: 'url', source: 'test', priority: 1 },
        { pattern: 'tracking.example.com', type: 'url', source: 'test', priority: 1 }
      ];
      // Ensure bloom filter is built
      if (filterLoader.buildBloomFilter) {
        filterLoader.buildBloomFilter();
      }
    });

    test('should match domain anchor patterns', () => {
      const result = filterLoader.matchUrl('https://ads.example.com/banner.jpg');
      expect(result).toBe(true);
    });

    test('should match contains patterns', () => {
      const result = filterLoader.matchUrl('https://example.com/tracking.example.com/script.js');
      expect(result).toBe(true);
    });

    test('should not match unrelated URLs', () => {
      const result = filterLoader.matchUrl('https://example.com/content.html');
      expect(result).toBe(false);
    });
  });

  describe('matchElement', () => {
    beforeEach(() => {
      filterLoader.elementFilters = [
        { selector: '.ad-banner', type: 'element', source: 'test' },
        { selector: '#advertisement', type: 'element', source: 'test' }
      ];
    });

    test('should match element by class', () => {
      const element = {
        matches: jest.fn((selector) => selector === '.ad-banner')
      };
      const result = filterLoader.matchElement(element);
      expect(result).toBe(true);
    });

    test('should match element by ID', () => {
      const element = {
        matches: jest.fn((selector) => selector === '#advertisement')
      };
      const result = filterLoader.matchElement(element);
      expect(result).toBe(true);
    });
  });
});

