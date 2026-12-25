# Belmarra

Read `BRIEF.md`, `PROGRESS.md` and `DECISIONS.md` first, then continue from the first unticked item in `PROGRESS.md`. Do not stop while buildable work remains.

- Tick an item only after running it and looking at it, and tick it immediately.
- Caches live on `D:\belmarra-cache` (drive C: is nearly full). Run `source scripts/env.sh` before npm, Playwright, Gradle or Expo commands.
- The machine has 8 GB of RAM: never overlap two heavy jobs (build, browser run, Metro).
- Do not touch other project folders or stop processes you did not start. Never push.
- The API contract lives in `website/src/contract` and is mirrored to `mobile-app/src/contract`.
