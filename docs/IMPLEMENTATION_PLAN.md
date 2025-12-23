# AegisBlock Implementation Plan

## Overview

This document outlines the implementation plan for AegisBlock, a privacy-first ad-blocker optimized for India. The project is broken down into 7 milestones with time estimates and deliverables.

## Timeline Summary

| Milestone | Duration | Status |
|-----------|----------|--------|
| M0: Project Setup | 1-2 days | ✅ Complete |
| M1: Core Blocking Engine | 3-5 days | 🔄 In Progress |
| M2: Filter Parser & Updates | 3 days | ⏳ Pending |
| M3: DOM Heuristics & Diagnostics | 4-6 days | ⏳ Pending |
| M4: Firefox Build & Cross-Browser | 2-3 days | ⏳ Pending |
| M5: Premium Features & Payments | 5-7 days | ⏳ Pending |
| M6: QA & Launch | 3-5 days | ⏳ Pending |

**Total Estimated Time: 21-28 days**

---

## Milestone 0: Project Setup & Manifests (1-2 days)

### Deliverables
- ✅ Project structure and configuration files
- ✅ `package.json` with dependencies
- ✅ Manifest files for Chrome (MV3) and Firefox (MV2)
- ✅ Basic build script
- ✅ Git repository setup
- ✅ ESLint and Jest configuration

### Tasks
1. Initialize npm project
2. Set up directory structure
3. Create manifest.json for Chrome MV3
4. Create manifest-firefox.json for Firefox MV2
5. Configure build tools (esbuild/rollup)
6. Set up testing framework (Jest)
7. Configure linting (ESLint)

### Acceptance Criteria
- [x] Project builds without errors
- [x] Manifest files are valid
- [x] Basic test suite runs

---

## Milestone 1: Core Blocking Engine + Basic Filters + Popup UI (3-5 days)

### Deliverables
- ✅ Background service worker with declarativeNetRequest
- ✅ Basic filter loader
- ✅ Popup UI with toggle and stats
- ✅ Storage module for settings

### Tasks
1. Implement background service worker
2. Create filter loader module (basic parsing)
3. Register declarativeNetRequest rules
4. Build popup HTML/CSS/JS
5. Implement settings storage
6. Add enable/disable toggle
7. Display blocked count

### Acceptance Criteria
- [ ] Extension installs in Chrome developer mode
- [ ] Blocks at least 10 test ad URLs
- [ ] Popup shows blocked count
- [ ] Toggle enables/disables blocking

---

## Milestone 2: Filter Parser + Update Mechanism + Options UI (3 days)

### Deliverables
- ✅ Full EasyList parser
- ✅ IndexedDB storage for filters
- ✅ Automatic filter updates
- ✅ Options page with filter toggles
- ✅ Import/export functionality

### Tasks
1. Implement full filter parser (EasyList syntax)
2. Store filters in IndexedDB
3. Implement filter update scheduler
4. Build options page UI
5. Add filter list toggles
6. Implement import/export
7. Add language selector

### Acceptance Criteria
- [ ] Parses EasyList format correctly
- [ ] Filters stored in IndexedDB
- [ ] Updates run automatically
- [ ] Options page functional
- [ ] Import/export works

---

## Milestone 3: DOM Heuristics + Anti-Anti-Adblock + Diagnostics (4-6 days)

### Deliverables
- ✅ Content script with mutation observers
- ✅ Element hiding rules
- ✅ Heuristic ad detection
- ✅ Anti-anti-adblock countermeasures
- ✅ Diagnostics page

### Tasks
1. Implement content script
2. Add mutation observer for dynamic ads
3. Implement element hiding
4. Add heuristic detection (class names, IDs, etc.)
5. Detect and counter anti-adblock scripts
6. Build diagnostics page
7. Add performance metrics

### Acceptance Criteria
- [ ] Blocks 50+ elements on test pages
- [ ] Handles dynamic ad injection
- [ ] Counters common anti-adblock methods
- [ ] Diagnostics page shows metrics

---

## Milestone 4: Firefox Build + Cross-Browser Tests (2-3 days)

### Deliverables
- ✅ Firefox-compatible build
- ✅ WebRequest API fallback for Firefox
- ✅ Cross-browser E2E tests
- ✅ Build automation

### Tasks
1. Adapt background script for Firefox (webRequest)
2. Test Firefox compatibility
3. Write E2E tests for Chrome
4. Write E2E tests for Firefox
5. Fix cross-browser issues
6. Update build script

### Acceptance Criteria
- [ ] Firefox build installs and works
- [ ] E2E tests pass for both browsers
- [ ] No browser-specific bugs

---

## Milestone 5: Premium Features + Payments + CI (5-7 days)

### Deliverables
- ✅ License verification system
- ✅ Payment integration (Stripe, Razorpay, UPI)
- ✅ License server
- ✅ Pro feature gates
- ✅ CI/CD pipeline
- ✅ Cloud sync (Pro feature)

### Tasks
1. Build license server (JWT-based)
2. Implement license verification in extension
3. Integrate Stripe checkout
4. Integrate Razorpay checkout
5. Add UPI payment option
6. Implement Pro feature gates
7. Set up GitHub Actions CI
8. Add cloud sync (optional)

### Acceptance Criteria
- [ ] License server issues valid tokens
- [ ] Payment checkout completes
- [ ] Pro features unlock after payment
- [ ] CI runs tests and builds
- [ ] Grace period works offline

---

## Milestone 6: QA + Store Submission + Launch (3-5 days)

### Deliverables
- ✅ Store listing copy
- ✅ Icons and screenshots
- ✅ Permission justifications
- ✅ Release checklist
- ✅ Documentation
- ✅ Support templates

### Tasks
1. Create store listing (Chrome Web Store)
2. Create store listing (Mozilla Add-ons)
3. Generate icons (16, 48, 128px)
4. Take screenshots
5. Write permission justifications
6. Complete release checklist
7. Write user documentation
8. Create FAQ and troubleshooting guide
9. Set up support email

### Acceptance Criteria
- [ ] Store listings approved
- [ ] Extension published
- [ ] Documentation complete
- [ ] Support channels ready

---

## Gantt Chart (Simplified)

```
Week 1: [M0][M1==========]
Week 2: [M1====][M2====][M3========]
Week 3: [M3====][M4====][M5==========]
Week 4: [M5====][M6========]
```

---

## Risk Mitigation

### Chrome MV3 Limitations
- **Risk**: Rule limits (30k static, 5k dynamic)
- **Mitigation**: Prioritize rules, implement chunking, use content script fallback

### Firefox Compatibility
- **Risk**: webRequest API differences
- **Mitigation**: Feature detection, fallback strategies, thorough testing

### Performance on Low-End Devices
- **Risk**: Large filter lists cause slowdown
- **Mitigation**: Low-memory mode, lazy loading, bloom filters

### Payment Integration
- **Risk**: Payment gateway issues
- **Mitigation**: Multiple payment options, offline grace period

---

## Success Metrics

- **Blocking Effectiveness**: 95%+ ad blocking on test pages
- **Performance**: <50ms overhead per page load
- **Memory**: <50MB memory usage with full filters
- **Test Coverage**: 90%+ code coverage
- **User Satisfaction**: 4.5+ star rating target

---

## Next Steps After Launch

1. Monitor user feedback
2. Iterate on filter lists
3. Add more Indian ad network filters
4. Expand language support
5. Performance optimizations
6. Additional Pro features

---

**Last Updated: 2024**

