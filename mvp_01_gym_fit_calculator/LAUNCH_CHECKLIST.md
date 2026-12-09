# MVP_01 Launch Checklist — Home Gym Fit Calculator

**Target Launch:** 7 days from start  
**Success Metric:** 100+ visitors, 5+ affiliate clicks, 1+ sale in first week

---

## 🎯 Pre-Launch (Days 1-2)

### Data Verification
- [ ] Verify all 9 rack specs against manufacturer PDF spec sheets (not marketing pages)
- [ ] Confirm clearance calculations match manufacturer recommendations
- [ ] Verify all affiliate URLs work and have correct tracking parameters
- [ ] Check prices are current (as of 2026-12-09)
- [ ] Validate JSON syntax: `node -e "require('./data/equipment_specs.json')"`

### Code Quality
- [ ] Run HTML validation: `npx html-validate src/index.html`
- [ ] Check CSS for errors: `npx stylelint src/styles.css`
- [ ] Lint JS: `npx eslint src/*.js extension/*.js`
- [ ] Test in Chrome, Firefox, Safari (mobile + desktop)
- [ ] Verify PWA manifest: `npx pwa-asset-generator` (optional)
- [ ] Test Service Worker offline behavior

### Chrome Extension
- [ ] Load unpacked extension in Chrome → test on Rogue/Titan/Rep product pages
- [ ] Verify content script extracts product name/price/image correctly
- [ ] Test popup fit check with known space dimensions
- [ ] Verify context menu "Check Fit" works on product links
- [ ] Zip extension folder for Web Store submission

---

## 🚀 Launch (Day 3)

### Deployment
- [ ] Push to GitHub main branch
- [ ] Enable GitHub Pages: Settings → Pages → Source: main / /src
- [ ] Verify live at `https://yourusername.github.io/gym-fit-calculator/`
- [ ] Test all affiliate links on live site
- [ ] Submit Chrome Extension to Web Store ($5 fee)
- [ ] Add to Chrome Web Store Developer Dashboard

### Analytics Setup
- [ ] Add Plausible/Umami/Google Analytics to `index.html` (privacy-friendly)
- [ ] Set up UTM parameters for affiliate links: `?utm_source=gymfit&utm_medium=tool&utm_campaign=launch`
- [ ] Create affiliate dashboard bookmarks (Rogue, Titan, Rep, PRx, AvantLink/ShareASale)

---

## 📈 Growth (Days 4-7)

### Content Marketing
- [ ] **YouTube Short (60 sec):** "Why your new rack won't fit — and how to check in 10 seconds"
  - Hook: Show rack arriving, then "wait, it doesn't fit"
  - Demo: Tool calculating clearances
  - CTA: Link in bio/pinned comment
- [ ] **Instagram Reel / TikTok:** Same content, vertical format
- [ ] **Pinterest Pin:** Infographic "Rack Clearances You Forgot" → links to tool
- [ ] **Reddit Posts:**
  - r/homegym: "Built a tool that checks if 9 popular racks fit YOUR space with proper clearances"
  - r/garagegym: Same, emphasize garage dimensions
  - r/fitness: "Stop guessing if equipment fits"
  - r/DIY: "Home gym planning tool with verified specs"

### SEO
- [ ] Submit sitemap to Google Search Console
- [ ] Target keywords: "home gym rack fit calculator", "will rogue rml-390f fit", "garage gym space calculator", "power rack clearance requirements"
- [ ] Add FAQ schema to index.html for rich snippets

### Outreach
- [ ] Email 10 fitness/garage gym YouTubers: "Free tool for your audience — check if racks fit their space"
- [ ] Post in 5 relevant Discord servers (home gym, garage gym communities)
- [ ] Share in personal network: "Built this to solve my own garage gym planning problem"

---

## ✅ Post-Launch Validation (Day 7)

| Metric | Target | Actual | Status |
|--------|--------|--------|--------|
| Unique Visitors | 100+ | | ⬜ |
| Affiliate Clicks | 5+ | | ⬜ |
| Affiliate Sales | 1+ | | ⬜ |
| Chrome Extension Installs | 10+ | | ⬜ |
| Avg Time on Page | > 2 min | | ⬜ |
| Bounce Rate | < 60% | | ⬜ |

### If Targets Missed
- **< 50 visitors:** Increase content output (2 shorts/day), post to more communities
- **< 3 affiliate clicks:** Improve CTA placement, add "Best Rack for Your Space" comparison table
- **High bounce:** Add interactive 3D preview, improve load speed, clarify value prop above fold

---

## 🔄 Week 2+ Iteration

### Quick Wins
- [ ] Add "Save Space" button (localStorage) for return visitors
- [ ] Add "Compare 2 Racks" side-by-side view
- [ ] Add flooring cost calculator (tiles vs mats vs platform)
- [ ] Create "Garage Gym Planning Guide" PDF lead magnet

### Medium Term
- [ ] 3D visualization with Three.js (see rack in your space)
- [ ] Power rack vs functional trainer comparison tool
- [ ] Multi-room planner (garage + basement + outdoor)
- [ ] Email capture for "New rack alerts" (price drops, new models)

### Long Term
- [ ] White-label for gym equipment retailers
- [ ] API for other fitness sites to embed fit checker
- [ ] Mobile app (React Native / Capacitor)
- [ ] International expansion (EU/UK specs, metric-first)

---

## 💰 Revenue Tracking

| Channel | Clicks | Sales | Revenue | RPM |
|---------|--------|-------|---------|-----|
| Organic SEO | | | | |
| Chrome Extension | | | | |
| Social (YT/IG/TikTok) | | | | |
| Reddit/Communities | | | | |
| Direct/Referral | | | | |
| **Total** | | | | |

**Target Month 1:** $100-500  
**Target Month 3:** $1,000-3,000  
**Target Month 6:** $5,000+

---

## 🛠 Technical Debt to Address

- [ ] Add unit tests for calculator logic (Jest)
- [ ] Add E2E tests (Playwright)
- [ ] Set up CI/CD (GitHub Actions)
- [ ] Add error boundary / graceful degradation
- [ ] Optimize bundle size (currently no bundle, but check)
- [ ] Add more rack models (user requests)
- [ ] Internationalization (metric-first for non-US)

---

**Launch Date:** ___________  
**Launch Confirmed By:** ___________  
**First Sale Date:** ___________