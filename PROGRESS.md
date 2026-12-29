# PROGRESS

`[ ]` open, `[x]` run and looked at, `[~]` impossible on this machine (reason on the line).

## 1. Foundation
- [x] Folder, BRIEF.md, stop hook, CLAUDE.md, caches on D:, git init, first commit
- [x] Name check across app stores and the web, recorded in DECISIONS.md
- [x] Website scaffold: Next.js, strict TypeScript, Tailwind, ESLint, lockfile
- [x] Mobile scaffold: Expo SDK 58, Expo Router, strict TypeScript, lockfile
- [x] Brand config `brand.ts` and mirror to the app
- [x] Contract folder, copy script and drift check
- [x] Design tokens, day and night, with automated AA contrast check
- [x] Fonts: Changa, Vazirmatn, Rakkas self-hosted, Arabic coverage and licence checked
- [x] Logo SVG, Arabic and Latin wordmarks, legible at 16px
- [x] Favicons and web app icons
- [x] Animated logo loader
- [x] Custom SVG icon set (line and dot)
- [x] Initial JS budget check in the build
- [x] next-intl /ar and /en routing with missing-key check
- [x] Theme system with no flash on load

## 2. Backend
- [x] Drizzle schema: people, identity, trust
- [x] Drizzle schema: trips, availability, work preferences
- [x] Drizzle schema: companies, networks, carriers
- [x] Drizzle schema: geography, points, pricing, plans
- [x] Drizzle schema: shipments, legs, custody, seals, offers
- [x] Drizzle schema: ledger, COD, payouts, payments, invoices
- [x] Drizzle schema: incidents, claims, disputes, ratings, messages, notifications
- [x] Drizzle schema: API keys, webhooks, leads, testimonials, audit
- [x] PGlite fallback and Postgres driver, single instance per process
- [x] Migrations
- [x] Seed: deterministic demo data, refuses production
- [x] Better Auth: email and password
- [x] Better Auth: phone OTP, hashed, expiring, rate limited, dev driver refuses production
- [x] Better Auth: Expo integration
- [x] Roles and ownership authorisation layer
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
- [x] API: public (areas, lines, points, promise, estimate, track, leads)
- [x] API: commuter trips and schedules
- [x] API: offers and transactional accept
- [x] API: shipments
- [x] API: custody (seal, pickup, relay, handover, failed handover, return)
- [x] API: COD, wallets, payouts, invoices
- [x] API: private network
- [x] API: branding
- [x] API: carrier capacity requests and overflow
- [x] API: partner point
- [x] API: verification and identity documents, encrypted with view log and retention
- [x] API: incidents, claims, disputes, ratings
- [x] API: conversations, notifications, push tokens
- [x] API: safety (pause trip, block, share handover, safety report)
- [x] API: account deletion
- [x] API: company keys, test mode, team
- [x] API: signed webhooks with retries
- [x] API: CSV import with row errors
- [x] API: admin
- [x] OpenAPI document at /api/docs
- [x] Live updates: SSE with polling fallback, LISTEN/NOTIFY on Postgres
- [x] Job endpoints with secret and local runner
- [x] Security headers, CSP, rate limits, private uploads, audit log
- [x] Adapter: Paymob
- [x] Adapter: Tap
- [x] Adapter: payouts
- [x] Adapter: SMS/OTP
- [x] Adapter: WhatsApp
- [x] Adapter: masked calling
- [x] Adapter: email
- [x] Adapter: push
- [x] Adapter: file storage
- [x] Adapter: identity verification
- [x] Adapter: routing and transit data
- [x] Adapter: Shopify orders
- [x] Adapter: WooCommerce orders
- [x] Local mock provider server: signatures, retries, failures

## 3. First complete flows in simple UI
- [x] Single shipment end to end
- [x] Two-leg relay shipment end to end
- [x] Overflow shipment for a shipping company end to end

## 4. Imagery (40+ originals, all viewed)
- [x] Render pipeline `generate-images.ts` with manifest, AR/EN alt, AVIF and WebP, blur
- [x] API image provider path behind an explicit setting
- [x] Image group: hero still, day and night
- [x] Image group: eight industries
- [x] Image group: audience pages
- [x] Image group: articles
- [x] Image group: line types and points
- [x] Image group: app store art
- [x] Image group: OG images with joined Arabic

## 5. Marketing shell
- [x] Header and full-screen network-map menu
- [x] Docked line strip with rolling percentage and station menu
- [x] Footer: back of a microbus with changeable phrase
- [x] Theme switch: passing train
- [x] Language switch keeps the page
- [x] Ctrl/Cmd+K palette
- [x] Page transitions: sliding doors
- [x] Contextual cursor on fine pointers
- [x] WhatsApp button
- [x] Cookie preferences
- [x] Newsletter
- [x] Toasts, skeletons, empty and error states
- [x] Motion toggle and designed reduced-motion versions
- [x] Station sound toggle, off by default
- [x] PWA manifest, service worker, offline page
- [x] Lenis on first wheel event, synced to GSAP

## 6. Home, 15 stations
- [x] Home 1: the crowd
- [x] Home 2: hand signs
- [x] Home 3: room in the bag
- [x] Home 4: the tunnel
- [x] Home 5: your trip
- [x] Home 6: four tickets
- [x] Home 7: the carriages
- [x] Home 8: your name on it
- [x] Home 9: noon to evening
- [x] Home 10: the trust escalator
- [x] Home 11: the junction
- [x] Home 12: the seal
- [x] Home 13: the weave
- [x] Home 14: pass it forward
- [x] Home 15: the last station, with map saved as an image
- [x] Home critique pass one
- [x] Home critique pass two

## 7. Other pages
- [x] Page: how-it-works
- [x] Page: commuters
- [x] Page: earnings
- [x] Page: brands
- [x] Page: enterprise
- [x] Page: shipping-companies
- [x] Page: for/fashion
- [x] Page: for/shoes-and-bags
- [x] Page: for/beauty-and-perfume
- [x] Page: for/accessories
- [x] Page: for/books-and-gifts
- [x] Page: for/handmade
- [x] Page: for/electronics-and-spare-parts
- [x] Page: for/print-and-documents
- [x] Page: same-day
- [x] Page: lines index
- [x] Page: lines/[slug]
- [x] Page: points
- [x] Page: pricing
- [x] Page: platform
- [x] Page: trust
- [x] Page: track lookup
- [x] Page: track/[code]
- [x] Page: developers
- [x] Page: about
- [x] Page: blog index
- [x] Blog: 8 articles in Arabic
- [x] Blog: 8 articles in English
- [x] Page: help and articles
- [x] Page: contact
- [x] Page: app
- [x] Page: privacy
- [x] Page: terms
- [x] Page: commuter-terms
- [x] Page: company-terms
- [x] Page: prohibited
- [x] Page: claims
- [x] Page: delete-account
- [x] Page: 404, error and offline
- [x] Page: sign-in and sign-up, with drafts carried over
- [x] Printable parcel label

## 8. Company portal
- [x] Company: overview
- [x] Company: new shipment with live promise and price
- [x] Company: import
- [x] Company: shipments list
- [x] Company: shipment detail with custody timeline and label
- [x] Company: my network
- [x] Company: overflow rules
- [x] Company: branding studio
- [x] Company: same-day widget
- [x] Company: COD wallet and payouts
- [x] Company: invoices and plan
- [x] Company: returns and claims
- [x] Company: analytics
- [x] Company: team
- [x] Company: API and webhooks
- [x] Company: settings

## 9. Shipping-company portal
- [x] Carrier: overview, areas and gaps
- [x] Carrier: capacity requests and forecast
- [x] Carrier: assigned commuters
- [x] Carrier: shipments under its own name
- [x] Carrier: API, statements, team

## 10. Partner point portal
- [x] Point: receive and shelf
- [x] Point: hand over by scan
- [x] Point: cash and earnings

## 11. Admin
- [x] Admin: control room
- [x] Admin: shipments
- [x] Admin: matching inspector
- [x] Admin: commuters and verification
- [x] Admin: trust policy
- [x] Admin: companies
- [x] Admin: shipping companies
- [x] Admin: points
- [x] Admin: areas and lines
- [x] Admin: demand versus supply map
- [x] Admin: pricing with before/after preview
- [x] Admin: work-model policies
- [x] Admin: COD reconciliation
- [x] Admin: payouts
- [x] Admin: ledger
- [x] Admin: incidents, claims, disputes
- [x] Admin: growth simulator
- [x] Admin: analytics
- [x] Admin: content
- [x] Admin: leads
- [x] Admin: testimonials
- [x] Admin: countries
- [x] Admin: users and roles
- [x] Admin: audit log
- [x] Admin: settings
- [x] `npm run simulate` plays a full commuting day through the API

## 12. Mobile app
- [x] App: tokens, fonts, RTL restart, icons, splash
- [x] App: API client, SecureStore, persisted cache
- [x] App: onboarding
- [x] App: guest tracking
- [x] App: sign up and OTP
- [x] App: role interchange
- [x] App: notifications inbox with quiet hours
- [x] App: support chat
- [x] App: reporting and blocking
- [x] App: profile, language, theme, legal
- [x] App: account deletion
- [x] App commuter: add trip by drawing the line
- [x] App commuter: weekly timetable
- [x] App commuter: matches and offer detail with ticket punch
- [x] App commuter: work modes and mix rules
- [x] App commuter: seal photo and scan
- [x] App commuter: carry screen
- [x] App commuter: handover, relay and failed handover
- [x] App commuter: cash, earnings, payouts
- [x] App commuter: trust level
- [x] App commuter: safety centre
- [x] App commuter: verification capture
- [x] App commuter: weekly map
- [x] App: offline queue with idempotency and visible state
- [x] App: two-phone handover line
- [x] App company: new shipment
- [x] App company: shipments and live status
- [x] App company: my network
- [x] App company: COD wallet, scan, alerts
- [x] App point: receive, shelf, hand over
- [x] App recipient: track, choose, code, confirm, report
- [x] App: app.config.ts and eas.json
- [x] App: store texts, privacy answers, review notes
- [x] App: store screenshots and feature graphic
- [x] App: expo-doctor, type check, tests, export both platforms, prebuild in a copy
- [x] App: Android APK and AAB build (built on GitHub Actions and checked with aapt2 and bundletool; the bundle was signed here; both were opened and walked through on an Android 14 emulator, not on a real phone)
- [~] App: iOS build (needs macOS or a signed-in EAS account; exact commands in HANDOVER.md)

## 13. SEO, GEO, speed
- [x] Metadata, canonical and hreflang on every page
- [x] Sitemap, robots, breadcrumbs, internal links
- [x] JSON-LD matching visible content
- [x] llms.txt and Markdown versions of key pages
- [x] Answer-first openings on key pages
- [x] Lighthouse mobile: Home
- [x] Lighthouse mobile: Brands
- [x] Lighthouse mobile: Pricing
- [x] Lighthouse mobile: article
- [x] Initial marketing JS at or below 200KB gzipped
- [x] Scroll scene frame rate, normal and 4x throttled

## 14. Quality gates
- [x] Type check, lint and production build: website
- [x] Type check and lint: mobile
- [x] Unit tests: all engines, DST, state machine, ledger
- [x] Integration tests: tenancy, roles, race, idempotency, OTP limits, trip privacy, refused parcel
- [x] E2E: company to payout, Arabic
- [x] E2E: company to payout, English
- [x] E2E: two-leg relay
- [x] E2E: failed handover and return
- [x] E2E: incident holds money
- [x] E2E: branded tracking page
- [x] E2E: trip draft into sign-up
- [x] E2E: contact form, theme, language, keyboard navigation
- [x] axe: no serious issues
- [x] No broken internal links
- [x] No missing translation keys
- [x] No horizontal overflow at 360px
- [x] No console errors or hydration warnings on any route
- [x] Screenshot review: marketing, 4 widths, 2 languages, 2 themes
- [x] Screenshot review: portals
- [x] Screenshot review: app screens
- [x] Security pass

## 15. Finish
- [x] Dockerfile and compose file (the standalone server was run here on real Postgres 17; the image itself was not built, no Docker on this machine)
- [x] .env.example files with every variable explained
- [x] HANDOVER.md, Arabic then English
- [x] Fresh clone works from HANDOVER.md alone
- [x] Final audit of the brief, repeated until nothing is added
- [x] Temporary files removed and no secrets committed

## Gaps found while writing the help pages
- [x] A commuter can back out of an accepted parcel from the web and the app
- [x] The web trip form sets room and weight
- [x] Negative trust events are written and every trust reason has a label
- [x] Reporting an unsafe parcel earns trust only after review
- [x] The recipient gets the link when the order is confirmed, in the right language
- [x] A wallet that cannot cover a shipment stops the confirmation
- [x] New companies can request seals without writing to support
- [x] Capacity answers use the asked day, whatever its distance
- [x] Private network priority, groups and fixed pay do what the screen says
- [x] A shop order that needs attention says why
- [x] A mistyped seal digit can be corrected before a report opens
- [x] Account deletion: small balances, company-only users on the web, records and recipient data kept only for a set time
- [x] FAQ and app copy match the code (pay timing, photos, ID retention)
- [x] Plan features and expiry are enforced

## Gaps found in the final audit
- [x] A company uploads its papers, encrypted, and support reads them before verifying it
- [x] Optional pickup address: encrypted, shown only to the assigned commuter between sealing and pickup

## Gaps reported by the app build
- [x] Reporting an incident and recording a failed handover are safe to retry (one record per key)
- [x] Offers carry the company and the point names, so a company can be blocked before accepting
- [x] GET for blocked companies, used by the app
- [x] Notification preferences for everyone, not only commuters
- [x] Offer reasons are written in hours and days, never "2,001 minutes"
- [x] Web commuter portal: leave the parcel with the shop on the last leg
- [x] App-link files under /.well-known, filled from settings
- [x] App page shows the final app screens in the right language
- [x] Web portals have a notifications inbox
- [x] A finished shipment can be rated from the web
- [x] Optional commuter photo: shown to the company carrying with them, only if they agree
- [x] Testimonials added in admin appear on the site, and nothing shows without them
- [x] Sign-in, tracking and offline pages are part of the automatic page check
- [x] Changing the name in brand.ts changes it everywhere, proved by building with another name

## Inner pages and notices
- [x] Every inner page has its own scenes, drawn for its subject, with a still version for reduced motion
- [x] Inner pages looked at on desktop and phone; a sample also in dark, without motion, and in English at 360 px
- [x] Notices on Android go straight through Firebase; `npm run firebase -- <folder>` checks and installs the two files
- [~] A real notice on a real phone: impossible here until the owner creates the Firebase project with their own Google account (HANDOVER.md section 6)
