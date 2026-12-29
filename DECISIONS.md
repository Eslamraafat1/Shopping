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

- Payouts, identity review and transit data have one driver each on purpose: finance pays and marks payouts by hand, a person reviews identity, and routes come from our own lines and points. A paid provider can be added behind the same functions.
- Provider facts not confirmed against the live service: the Paymob API base address (overridable), Tap's full status list, Resend and Twilio request formats (written from their well-known APIs), and the Shopify order sample. All were tested only against the local mock.
- Live updates carry only "something changed". The page then asks the API again, so permissions are checked in one place. A database trigger announces changes, so it works the same on PGlite and Postgres.
- The site and the portals have separate root layouts. Static marketing pages use a policy that allows inline scripts; portals use a per-request nonce.
- "Mine first" companies: only approved people are asked until the company's own waiting time ends, then the open network is asked as well.
- Someone on call is matched from the nearest public point, never from an exact position, and sees their whole journey as added time.
- The recipient sees their handover code only after giving the last four digits of the phone the parcel was sent to (five tries an hour).

## Text in the interface
- Every string is an Arabic/English pair side by side in the component (`t('عربي','English')`, from `src/lib/t.ts` on the client and `src/lib/pair.ts` on the server), with shared words in `src/lib/labels.ts`. next-intl still does routing and locale. A pair cannot miss a language: the type needs both, and a test looks for empty or copied ones.
- Long reading (articles, help, legal) is MDX in `src/content`. The short direct answers on key pages are in `src/content/answers.ts` and also feed the Markdown copies and `llms.txt`.

## Simulation and imagery
- `npm run simulate` plays the day through the API pipeline in one process with a simulated clock, on its own database (memory, or `.data-sim` with `--save`). It never touches the owner's data.
- Images are clay miniatures: figures are sculpted as distance fields and meshed, sets are built from tiles, enamel and card, and light is accumulated over many passes (soft sun, sky and lens blur). Everything is in `website/scripts/studio`.

## Website
- Scroll scenes are CSS sticky sections. One small script writes the progress to `--p`; the scene itself is CSS or canvas. GSAP, Anime.js, Motion and Three each do one kind of work and load only when their scene is near.
- Movement can be switched off by the device or by the visitor. The choice is made before the first paint (`data-motion`), and every scene has a drawn still version.
- The weave simulation uses round numbers chosen for the picture and says "Simulation" on the page. Nothing on the site presents an invented figure as a result.
- The same-day board says when a parcel must leave (`leavesBy`). After the last departure it shows the next day, never "available now".
- Share pictures are drawn in Chrome from the real fonts (`npm run og`), so Arabic letters join; the text shrinks until it fits.
- The service worker keeps static files and one offline page. It never stores portals, tracking pages, shared links or API answers.
- Animation code is loaded after the page on Pricing, Points and Earnings, which took them from 218 KB to 189 KB of JavaScript. `npm run build` fails when any page passes 200 KB.
- A forgotten password is changed with an emailed link: half an hour, one use, at most three an hour for one account, the same answer for unknown addresses, and every device is signed out.
- The "answer first" block is not on the home page, where the first screen already answers in one sentence.

## Mobile app
- The line map is drawn by the app itself (Skia), so there is no map key and no map bill.
- Only the server checks codes. A refused step is dropped while the person is there to see it; steps made with no signal wait in a visible queue and are sent once.
- Changing between Arabic and English restarts the app's JavaScript to turn the layout around.
- Topping up a wallet and importing order lists stay on the website. iPhone only, no iPad layout.
- Store pictures come from the app's web build with demo data. Take them again on real phones before release.

## Running it
- Docker is not installed here, so the image was not built. The standalone server inside it was built and started by hand.
- `npm run setup` writes a `.env.local` with one random secret for the timed jobs on a developer's machine. It never overwrites a file.

## Final audit additions
- A company is verified the first time only after it has uploaded a commercial register or its owner's ID. Papers are encrypted, each view is logged, and they are deleted after 90 days; reopening a suspended company does not need them again.
- A pickup address is optional and set on the website. Commuters collect at public points unless they agree to addresses, and one who has not agreed is never offered such a parcel (nor any leg of its relay). The address opens to the first carrier from sealing until pickup, and cannot be removed while someone may be on the way.
- A commuter's photo is optional and separate from the verification photo. Adding it is the consent. Only the company whose parcel they have sees it; the buyer does not, because the tracking page needs no login.
- Notices are sent for what the screens promise: a parcel accepted, sealed, arrived at the shop, not received, a new time, a return, a verified company. A company has one unread notice of a kind at a time. The words are shared by the web inbox, the app and the push.
- Numbers in Arabic are written with Arabic digits by our own formatter, so server, browser and phone always print the same characters.
- The caller's address is read from proxy headers only for the number of proxies in `TRUSTED_PROXIES`.
- On the home page the trust level tables change with a short timed wipe, not with the scroll, so none is ever caught half drawn.
- Tests run on PGlite and, with `TEST_DATABASE_URL`, on a real Postgres.
- Android notifications go straight to Firebase, so no Expo account is needed; iPhone still uses Expo.
- `JOBS_AFTER_REQUESTS=1` runs due jobs after a request has been answered, because the free Vercel plan has no every-minute schedule.
- Inner pages: every page has its own opening, at least one scene in place of a list or table, and one of six endings. Shared code is in `website/src/components/scenes`, styles in `website/src/app/scenes.css`; all of it is complete and still without motion.
