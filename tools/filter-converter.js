/**
 * Filter List Converter
 * Converts EasyList-style filters to optimized format
 * Usage: node tools/filter-converter.js input.txt output.json
 */

const fs = require('fs');
const path = require('path');

function parseFilterList(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const filters = {
    urlFilters: [],
    elementFilters: [],
    exceptions: []
  };

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Skip comments and empty lines
    if (!trimmed || trimmed.startsWith('!') || trimmed.startsWith('[Adblock')) {
      continue;
    }

    // Element hiding
    if (trimmed.startsWith('##')) {
      filters.elementFilters.push({
        selector: trimmed.substring(2),
        type: 'element'
      });
    }
    // Exception
    else if (trimmed.startsWith('@@')) {
      filters.exceptions.push({
        pattern: trimmed.substring(2),
        type: 'exception'
      });
    }
    // URL filter
    else {
      filters.urlFilters.push({
        pattern: trimmed,
        type: 'url',
        priority: calculatePriority(trimmed)
      });
    }
  }

  return filters;
}

function calculatePriority(pattern) {
  let priority = 1;
  
  if (pattern.startsWith('||')) priority += 10;
  if (pattern.includes('^')) priority += 5;
  priority += Math.max(0, 50 - pattern.length);
  
  return priority;
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.length < 2) {
    console.error('Usage: node filter-converter.js <input.txt> <output.json>');
    process.exit(1);
  }

  const inputPath = args[0];
  const outputPath = args[1];

  if (!fs.existsSync(inputPath)) {
    console.error(`Input file not found: ${inputPath}`);
    process.exit(1);
  }

  console.log(`Parsing ${inputPath}...`);
  const filters = parseFilterList(inputPath);
  
  console.log(`Found ${filters.urlFilters.length} URL filters`);
  console.log(`Found ${filters.elementFilters.length} element filters`);
  console.log(`Found ${filters.exceptions.length} exceptions`);

  fs.writeFileSync(outputPath, JSON.stringify(filters, null, 2));
  console.log(`Output written to ${outputPath}`);
}

if (require.main === module) {
  main();
}

module.exports = { parseFilterList, calculatePriority };

