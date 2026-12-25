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
