# Belmarra for iOS and Android

Expo SDK 58, React Native with the New Architecture, Expo Router, strict TypeScript. It uses the API in `../website`; it has no backend of its own.

## Start

```bash
npm install
npm start          # Expo dev server; needs a development build, not Expo Go
npm run web        # the same app in a browser, port 4320
```

A development build looks for the API on the computer that runs Metro, port 4310. Set `EXPO_PUBLIC_API_URL` in `.env.local` for anything else (see `.env.example`).

To try the app without a phone or Next.js, export the web build and serve it with the real API handlers and demo data on one port:

```bash
npm run export:web
cd ../website && npx tsx ../mobile-app/scripts/local-server.mts   # http://localhost:4320
```

## Check

`npm run check` runs types, lint, unit tests and the contract check. `npm run doctor` runs Expo's own checks. `npm run export:native` bundles Android and iOS.

## Where things are

| Path | What |
| --- | --- |
| `src/app` | Screens. `(me)` commuter tabs, `(company)`, `(point)`; the rest are shared |
| `src/offline` | The queue of handover steps: saved first, sent in order, one key each |
| `src/map` | Our own line map: layout in `layout.ts` (tested), drawing in Skia |
| `src/ui` | Enamel plates, rails, tickets, the safety handle |
| `src/contract`, `src/config`, `src/engines/phone.ts`, and `labels`, `format` in `src/lib` | Copied from the website. Change them there, then run `node ../website/scripts/sync-contract.mjs` |
| `scripts/assets.mjs` | Draws every icon and the splash from the logo (`npm run assets`) |
| `store/`, `store.config.json` | Store texts, privacy answers, review notes, pictures |

The splash in `src/ui/splash.tsx` continues the native one: change the colour or size in both that file and `app.config.ts`.

## Build and release

```bash
npx eas-cli login
npx eas-cli init                      # then set EAS_PROJECT_ID as an EAS environment variable
npx eas-cli build -p android --profile preview      # APK for testers
npx eas-cli build -p all --profile production       # AAB and IPA
npx eas-cli submit -p all --profile production
npx eas-cli metadata:push                           # App Store texts
```

Push messages also need a Firebase project (`GOOGLE_SERVICES_JSON` file variable and the FCM V1 key in EAS credentials) and an Apple push key. Links that open the app need `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` on the website, with the signing fingerprint and team id.

The pictures in `store/graphics/` come from the web build with demo data (`npm run export:web`, start the local server, `node scripts/store-shots.mjs`), not from a phone. Retake them on a real iPhone and Android phone before a public release.

On Windows, `expo prebuild` in SDK 58 can appear to hang: a config plugin passes a path with backslashes to its file search. EAS builds are not affected.
