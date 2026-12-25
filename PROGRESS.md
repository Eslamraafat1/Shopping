# PROGRESS

`[ ]` open, `[x]` run and looked at, `[~]` impossible on this machine (reason on the line).

## 1. Foundation
- [x] Folder, BRIEF.md, stop hook, CLAUDE.md, caches on D:, git init, first commit
- [x] Name check across app stores and the web, recorded in DECISIONS.md
- [ ] Website scaffold: Next.js, strict TypeScript, Tailwind, ESLint, lockfile
- [ ] Mobile scaffold: Expo SDK 58, Expo Router, strict TypeScript, lockfile
- [ ] Brand config `brand.ts` and mirror to the app
- [ ] Contract folder, copy script and drift check
- [x] Design tokens, day and night, with automated AA contrast check
- [ ] Fonts: Changa, Vazirmatn, Rakkas self-hosted, Arabic coverage and licence checked
- [ ] Logo SVG, Arabic and Latin wordmarks, legible at 16px
- [ ] Favicons and web app icons
- [ ] Animated logo loader
- [ ] Custom SVG icon set (line and dot)
- [ ] Initial JS budget check in the build
- [ ] next-intl /ar and /en routing with missing-key check
- [ ] Theme system with no flash on load

## 2. Backend
- [x] Drizzle schema: people, identity, trust
- [x] Drizzle schema: trips, availability, work preferences
- [x] Drizzle schema: companies, networks, carriers
- [x] Drizzle schema: geography, points, pricing, plans
- [x] Drizzle schema: shipments, legs, custody, seals, offers
- [x] Drizzle schema: ledger, COD, payouts, payments, invoices
- [x] Drizzle schema: incidents, claims, disputes, ratings, messages, notifications
- [x] Drizzle schema: API keys, webhooks, leads, testimonials, audit
- [ ] PGlite fallback and Postgres driver, single instance per process
- [x] Migrations
- [x] Seed: deterministic demo data, refuses production
- [x] Better Auth: email and password
- [x] Better Auth: phone OTP, hashed, expiring, rate limited, dev driver refuses production
- [ ] Better Auth: Expo integration
- [ ] Roles and ownership authorisation layer
- [x] Engine: money and rounding
- [x] Engine: trip matching with reasons
- [x] Engine: relay planning
- [x] Engine: service promise
- [x] Engine: work modes and mix
- [x] Engine: pricing and split
- [x] Engine: trust
- [x] Engine: custody
- [x] Engine: settlement
- [x] Engine: risk signals
- [x] Shipment state machine with logged transitions
- [x] Double-entry append-only ledger
- [x] Phone normalisation and Cairo daylight saving helpers
- [x] API: conventions (errors, validation, cursor pagination, idempotency)
- [ ] API: public (areas, lines, points, promise, estimate, track, leads)
- [x] API: commuter trips and schedules
- [x] API: offers and transactional accept
- [ ] API: shipments
- [x] API: custody (seal, pickup, relay, handover, failed handover, return)
- [ ] API: COD, wallets, payouts, invoices
- [ ] API: private network
- [ ] API: branding
- [ ] API: carrier capacity requests and overflow
- [ ] API: partner point
- [ ] API: verification and identity documents, encrypted with view log and retention
- [ ] API: incidents, claims, disputes, ratings
- [ ] API: conversations, notifications, push tokens
- [ ] API: safety (pause trip, block, share handover, safety report)
- [ ] API: account deletion
- [ ] API: company keys, test mode, team
- [ ] API: signed webhooks with retries
- [ ] API: CSV import with row errors
- [ ] API: admin
- [x] OpenAPI document at /api/docs
- [ ] Live updates: SSE with polling fallback, LISTEN/NOTIFY on Postgres
- [ ] Job endpoints with secret and local runner
- [ ] Security headers, CSP, rate limits, private uploads, audit log
- [ ] Adapter: Paymob
- [ ] Adapter: Tap
- [ ] Adapter: payouts
- [ ] Adapter: SMS/OTP
- [ ] Adapter: WhatsApp
- [ ] Adapter: masked calling
- [ ] Adapter: email
- [ ] Adapter: push
- [ ] Adapter: file storage
- [ ] Adapter: identity verification
- [ ] Adapter: routing and transit data
- [ ] Adapter: Shopify orders
- [ ] Adapter: WooCommerce orders
- [ ] Local mock provider server: signatures, retries, failures

## 3. First complete flows in simple UI
- [ ] Single shipment end to end
- [ ] Two-leg relay shipment end to end
- [ ] Overflow shipment for a shipping company end to end

## 4. Imagery (40+ originals, all viewed)
- [ ] Render pipeline `generate-images.ts` with manifest, AR/EN alt, AVIF and WebP, blur
- [ ] API image provider path behind an explicit setting
- [ ] Image group: hero still, day and night
- [ ] Image group: eight industries
- [ ] Image group: audience pages
- [ ] Image group: articles
- [ ] Image group: line types and points
- [ ] Image group: app store art
- [ ] Image group: OG images with joined Arabic

## 5. Marketing shell
- [ ] Header and full-screen network-map menu
- [ ] Docked line strip with rolling percentage and station menu
- [ ] Footer: back of a microbus with changeable phrase
- [ ] Theme switch: passing train
- [ ] Language switch keeps the page
- [ ] Ctrl/Cmd+K palette
- [ ] Page transitions: sliding doors
- [ ] Contextual cursor on fine pointers
- [ ] WhatsApp button
- [ ] Cookie preferences
- [ ] Newsletter
- [ ] Toasts, skeletons, empty and error states
- [ ] Motion toggle and designed reduced-motion versions
- [ ] Station sound toggle, off by default
- [ ] PWA manifest, service worker, offline page
- [ ] Lenis on first wheel event, synced to GSAP

## 6. Home, 15 stations
- [ ] Home 1: the crowd
- [ ] Home 2: hand signs
- [ ] Home 3: room in the bag
- [ ] Home 4: the tunnel
- [ ] Home 5: your trip
- [ ] Home 6: four tickets
- [ ] Home 7: the carriages
- [ ] Home 8: your name on it
- [ ] Home 9: noon to evening
- [ ] Home 10: the trust escalator
- [ ] Home 11: the junction
- [ ] Home 12: the seal
- [ ] Home 13: the weave
- [ ] Home 14: pass it forward
- [ ] Home 15: the last station, with map saved as an image
- [ ] Home critique pass one
- [ ] Home critique pass two

## 7. Other pages
- [ ] Page: how-it-works
- [ ] Page: commuters
- [ ] Page: earnings
- [ ] Page: brands
- [ ] Page: enterprise
- [ ] Page: shipping-companies
- [ ] Page: for/fashion
- [ ] Page: for/shoes-and-bags
- [ ] Page: for/beauty-and-perfume
- [ ] Page: for/accessories
- [ ] Page: for/books-and-gifts
- [ ] Page: for/handmade
- [ ] Page: for/electronics-and-spare-parts
- [ ] Page: for/print-and-documents
- [ ] Page: same-day
- [ ] Page: lines index
- [ ] Page: lines/[slug]
- [ ] Page: points
- [ ] Page: pricing
- [ ] Page: platform
- [ ] Page: trust
- [ ] Page: track lookup
- [ ] Page: track/[code]
- [ ] Page: developers
- [ ] Page: about
- [ ] Page: blog index
- [ ] Blog: 8 articles in Arabic
- [ ] Blog: 8 articles in English
- [ ] Page: help and articles
- [ ] Page: contact
- [ ] Page: app
- [ ] Page: privacy
- [ ] Page: terms
- [ ] Page: commuter-terms
- [ ] Page: company-terms
- [ ] Page: prohibited
- [ ] Page: claims
- [ ] Page: delete-account
- [ ] Page: 404, error and offline
- [ ] Page: sign-in and sign-up, with drafts carried over
- [ ] Printable parcel label

## 8. Company portal
- [ ] Company: overview
- [ ] Company: new shipment with live promise and price
- [ ] Company: import
- [ ] Company: shipments list
- [ ] Company: shipment detail with custody timeline and label
- [ ] Company: my network
- [ ] Company: overflow rules
- [ ] Company: branding studio
- [ ] Company: same-day widget
- [ ] Company: COD wallet and payouts
- [ ] Company: invoices and plan
- [ ] Company: returns and claims
- [ ] Company: analytics
- [ ] Company: team
- [ ] Company: API and webhooks
- [ ] Company: settings

## 9. Shipping-company portal
- [ ] Carrier: overview, areas and gaps
- [ ] Carrier: capacity requests and forecast
- [ ] Carrier: assigned commuters
- [ ] Carrier: shipments under its own name
- [ ] Carrier: API, statements, team

## 10. Partner point portal
- [ ] Point: receive and shelf
- [ ] Point: hand over by scan
- [ ] Point: cash and earnings

## 11. Admin
- [ ] Admin: control room
- [ ] Admin: shipments
- [ ] Admin: matching inspector
- [ ] Admin: commuters and verification
- [ ] Admin: trust policy
- [ ] Admin: companies
- [ ] Admin: shipping companies
- [ ] Admin: points
- [ ] Admin: areas and lines
- [ ] Admin: demand versus supply map
- [ ] Admin: pricing with before/after preview
- [ ] Admin: work-model policies
- [ ] Admin: COD reconciliation
- [ ] Admin: payouts
- [ ] Admin: ledger
- [ ] Admin: incidents, claims, disputes
- [ ] Admin: growth simulator
- [ ] Admin: analytics
- [ ] Admin: content
- [ ] Admin: leads
- [ ] Admin: testimonials
- [ ] Admin: countries
- [ ] Admin: users and roles
- [ ] Admin: audit log
- [ ] Admin: settings
- [ ] `npm run simulate` plays a full commuting day through the API

## 12. Mobile app
- [ ] App: tokens, fonts, RTL restart, icons, splash
- [ ] App: API client, SecureStore, persisted cache
- [ ] App: onboarding
- [ ] App: guest tracking
- [ ] App: sign up and OTP
- [ ] App: role interchange
- [ ] App: notifications inbox with quiet hours
- [ ] App: support chat
- [ ] App: reporting and blocking
- [ ] App: profile, language, theme, legal
- [ ] App: account deletion
- [ ] App commuter: add trip by drawing the line
- [ ] App commuter: weekly timetable
- [ ] App commuter: matches and offer detail with ticket punch
- [ ] App commuter: work modes and mix rules
- [ ] App commuter: seal photo and scan
- [ ] App commuter: carry screen
- [ ] App commuter: handover, relay and failed handover
- [ ] App commuter: cash, earnings, payouts
- [ ] App commuter: trust level
- [ ] App commuter: safety centre
- [ ] App commuter: verification capture
- [ ] App commuter: weekly map
- [ ] App: offline queue with idempotency and visible state
- [ ] App: two-phone handover line
- [ ] App company: new shipment
- [ ] App company: shipments and live status
- [ ] App company: my network
- [ ] App company: COD wallet, scan, alerts
- [ ] App point: receive, shelf, hand over
- [ ] App recipient: track, choose, code, confirm, report
- [ ] App: app.config.ts and eas.json
- [ ] App: store texts, privacy answers, review notes
- [ ] App: store screenshots and feature graphic
- [ ] App: expo-doctor, type check, tests, export both platforms, prebuild in a copy
- [ ] App: Android APK and AAB build
- [ ] App: iOS build

## 13. SEO, GEO, speed
- [ ] Metadata, canonical and hreflang on every page
- [ ] Sitemap, robots, breadcrumbs, internal links
- [ ] JSON-LD matching visible content
- [ ] llms.txt and Markdown versions of key pages
- [ ] Answer-first openings on key pages
- [ ] Lighthouse mobile: Home
- [ ] Lighthouse mobile: Brands
- [ ] Lighthouse mobile: Pricing
- [ ] Lighthouse mobile: article
- [ ] Initial marketing JS at or below 200KB gzipped
- [ ] Scroll scene frame rate, normal and 4x throttled

## 14. Quality gates
- [ ] Type check, lint and production build: website
- [ ] Type check and lint: mobile
- [ ] Unit tests: all engines, DST, state machine, ledger
- [ ] Integration tests: tenancy, roles, race, idempotency, OTP limits, trip privacy, refused parcel
- [ ] E2E: company to payout, Arabic
- [ ] E2E: company to payout, English
- [ ] E2E: two-leg relay
- [ ] E2E: failed handover and return
- [ ] E2E: incident holds money
- [ ] E2E: branded tracking page
- [ ] E2E: trip draft into sign-up
- [ ] E2E: contact form, theme, language, keyboard navigation
- [ ] axe: no serious issues
- [ ] No broken internal links
- [ ] No missing translation keys
- [ ] No horizontal overflow at 360px
- [ ] No console errors or hydration warnings on any route
- [ ] Screenshot review: marketing, 4 widths, 2 languages, 2 themes
- [ ] Screenshot review: portals
- [ ] Screenshot review: app screens
- [ ] Security pass

## 15. Finish
- [ ] Dockerfile and compose file
- [ ] .env.example files with every variable explained
- [ ] HANDOVER.md, Arabic then English
- [ ] Fresh clone works from HANDOVER.md alone
- [ ] Final audit of the brief, repeated until nothing is added
- [ ] Temporary files removed and no secrets committed
