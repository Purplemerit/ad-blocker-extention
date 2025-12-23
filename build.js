/**
 * Build Script for AegisBlock
 * Builds Chrome (MV3) and Firefox (MV2) extensions
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const TARGET = process.argv[2] || 'all';
const SRC_DIR = path.join(__dirname, 'src');
const DIST_DIR = path.join(__dirname, 'dist');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function copyFile(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function copyDir(src, dest) {
  ensureDir(dest);
  const files = fs.readdirSync(src);
  
  for (const file of files) {
    const srcPath = path.join(src, file);
    const destPath = path.join(dest, file);
    const stat = fs.statSync(srcPath);
    
    if (stat.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      copyFile(srcPath, destPath);
    }
  }
}

function buildChrome() {
  console.log('Building Chrome extension...');

  const chromeDir = path.join(DIST_DIR, 'chrome');

  // Clean
  if (fs.existsSync(chromeDir)) {
    fs.rmSync(chromeDir, { recursive: true });
  }
  ensureDir(chromeDir);

  // Copy manifest
  copyFile(
    path.join(SRC_DIR, 'manifest.json'),
    path.join(chromeDir, 'manifest.json')
  );

  // Copy content scripts (no bundling needed)
  copyDir(path.join(SRC_DIR, 'content'), path.join(chromeDir, 'content'));

  // Copy UI files
  copyDir(path.join(SRC_DIR, 'ui'), path.join(chromeDir, 'ui'));

  // Copy icons
  copyDir(path.join(SRC_DIR, 'icons'), path.join(chromeDir, 'icons'));

  // Copy filters
  copyDir(path.join(__dirname, 'filters'), path.join(chromeDir, 'filters'));

  // Bundle background script with dependencies using esbuild
  console.log('Bundling background script with dependencies...');
  try {
    execSync(`npx esbuild ${path.join(SRC_DIR, 'background/background.js')} --bundle --outfile=${path.join(chromeDir, 'background/background.js')} --format=iife --platform=browser`, {
      stdio: 'inherit'
    });
  } catch (error) {
    console.error('Error bundling background script:', error);
    // Fallback: copy without bundling
    copyDir(path.join(SRC_DIR, 'background'), path.join(chromeDir, 'background'));
    copyDir(path.join(SRC_DIR, 'lib'), path.join(chromeDir, 'lib'));
    copyDir(path.join(SRC_DIR, 'storage'), path.join(chromeDir, 'storage'));
  }

  console.log('Chrome extension built at:', chromeDir);
}

function buildFirefox() {
  console.log('Building Firefox extension...');
  
  const firefoxDir = path.join(DIST_DIR, 'firefox');
  
  // Clean
  if (fs.existsSync(firefoxDir)) {
    fs.rmSync(firefoxDir, { recursive: true });
  }
  ensureDir(firefoxDir);
  
  // Copy manifest
  copyFile(
    path.join(SRC_DIR, 'manifest-firefox.json'),
    path.join(firefoxDir, 'manifest.json')
  );
  
  // Copy all source files
  copyDir(path.join(SRC_DIR, 'background'), path.join(firefoxDir, 'background'));
  copyDir(path.join(SRC_DIR, 'content'), path.join(firefoxDir, 'content'));
  copyDir(path.join(SRC_DIR, 'lib'), path.join(firefoxDir, 'lib'));
  copyDir(path.join(SRC_DIR, 'storage'), path.join(firefoxDir, 'storage'));
  copyDir(path.join(SRC_DIR, 'ui'), path.join(firefoxDir, 'ui'));
  copyDir(path.join(SRC_DIR, 'icons'), path.join(firefoxDir, 'icons'));
  copyDir(path.join(__dirname, 'filters'), path.join(firefoxDir, 'filters'));
  
  // Convert ES modules to scripts for Firefox MV2
  // This is simplified - full implementation would bundle scripts
  
  console.log('Firefox extension built at:', firefoxDir);
}

// Main
if (TARGET === 'chrome') {
  buildChrome();
} else if (TARGET === 'firefox') {
  buildFirefox();
} else if (TARGET === 'all') {
  buildChrome();
  buildFirefox();
} else {
  console.error('Unknown target:', TARGET);
  process.exit(1);
}

console.log('Build complete!');

