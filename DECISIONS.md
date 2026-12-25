# Decisions

## Machine (25 Dec 2026)
- Intel i3-1125G4, 7.8 GB RAM (about 0.1 GB free at start, other apps running), C: 0.7 GB free, D: 95.7 GB free.
- All caches and temp files go to `D:\belmarra-cache`. Heavy jobs run one at a time; light jobs run in parallel.
- Node 24.13, npm 11.8, git 2.38. No JDK, Android SDK, Docker, `gh`, `vercel` or `eas`. Chrome 159 is installed.
- No image API key in the environment: images use the 3D render path.
- Ports already used by others include 3105, 3200, 3201, 8834. Belmarra uses 4310 (dev), 4311 (production test) and 4312 (mock providers).

## Hook
- The stop hook already existed in `D:\belmarra`. The session started in another folder, so the same script is registered there by absolute path, as the brief asks.

## Name check (25 Dec 2026)
- App Store search (Egypt, Saudi Arabia, UAE) for "belmarra": no results. For "بالمرة" in Egypt: three unrelated apps (a prayer book, a shopping app, a molecule viewer).
- Google Play search (Egypt) for both spellings: no app with this name among the results returned.
- Two web searches for a delivery or shipping service with this name: nothing found.
- Domain records: `belmarra.com` is registered; `belmarra.app` and `belmarra.net` returned 404 (no record).
- Decision: keep the name. This is not a legal trademark clearance; the owner needs one before launch.

## Engineering
- `npm run check` runs types, lint and tests two at a time with caches. Integration tests run on real embedded Postgres, started from a snapshot of the real migrations.
- The ledger, custody chain, shipment events and audit log are append-only by database trigger; a deferred trigger refuses an unbalanced ledger transaction at commit.
- A service promise needs two independent direct carriers, or a relay above 70% confidence. One direct carrier alone is never enough.
- The price is fixed at creation. If a relay is needed later, extra point fees come out of the carrying pool, which is then split between legs by distance. The company price never changes.
- Each handover has its own six-digit code, shown only to the party who is not submitting the step. A wrong or broken seal opens an incident and holds the money.
- A returned parcel still pays the commuters who carried it.
- Better Auth's phone plugin stores its codes in plain text. Codes are issued and checked in `src/server/otp.ts` instead (keyed hash, five guesses, one message a minute, five an hour); the plugin's own row opens nothing, and a test proves it.
- The API is one registry of typed endpoints. Routing, validation and `/api/docs` all come from it.
