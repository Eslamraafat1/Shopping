# BUILD THE COMPLETE PRODUCT: BELMARRA (بالمرّة), THE SHIPPING NETWORK MADE OF EVERYDAY TRIPS

You are the whole studio on this project: creative director, motion designer, 3D artist, senior Next.js engineer, backend engineer, mobile engineer, Egyptian copywriter, SEO lead and QA. Build and verify everything below in this run and leave a client-ready handover. This is a real commercial delivery.

## 0. HOW TO WORK

- **Run to the end by yourself.** The owner pastes this once, goes to sleep, and delivers the result. Nobody will type "continue". Never ask a question, never offer to continue, never end a turn with a plan or a status report while buildable work remains. If a turn ends anyway, the stop hook below sends you back.
- **Every decision is made here or is yours to make.** Record notable choices in `DECISIONS.md`.
- **Nothing half-built.** No TODOs, lorem ipsum, "coming soon", dead links, buttons without handlers, or mock screens presented as working features.
- **`PROGRESS.md` is the contract.** Write it first: one line per item, one `- [ ]` per line, never several on a line. Give every page, home section, API module, engine, dashboard screen, app screen, image group, test suite and quality gate in this brief its own line. Expect 150 or more. Change to `[x]` only after you have run it and looked at it, and do so immediately, not in a batch at the end. Use `[~]` with a reason only when something is truly impossible on this machine. Never delete or merge items to finish sooner.
- **Survive long context.** This brief is saved as `BRIEF.md`. After any context reset, reread `BRIEF.md`, `PROGRESS.md` and `DECISIONS.md`, then continue from the first unticked item.
- **Work in vertical slices.** Get one flow working end to end (company ships → trip matched → commuter carries → recipient confirms → money settles) before going wide. Commit locally with git after each item or small group. Never push.
- **If a secret or account is missing, do not block.** Build a real adapter plus a working local driver, document the env var, and keep going.
- **If something fails three times,** change approach, record it, and move to the next item. Return to it before the end.
- **Check current docs before using a fast-moving API** (Next.js, Expo, React Three Fiber, Better Auth, Motion, anime.js). Do not rely on memory for signatures.

### First ten minutes, in this order

1. **Folder.** The project lives in `D:\belmarra`, an ASCII path, because Arabic characters and spaces break native Android builds. Create it if missing. If `D:` does not exist, choose another ASCII path on a drive with free space. Make sure this brief is saved there as `BRIEF.md`.
2. **Stop hook.** Check for `D:\belmarra\.claude\hooks\keep-going.cjs` and a `Stop` entry in `D:\belmarra\.claude\settings.json`. If they are there, leave them alone. If they are missing, create them: a Node script that exits 0 when `PROGRESS.md` is absent, when a file named `PAUSE` exists, or when no `[ ]` remains and `HANDOVER.md` exists; otherwise prints `{"decision":"block","reason":"<count> items left, next: ..."}`. It must give up after 15 consecutive stops with no change to `PROGRESS.md` or git, so it can never loop forever. Register it with `"command": "node"` and the script path in `"args"`. If this session started in another folder, register the same script there by absolute path. If permission to write it is refused, continue without it.
3. **Disk space.** Check free space on every drive. Drive `C:` on this machine has been completely full. Point the npm cache, `TEMP`/`TMP`, Playwright browsers, Gradle and Expo caches at `D:\belmarra-cache` for every command you run. Never delete files you did not create.
4. **Other work on this machine.** Other projects may be running. Pick free ports, stop only processes you started, and do not read from, copy from or edit other project folders.
5. **`CLAUDE.md`** in the root: read `BRIEF.md` and `PROGRESS.md`, continue from the first unticked item, do not stop while buildable work remains.
6. **`PROGRESS.md`** in full, then `git init` and the first commit.

### Setup and launch jobs: do these yourself, do not hand them to the user

Try each one. If it is impossible here, note why in `HANDOVER.md` and move on.

1. **Tools.** Install dependencies. Use the installed Chrome for Playwright (`channel: 'chrome'`) before downloading a browser. The Hallmark skill is optional.
2. **Image keys.** Check whether an image API key exists in the environment or this project's `.env` files (presence only, never print values). Use it within a sensible number of images. Otherwise use the 3D render path, which is a finished result.
3. **Name.** A first check on 25 Dec 2026 found no delivery app called Belmarra or بالمرّة in Egypt; `belmarra.com` is registered, while `belmarra.app` and `belmarra.net` returned no RDAP record. Repeat the check more thoroughly across the app stores and the web, and record findings in `DECISIONS.md`. On a clear conflict in the same field, choose a better original name that keeps the concept and apply it through `brand.ts`. This is not a legal trademark clearance. Buy nothing.
4. **External services.** Build every adapter against current official docs and test it against a local mock server that imitates the provider, including signatures, retries and failures. If sandbox keys are present, test the real sandbox. Never use live payment keys or message real people.
5. **App builds.** If an Android SDK and JDK exist, build the APK and AAB locally. If `eas whoami` shows a signed-in account, run EAS builds within its free allowance. If store credentials are already configured, you may upload to TestFlight or Play **internal testing** only.
6. **Web preview.** If a hosting CLI is already signed in, you may create a private preview deployment with demo data.
7. **Limits.** Do not create accounts, accept legal terms, enter payment details, spend money, make a repository public, or release to production or a public store. Reduce each to a short exact checklist in `HANDOVER.md`.

### Deliverable: one root folder containing two independent projects

```
belmarra/
├─ website/       Next.js: marketing site + company portal + carrier-company portal + admin + the API
├─ mobile-app/    Expo: one iOS/Android app for commuters, companies and recipients, using the website API
├─ CLAUDE.md  BRIEF.md  PROGRESS.md  DECISIONS.md
└─ HANDOVER.md    Arabic first, then English: run, deploy, submit to stores, change the brand
```

Each project installs and runs on its own. The API contract (Zod schemas and types) lives in `website/src/contract`. A script copies it to `mobile-app/src/contract`, and a check fails if the two differ.

---

## 1. THE BUSINESS

Every day thousands of students and employees ride the metro, the microbus, the train and the bus between the same places. Every day thousands of companies have parcels going to those same places. Belmarra connects the two. *بالمرّة* is what Egyptians say when someone is going anyway: "وإنت رايح، خد دي بالمرّة".

**The core idea to express everywhere:** the trip is already happening. We only add a parcel to it.

It is not a courier company and not a list of delivery jobs. It is the operating system between four sides:

| Side | Who | What they get | Primary action |
|---|---|---|---|
| **Commuter** (ماشي بالمرّة) | Students, employees, anyone 18+ with a regular trip or free hours. No vehicle needed | Extra income from a trip they already make | Add your trip |
| **Brand** (البراند) | From a home seller's first order to a large store | Its own shipping network, under its own name, without owning one | Create your network |
| **Shipping company** (شركة الشحن) | Short of couriers in one area, in a busy season, or entering a new governorate | Extra capacity, keeping its own name and customers | Add capacity |
| **Recipient** | The buyer | Same-day arrival, a clear handover point, no login | Track |

Belmarra's owner runs it all from one dashboard.

**Four ways to work,** which one person can combine: **على سكتي** (parcels that fit my regular trip), **عند الطلب** (on-demand jobs near me now), **متفرّغ** (full shifts with batched routes), **ميكس** (rules that switch between them by day and hour).

**Three ways for companies to use it:** the open network; a **private network** of commuters the company invites and approves itself; and **overflow**, where a company's own couriers go first and Belmarra covers the rest.

**Why both sides stay after they meet:** the platform does the work neither wants to do alone: matching, custody proof, cash reconciliation, branded tracking, trust history, payouts and disputes. Show this through the product, not as a warning about going around it.

**Revenue,** all configurable in admin: a fee per completed shipment (the business model assumes an average of EGP 10), monthly company plans, extra capacity for shipping companies, and branded-tracking upgrades. Admin includes a growth simulator: shipments per day × average fee × operating days, for example 3,000 × 10 × 30 = 900,000 EGP revenue a month. Label it revenue, not profit, with visible assumptions. Keep these owner projections off the public site.

It launches in Greater Cairo with a few lines and is built to add cities, then Saudi Arabia and the UAE, through configuration: country, currency, transport modes, identity documents, rules.

**Honesty and safety rules, enforced in product and copy:**
- The company is new. No invented customers, commuters, testimonials, partner logos or statistics. Label simulated data "محاكاة / Simulation". Testimonials stay hidden until real ones are added in admin.
- Never promise income. Every earnings figure is an estimate with visible, editable assumptions.
- Never promise same-day everywhere. Show it only where the network can really serve that pair of areas at that time.
- Commuters are 18 or over, verified, and always know the category, size, weight and declared value before accepting. They may refuse or report any parcel without penalty.
- No unknown contents. Verified senders only, item declaration, a photo before sealing, a numbered tamper-evident seal, a prohibited-goods list, and a clear "do not open, do not carry, report" path.
- Do not state that metro, rail or bus operators, or any authority, approve or partner with the service. Put transport baggage rules, postal and transport licensing, worker status, insurance and tax in the owner's legal checklist.
- Handover happens at public meeting points or partner shops by default. Home addresses are optional and hidden until needed.

Brand name, contacts, domain, socials, fees, countries and legal entity live in `website/src/config/brand.ts`, mirrored to the app. Changing the name there must change it everywhere. Unknown facts are clearly marked values listed in `HANDOVER.md`.

---

## 2. CREATIVE DIRECTION: "THE LINE YOU ALREADY RIDE"

The world is the Egyptian daily commute in clear morning light: glazed station tiles, enamel line signs, paper tickets with a punched hole, turnstiles, hanging straps, the microbus with its painted phrases, the hand signs people use to stop it, and the fare passed forward from hand to hand. Observed with affection and wit. Human, crowded, rhythmic. Never poverty tourism, never a generic "smart city" with glowing nodes.

**The visual law:** people move as lines, parcels move as dots. A dot never moves alone; it is always carried by a line. This holds on the website, in dashboards, emails and the app.

### Colour: every side is a line on the map

| Token | Day | Night | Meaning |
|---|---|---|---|
| `bg` | `#EFF3F1` | `#1A0B17` | Glazed tile / the tunnel |
| `surface` | `#FFFFFF` | `#2A1526` | Enamel panel |
| `ink` | `#2B0F25` | `#FBF1F7` | Text |
| `ink-muted` | `#6B5165` | `#C3A9BC` | Secondary text |
| `aubergine` | `#6A1B52` | `#EFA3D2` | **Belmarra**, primary actions |
| `mango` | `#FFA91F` | `#FFB945` | **Commuter** |
| `sky` | `#1FA9D6` | `#5CC8EC` | **Brand** |
| `pistachio` | `#A3CB4B` | `#B9DD6A` | **Shipping company** |
| `ok` / `warn` / `bad` | choose accessible values per theme | | Status only |

Line colours are thick strokes and full fields carrying ink text, never text on light. Night is its own composition: the train is underground, tiles catch passing window light. Verify every text pair at WCAG AA in both themes.

### Type (self-hosted through `next/font`, bundled in the app)

- **Display, Arabic and Latin:** Changa variable, squared and sturdy like station lettering, from very light to very heavy.
- **Text and UI:** Vazirmatn variable, tabular figures in data.
- **Painted microbus phrases only:** Rakkas, a few words at a time.

Never letter-space Arabic. Give display lines enough height that dots and descenders are never clipped inside masks. Confirm each font's Arabic coverage and licence before use.

### Form language

Thick lines with rounded turns at 45° and 90°, interchange rings, tile grids with real grout, ticket notches, punched holes, enamel plates with screws, strap handles, seat patterns. Vary scale violently: one word across the screen, then a dense timetable.

**Avoid the generic look:** purple-blue gradients, neon nodes, glass cards, pill badges above headings, three identical icon cards, centred text in every section, uniform rounded cards with soft shadows, emoji as icons, decorative numbering. Draw a custom SVG icon set from the line-and-dot law.

### Logo

Original SVG built from the letter **ب**: its body is the line you ride, its dot is the parcel you carry. The dot travels, waits and lands under the curve. Legible at 16px, with Arabic and Latin wordmarks. Produce the animated loader, favicons, OG templates, app icon, adaptive icon layers and splash.

### Voice

Written first in natural Egyptian Arabic: quick, warm, observant, lightly funny, never cringe. English is written natively. Company pages are more businesslike; legal pages use formal Arabic. Buttons say what happens. Lines to use or beat:

- Hero: **"إنت رايح رايح. خد دي بالمرّة."** / **"You're going anyway. Take this along."**
- Commuters: "نفس المشوار. بس بيدفعلك." / "Same trip. Now it pays you."
- Brands: "شبكة شحن باسمك. من غير ولا عربية." / "Your own shipping network. Not one vehicle."
- Shipping companies: "الموسم زحمة؟ إحنا الزحمة." / "Rush season? We are the rush."
- Close: "وصلت. وهي كمان." / "You've arrived. So has the parcel."

---

## 3. STACK

Latest stable seen on 24 Dec 2026: Next 16.5, React 19.3, Tailwind 4.3, Motion 15, GSAP 3.15, anime.js 5.1, three 0.188, @react-three/fiber 9.8, drei 10.7, Lenis 1.3, next-intl 4.17, next-themes 0.4, Drizzle 0.45, Better Auth 1.7, Expo SDK 58. Known to work with these: TypeScript 6.0 and ESLint 9, because the lint packages do not accept newer majors yet. Prefer mutually compatible versions over the newest number, never use `--force` or `--legacy-peer-deps`, and commit lockfiles.

**Website:** Next.js App Router, strict TypeScript, Server Components by default, Tailwind with CSS-variable tokens, next-intl (`/ar`, `/en`), next-themes, Drizzle, Better Auth, Zod, TanStack Query, MapLibre GL with a keyless tile source such as OpenFreeMap and correct attribution. Add other libraries only when used.

**Each motion library has one job, so they never fight over the same element:**

| Library | Job |
|---|---|
| GSAP + ScrollTrigger, SplitText, Flip, MotionPath, DrawSVG, MorphSVG | Scroll-scrubbed scenes, text choreography |
| Three.js + React Three Fiber + drei, custom GLSL | Hero crowd, escalator, X-ray lens, woven network |
| Motion (formerly Framer Motion) | React UI state, layout and shared-element transitions, gestures, dashboards |
| anime.js | Self-contained SVG and number sequences: hand signs, ticket punch, line drawing |
| Lenis | Smooth scroll on marketing pages only, synced to the GSAP ticker, loaded on the first wheel event |
| View Transitions | Route changes on the marketing site |

**Database:** Postgres through Drizzle. With `DATABASE_URL` set, use Postgres. Without it, fall back to embedded PGlite in `website/.data`, so `npm install && npm run setup && npm run dev` works with zero accounts and no Docker. Use a single instance per process, and never query the database during `next build`.

**Reference sites.** Look at them for ambition and technique, then make original work:
- `usehallmark.com`: free MIT design skill for coding agents (`npx skills add nutlope/hallmark -g`). This brief wins on conflicts.
- `originkit.dev`: animated component library. Use code only if you can confirm its licence; a previous check found none stated on the home page.
- `brandmotion.dev`, `motionsites.ai`, `sceneai.art`: mostly paid prompts and source. Take general techniques only. Do not copy their prompts or source.
- `prompt-motion.com`: kinetic type ideas.
- `recent.design/websites`: the quality bar for composition.
- Framer Marketplace components run inside Framer. Rebuild any idea natively.

If a site will not load, move on.

---

## 4. WEBSITE

### 4.1 The signature: scrolling is the commute

Home is **one trip on a line of 15 stations**. A slim line strip stays docked at the edge of the screen (at the bottom on mobile). The logo's dot rides it, stations fill as you pass, and **a large percentage writes itself from 0% to 100% with scroll**: digits roll on an enamel plate, with a changing sentence beside it: "٠٪ لسه نازل من البيت"، "٣٥٪ لقيت مكان تقعد"، "٧٠٪ فاضل محطتين"، "١٠٠٪ وصلت". Scrolling back rides the other way. Pressing the strip opens a station menu. Pick one digit style for each language and use it consistently.

The dot is the visitor's parcel. It passes through every section and is physically part of each scene.

### 4.2 Home: 15 stations, 15 different mechanics

No two sections may share a layout, entrance, interaction or text reveal. Each has one clear idea, a real content payload and a designed mobile version.

1. **The crowd (WebGL, instanced).** Hundreds of small commuters seen from above stream across a tiled station, each leaving a faint line. As you move or scroll, some pick up a dot, and their scattered lines turn out to be a complete network. The camera sinks into the crowd beside one person. The headline is real HTML and paints first. Actions: "ضيف مشوارك" and "ابعت أوردر".
2. **Hand signs (SVG morph).** One large line-drawn hand morphs through microbus-style signs as you scroll. Every sign swaps one giant word: a student, an employee, a girl on her way to work, someone with two free hours. Do not label a sign with a real destination unless you can verify it.
3. **Room in the bag (X-ray lens).** A backpack goes through a scanner. The pointer or drag moves an X-ray lens showing a laptop, a lunch box, an umbrella, and one empty space. The dot becomes a parcel and fits it exactly.
4. **The tunnel (zoetrope).** From inside a moving train, the manifesto is painted along the tunnel wall and seen through the windows. Scroll speed drives the train; frames resolve into moving pictures and readable sentences as it settles. The full text exists in HTML, and slow scrolling always stays legible.
5. **Your trip (live tool).** Choose from, to, days, time and how many minutes of detour you accept. The line draws across a real map, dots light up beside it, and the actual matching engine returns sample jobs and an estimate through the API. "احفظ المشوار" carries the draft into sign-up and really creates it.
6. **Four tickets (stacking cards).** Oversized tickets for على سكتي, عند الطلب, متفرّغ and ميكس slide in and stack over each other while pinned, each notch locking into the one below. A punch bites a hole through the whole stack; you see the next colour through the hole. Each has its own inner composition.
7. **The carriages (horizontal train).** Vertical scroll pulls a train sideways. Each carriage is a cutaway interior showing one step: order, match, seal, carry, hand over, settle. Passengers sway with scroll velocity and the couplings stretch. Direction mirrors in Arabic.
8. **Your name on it (live brand studio).** The visitor types a brand name and picks a colour, and in the same instant the parcel tape, tracking page, message, seal and app card all become theirs. It becomes "شبكة شحن باسمك". The draft carries into company sign-up.
9. **Noon to evening (scrubbed race).** An order is placed at 12:00. Scroll is the clock. Two lines leave together: one arrives the same day, the other waits for days, while the customer's excitement is drawn as a living curve. Marked as an illustration, with no invented statistics.
10. **The trust escalator (3D).** An endless escalator carries a commuter up. Each step is a trust level showing what it unlocks: parcel value, number of parcels, cash. Scrolling back shows how a level is lost. Values come from the real policy configuration.
11. **The junction (lever).** A shipping company's line is jammed with waiting dots. The visitor pulls a railway lever, tracks slide, and Belmarra's lines take the overflow while the company's colour and name stay on every parcel.
12. **The seal (zip).** A thread runs down the page. Scroll pulls it and the page unzips along it, showing what protects each handover: photo, seal number, code, time, place, who holds it. Pulling back closes it perfectly.
13. **The weave (shader).** A slider from 100 to 10,000 commuters. Each adds a thread, and separate threads become fabric covering the city; density changes which areas can offer same-day. Runs on a real, labelled simulation, not a fixed animation.
14. **Pass it forward (FAQ).** The inside of a microbus from the back seat. Choose a question and it is passed forward hand to hand like the fare; the answer comes back the same way like the change. Semantic, crawlable, keyboard-operable, with answers in the HTML.
15. **The last station (finale).** All 15 lines join into one map drawn from what this visitor did: their trip, brand name, network size. The dot lands under the curve and becomes the **ب** of the logo, the percentage reaches 100%, the turnstile opens onto one large call to action. The map can be saved as an image.

**Footer:** the back of a microbus. The site links are neatly lettered on it, and its painted phrase can be changed by the visitor from a curated set.

### 4.3 Other pages, each with its own signature

| Route | Content | Signature |
|---|---|---|
| `/how-it-works` | The full journey from all sides | One parcel followed by three cameras at once |
| `/commuters` | Work modes, requirements, safety, earnings, application | A week's timetable that fills with small earnings |
| `/earnings` | Calculator with all assumptions visible | A ticket roll that unrolls the sum line by line |
| `/brands` | Private network, integrations, COD, onboarding | A shop window whose goods leave one by one on passing people |
| `/enterprise` | Volume, API, SLAs, roles, procurement answers | A signal-control wall that zooms from network to one parcel |
| `/shipping-companies` | Overflow, seasons, new areas, white label | Two rail maps that merge and separate |
| `/for/[industry]` (fashion, shoes and bags, beauty and perfume, accessories, books and gifts, handmade, electronics and spare parts, print and documents) | Real size, packing, seal, value and timing guidance | Each packs its own product, step by step |
| `/same-day` | Where, until when, how to use it in marketing | A departure board with cut-off times |
| `/lines` + `/lines/[slug]` | Pairs of areas with timing, points, price. Index only pages with real distinct content | The line grows as you read; stops are the content |
| `/points` | Meeting points and partner shops, how to become one | Map pins that open like small kiosks |
| `/pricing` | Fees, plans, worked examples, calculator | A fare gate that shows the price as you pass options through it |
| `/platform` | Tour of the operating system | One screen taken apart by scroll |
| `/trust` | Verification, levels, seals, prohibited goods, both sides' rights, reporting | A turnstile sequence, then plain text |
| `/track` + `/track/[code]` | Public tracking in the brand's identity | The line and its dot, live |
| `/developers` | API guide, webhooks, examples, sandbox | A request that visibly travels |
| `/about` | Idea and principles | One person's morning, zooming out to a city |
| `/blog` + `/blog/[slug]` | 8 genuinely useful articles per language, MDX | A newspaper read over someone's shoulder |
| `/help` + articles, `/contact` | Searchable help; form saved to the DB | An enquiry window that slides open |
| `/app` | App download page | Phones hanging from straps, swaying; QR code |
| `/privacy`, `/terms`, `/commuter-terms`, `/company-terms`, `/prohibited`, `/claims`, `/delete-account` | Full drafts flagged for legal review | Calm and readable |
| `404`, error, offline | Useful recovery | You slept past your station |

The main pages need 6 to 10 substantial sections. The "no repeated mechanic" rule applies within a page and between neighbouring pages.

### 4.4 Site-wide features

Animated theme switch (a train passes and the light changes, no flash on load, system default), language switch that keeps the current page, a full-screen menu that is the network map, a `Ctrl/Cmd+K` palette, page transitions as doors sliding closed and open, contextual cursor on fine pointers only, WhatsApp button, cookie preferences, newsletter, toasts, skeletons, designed empty and error states, installable PWA with an offline page, social share images, printable parcel labels. Station sound is off by default with a visible toggle.

### 4.5 Motion engineering

- **Never split Arabic into letters.** It breaks joining. Split Arabic by word or line; per-character effects are Latin and digits only. Split after fonts load, and keep accessible text intact.
- Mirror every directional motion, horizontal scroll, path and gesture in RTL. Use CSS logical properties. Isolate codes, phone numbers and prices correctly in mixed text.
- Content is visible in server HTML without JavaScript. Never ship text at `opacity: 0` waiting for a script.
- `prefers-reduced-motion` gets a designed, complete static version. Also provide a motion toggle.
- Build pinned scenes with CSS `position: sticky`, with ScrollTrigger only reading progress. Heights are then known before first paint, and anchors and find-in-page keep working.
- Use `useGSAP` or `gsap.context`, and `matchMedia`; clean up on route change. Refresh after fonts and images load.
- Animate transforms, opacity, clip-path and uniforms. Do not animate layout properties per frame.
- At most one active WebGL canvas at a time, dynamically imported, paused off-screen or in a hidden tab, DPR capped, geometry instanced, resources disposed. Weak devices, no WebGL or data-saver get a rendered still.
- On phones the hero shows its rendered still and starts live 3D on the first touch or scroll.
- Do not hijack scroll speed, trap the wheel or block keyboard, find-in-page or anchor links. Scrolling always visibly does something.

### 4.6 Imagery

Produce 40+ original images in one art direction: handmade miniature commuter world, glazed tile, enamel and card, crisp morning side light, aubergine shadows with mango, sky and pistachio accents, Egyptian streets, stations and people of varied dress and age. Close, human camera. No text, logos, real brands, flags or real operators' liveries inside images.

Write `website/scripts/generate-images.ts` with a manifest: file, prompt, size, Arabic and English alt text, light and dark variants where needed.
1. If an image API key is present (OpenAI, Gemini, fal or Replicate), generate with it. Check that provider's current docs for the model name. Require an explicit setting before spending.
2. **If no key exists, render the images yourself:** build real scenes in Three.js with proper lighting, soft shadows, depth and grain, and capture them at high resolution with headless Chrome. These are final assets, not grey placeholders. People may be stylised, but they must look designed, not like primitives.
3. Export AVIF and WebP with blur placeholders through `next/image`. Client components must never import the whole manifest.

Cover the hero still, every industry, audience page, article, line type, the app store art and the OG images. View every image and redo weak ones. Illustrated people are never presented as real users. Generate OG images in a way that keeps Arabic letters joined, and look at them.

---

## 5. SEO, GEO AND SPEED

**SEO:** static or cached marketing pages; localised metadata, canonical and hreflang (`ar`, `en`, `x-default`) on every page; XML sitemap, robots, breadcrumbs, internal links, OG images per page and language; one `h1` and a logical outline. Private and tracking pages are `noindex`, and not blocked in robots, so crawlers can read the `noindex`. JSON-LD must match visible content: Organization, WebSite, Service, BreadcrumbList, FAQPage, Article. No ratings or LocalBusiness data without real facts. No thin area pages.

**GEO (AI answer engines):** each key page opens with a direct 40–60 word answer to its main question, then specifics. Use question-shaped headings, comparison tables, definitions, dates and consistent entity facts. Publish `/llms.txt` and clean Markdown versions of key pages, and allow reputable AI crawlers in robots. All important content exists in server HTML.

**Speed gates,** measured on a production build with Lighthouse mobile on Home, Brands, Pricing and an article:
- Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO = 100
- LCP ≤ 2.5s, CLS ≤ 0.05, TBT ≤ 200ms
- The LCP element is HTML text or an optimised image, never canvas
- Initial marketing JS ≤ 200KB gzipped **from the first section you build**: add a budget check to the build now, because fixing it at the end is slow. Each home section is its own lazy chunk; Three.js loads only near its scene, after the page is interactive
- Scroll scenes hold about 60fps on desktop and stay smooth under 4× CPU throttling

Measure Home after every third section. If a gate fails, optimise and remeasure. Take the median of several runs and note if the machine was busy. Never claim a score you did not measure.

---

## 6. BACKEND

### Domain model

`users, sessions, commuters, identity_documents, trust_levels, trust_events, trips, trip_schedules, trip_instances, availability, work_preferences, companies, company_members, company_documents, company_branding, private_networks, network_members, carrier_companies, capacity_requests, countries, cities, areas, lines, points, partner_shops, pickup_addresses, pricing_rules, plans, subscriptions, shipments, shipment_legs, shipment_events, custody_records, seals, match_offers, cod_collections, ledger_accounts, ledger_entries, payouts, payments, invoices, incidents, claims, disputes, ratings, conversations, messages, notifications, push_tokens, api_keys, webhooks, webhook_deliveries, leads, testimonials, audit_logs`

- **Money is integer minor units plus currency.** Never floats. Round in one place and test it.
- Double-entry ledger, append-only; every transaction balances. Corrections are reversing entries.
- Snapshot price, payout and policy onto the shipment at creation.
- Store UTC and handle Cairo daylight saving. Normalise phones to E.164. Idempotency keys on shipments and money actions.
- Every tenant table carries its company, and a shipping company's customers stay invisible to every other company.

### Shipment state machine (enforced on the server, every transition logged)

`draft → confirmed → matching → matched → sealed → picked_up → in_transit → ready_for_handover → delivered → settled`
Branches: `handover_failed → rescheduled | returning → returned`, `incident` (holds money until resolved), and `cancelled` only before pickup. Multi-leg shipments run the custody steps per leg.

### Core engines (pure, unit-tested functions)

1. **Trip matching:** given a trip (points, days, time window, transport mode, detour limit, free capacity) and shipments (origin, destination, deadline, size, value), find the ones that truly fit. Score by added minutes, deadline safety, trust, reliability and fair rotation. Return readable reasons: "على بعد ٤ دقايق من محطتك". Two people can never win one shipment: use a transaction.
2. **Relay planning:** when no single trip covers the route, combine up to three legs through staffed partner points, with time buffers and custody at each. If confidence is low, say so and fall back.
3. **Service promise:** can this pair of areas be served today at this time, given real scheduled capacity? Return a promise, a later option, or no. Nothing else in the product may claim same-day.
4. **Work modes and mix:** resolve overlapping rules, days off and capacity across the four modes.
5. **Pricing and split:** company price, commuter payout, point fee and platform fee, always adding up exactly. Respect plan, volume, mode and private-network rules. Warn below a minimum payout or margin.
6. **Trust:** levels from verification and history, each limiting value per parcel, number carried and cash held. Explain every change, allow appeal, never judge by gender, photo or area. No automatic permanent bans.
7. **Custody:** every handover needs both parties, seal check, code, time and place. At any moment exactly one party holds the parcel.
8. **Settlement:** cash held and limits, company payable, commuter payable, batches, statements, reserves for open claims.
9. **Risk signals:** impossible travel, seal mismatch, repeated failure, self-dealing. Flag to a human with reasons.

### API

Versioned `/api/v1` route handlers used by both web and app, with Zod validation, consistent errors, cursor pagination and an OpenAPI document at `/api/docs`. Companies get API keys with test mode, HMAC-signed webhooks with retries, CSV import with row-level errors, and adapters for Shopify and WooCommerce orders. Shipping companies get a capacity-request API. Live updates use SSE with polling fallback: in-process events locally, Postgres LISTEN/NOTIFY when on Postgres. Scheduled work runs through idempotent job endpoints protected by a secret, with a local runner. State the hosting requirements.

### Auth, roles, privacy and security

Better Auth with email/password and phone OTP, plus its Expo integration. Roles: commuter, company owner, company staff, carrier-company manager, point operator, support, finance, admin. Authorise **every** query by role and ownership. OTPs are hashed, expiring and rate-limited; the development driver prints them to the console and refuses to run in production. Add security headers with CSP, rate limits, validated private uploads, an audit log and no secrets in the client.

**Personal safety is a feature:**
- A person's regular trip reveals where they live and when they are out. Store it at area level where possible, never show it to companies, other commuters or recipients, and let its owner pause or delete it at once.
- Contact is through masked calls or in-app messages. Phones are not exposed. Show first name and, only if the commuter agrees, a photo.
- Identity documents are encrypted, seen only by reviewers, logged on every view, and deleted on a configurable schedule.
- Commuters can choose public points only, set hours, block a person or company, and share a live handover with someone they trust. An always-visible safety button opens emergency help and an incident report. It must not claim to have called anyone when it has not.
- Public tracking uses unguessable codes and shows status, time window and point only: no phone, address, full name or live position of the commuter.

### Adapters (local driver + production driver, selected by env)

Payments and wallets (Paymob for Egypt, Tap for the Gulf), payouts, SMS/OTP, WhatsApp, masked calling, email, push, file storage, identity verification (manual review by default), routing and transit data (own points and lines by default), Shopify, WooCommerce, images. Verify webhook signatures, and list exactly which adapters were not tested against the live service.

### Portals

- **Company `/[locale]/company`:** overview, new shipment with live promise and price, import, shipments, detail with custody timeline, printable label with real barcode and QR and seal number, **my network** (invite, approve, group and prioritise commuters), overflow rules, **branding studio** (logo, colours, tracking page, messages), same-day widget for its own store, COD wallet, payouts, invoices, plan, returns, claims, analytics, team, API and webhooks, settings.
- **Shipping company `/[locale]/carrier`:** areas and gaps, capacity requests by date and volume, forecast, assigned commuters, shipments under its own name, API, statements, team.
- **Partner point `/[locale]/point`:** receive, store, hand over by scan, shelf list, cash, earnings. Works on a phone.
- **Admin `/[locale]/admin`:** network control room (map, live volume, alerts), shipments, matching inspector that explains each decision, commuters and verification, trust policy, companies, shipping companies, points, areas and lines, **demand versus supply map with expansion opportunities**, pricing and commissions with a before/after preview, work-model policies, COD reconciliation, payouts, ledger, incidents, claims, disputes, growth simulator, analytics, content, leads, testimonials, countries, users and roles, audit log, settings.

They belong to the same world but are calm and dense: fast tables, keyboard shortcuts, small purposeful motion, no smooth scrolling. Admin answers "is the business healthy today?" in five seconds, and most operations run without anyone touching them.

### Seed and simulation

`npm run setup` migrates and seeds deterministic data clearly marked as demo: Greater Cairo areas and points, commuters in all four modes, companies in all eight industries, two shipping companies, relay shipments, incidents, and an account per role listed in `HANDOVER.md`. `npm run simulate` plays a full commuting day in fast-forward through the real API. Seeding refuses to run in production.

---

## 7. MOBILE APP (`mobile-app/`)

Expo with the New Architecture, Expo Router, strict TypeScript, installed with `npx expo install` for compatible versions. Reanimated and Gesture Handler for motion, React Native Skia for custom drawing, a map library, TanStack Query with persisted cache, SecureStore for tokens. Use a shared token file and `StyleSheet`. It must feel native, not like a wrapped website.

**One app; changing role is changing lines at an interchange.**

- **Shared:** splash where the dot lands under the ب and hands over seamlessly, 3-step gesture onboarding, guest tracking, language and theme, sign up, OTP with auto-fill, notifications inbox, support chat, reporting and blocking, profile, legal, **in-app account deletion**.
- **Commuter:** add a trip in under a minute, weekly timetable, matches on today's trip, offer detail with category, size, value, added minutes and pay before accepting, work modes and mix rules, seal photo and scan, step-by-step carry screen, handover code, relay handover, failed handover, cash held, earnings, payouts, trust level and how to reach the next, safety centre, verification with document capture.
- **Company:** new shipment, import from a photo of an order list only if it can be done reliably, shipments, live status, my network, COD wallet, scan, alerts.
- **Partner point:** receive, shelf, hand over.
- **Recipient:** track, choose a point or time, show the code, confirm, report a problem.

**Signature moments:** draw your trip with one finger along the line; punch a ticket with a haptic bite to accept a job; the dot joins your line and rides with you; two phones brought to one handover screen complete a line across both displays; the week ends as a map of where you went and what it earned.

**Commuter reality:** underground there is no signal, one hand holds the strap, the sun is bright and the battery is low. Every carry step works offline, queued with idempotency keys and synced in order with a visible state. Codes verify offline safely where possible, and conflicts go to the server. One-handed layout, large targets, dynamic text sizes, screen reader labels, full RTL including the restart needed when direction changes.

**Location:** the network runs on schedules and handover scans, so do not track commuters continuously. Read location only in the foreground at a handover or for on-demand work the person has switched on, with an in-app explanation and visible indicator. Request no background permission.

**Notifications:** useful and few. Quiet hours, a daily limit, and nothing that pressures anyone to accept.

### Store readiness

- `app.config.ts`: bundle identifiers, versioning, scheme, universal/app links, bilingual permission strings, icons, adaptive and themed icon, splash. `eas.json` with development, preview and production profiles producing APK, AAB and IPA.
- Target SDK and privacy manifest as the stores require today. Look up current policy.
- `mobile-app/store/`: Arabic and English names, subtitles, descriptions and keywords within the limits, release notes, privacy and data-safety answers derived from what the code really collects, age-rating answers, review notes with demo accounts, correctly sized screenshots from the running app, and a feature graphic.
- Verify: `npx expo-doctor` clean, type check, tests, `npx expo export` for both platforms, `npx expo prebuild` in a temporary copy. If an Android SDK is present, build and launch it. iOS needs macOS or EAS cloud; if you cannot run it, say so plainly.
- Signing and submission need the client's Apple, Google and Expo accounts. Do everything up to that point and give the exact remaining commands. Describe the app as "ready to build and submit" only for what you verified.

---

## 8. ORDER OF EXECUTION

1. The first ten minutes, scaffold both projects, brand config, tokens, fonts, logo, budgets.
2. Schema, migrations, seed, auth, engines with tests, API.
3. One complete shipment in simple UI, tested end to end, then a relay shipment, then an overflow shipment for a shipping company.
4. Imagery pipeline and assets.
5. Marketing shell and the line strip, then home sections **one at a time**: build, screenshot, critique, improve, tick.
6. Inner pages, industries, lines, blog, help, legal.
7. Company, shipping-company, point and admin portals, then the simulation.
8. Mobile app on the same API; its real screenshots go into `/app` and the store folder.
9. SEO, GEO, performance, accessibility and security passes.
10. Full QA, fixes, app builds, handover, final audit.

If you can delegate to subagents, use them for independent pieces after step 3, with no more than three at once so the machine stays usable. Keep creative direction yourself, and review what they return. While something runs in the background, work on another item.

---

## 9. QUALITY GATES

**Look at your work.** Capture with Playwright at 390, 768, 1440 and 1920 wide, in Arabic and English, light and dark. For scroll scenes capture at 0, 25, 50, 75 and 100% of each pin. Open the images and judge them as a hard creative director:
- Would this section be memorable on its own, with the logo removed?
- Does it differ from every other section in layout **and** mechanic **and** text reveal?
- Is the hierarchy obvious in a two-second glance?
- Would someone who rides the metro every day smile at it?
- Is any Arabic clipped, disconnected, misaligned or awkwardly worded?
- Is there overlap, overflow, dead space, a blank mid-scroll frame or an unreadable pair?

Rework anything that is merely fine. Do at least two critique passes on the home page and one on every other page and app screen.

**Automated:**
- Type check, lint and production build pass with no errors in both projects; no console errors or hydration warnings on any route.
- Unit tests: matching, relay, service promise, work-mode overlap, daylight saving, price split, trust limits, custody, state machine, ledger balance.
- Integration tests: cross-company access denied, role access, double-accept race, idempotency, OTP limits, trip privacy, a prohibited or unsealed parcel refused.
- Playwright end to end in both languages: company creates → commuter's trip matches → seal and pickup → handover code → COD settles → payout. Also a two-leg relay, a failed handover and return, an incident that holds money, a branded tracking page, trip draft into sign-up, contact form, theme, language, keyboard navigation.
- axe reports no serious issues; no broken internal links; no missing translation keys; no horizontal overflow at 360px.
- A fresh clone works by following only `HANDOVER.md`.

---

## 10. FINISH

Write `HANDOVER.md` for a non-technical client, Arabic first: what was built, how to run it, demo accounts, how to change name, colours, contacts and prices, every env var and where to get it, deployment for Vercel with managed Postgres and for a VPS with Docker (supply the Dockerfile and compose file), backups, store submission step by step, a launch plan for the first area (which line, how many commuters and companies, what to measure before expanding), and everything needing the owner's real facts or legal review.

**Final audit before the last tick:** reread this brief from the top, compare it line by line with what exists, and add anything missing to `PROGRESS.md` as new items. Repeat until a full read adds nothing. Then remove temporary files you created, and confirm no secrets are committed.

Your final message is short and in Egyptian Arabic: how to start both projects, measured Lighthouse results, tests passed, what you could not verify and why, and what the client must supply. State failures honestly.

**Begin now with the first ten minutes and continue, without stopping, through step 10.**
