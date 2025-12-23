# AegisBlock Release Checklist

## Pre-Release (1 week before)

### Code Quality
- [ ] All tests pass (unit + E2E)
- [ ] Code coverage >= 90%
- [ ] Linting passes (`npm run lint`)
- [ ] Security audit passes (`npm audit`)
- [ ] No critical bugs in issue tracker
- [ ] Performance benchmarks met

### Documentation
- [ ] README.md updated
- [ ] CHANGELOG.md updated
- [ ] Privacy policy reviewed
- [ ] Store listings updated
- [ ] Developer guide updated

### Assets
- [ ] Icons generated (16, 48, 128px)
- [ ] Screenshots taken (popup, options, diagnostics)
- [ ] Store listing copy finalized
- [ ] Permission justifications written

### Infrastructure
- [ ] License server deployed
- [ ] Checkout server deployed
- [ ] Support email configured
- [ ] Analytics setup (if applicable)
- [ ] Error tracking setup

## Build & Package

### Chrome
- [ ] Build Chrome extension (`npm run build:chrome`)
- [ ] Test in Chrome developer mode
- [ ] Verify all features work
- [ ] Package as .zip or .crx
- [ ] Test packaged version

### Firefox
- [ ] Build Firefox extension (`npm run build:firefox`)
- [ ] Test in Firefox developer mode
- [ ] Verify all features work
- [ ] Package as .xpi
- [ ] Test packaged version

## Store Submission

### Chrome Web Store
- [ ] Developer account verified
- [ ] Store listing completed
- [ ] Privacy policy URL added
- [ ] Support email added
- [ ] Screenshots uploaded
- [ ] Icons uploaded
- [ ] Pricing configured (if applicable)
- [ ] Submitted for review
- [ ] Review status monitored

### Mozilla Add-ons
- [ ] Developer account verified
- [ ] Store listing completed
- [ ] Privacy policy URL added
- [ ] Support email added
- [ ] Screenshots uploaded
- [ ] Icons uploaded
- [ ] Source code reviewed (if required)
- [ ] Submitted for review
- [ ] Review status monitored

## Post-Release (First 48 hours)

### Monitoring
- [ ] Monitor user reviews
- [ ] Monitor error reports
- [ ] Monitor performance metrics
- [ ] Check support email
- [ ] Monitor GitHub issues

### Communication
- [ ] Announce release (blog, social media)
- [ ] Respond to early user feedback
- [ ] Address critical bugs immediately
- [ ] Update documentation based on feedback

### Follow-Up
- [ ] Plan next release
- [ ] Document lessons learned
- [ ] Update roadmap
- [ ] Thank contributors

## Version Bump

Update version in:
- [ ] `package.json`
- [ ] `src/manifest.json`
- [ ] `src/manifest-firefox.json`
- [ ] `CHANGELOG.md`

## Rollback Plan

If critical issues found:
- [ ] Identify issue severity
- [ ] Prepare hotfix or rollback
- [ ] Communicate with users
- [ ] Deploy fix or rollback
- [ ] Post-mortem analysis

---

**Last Updated: 2024**

