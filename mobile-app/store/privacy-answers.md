# Privacy answers for both stores

Written from the code on 25 December 2026. If a new field or package is added, check this file, `app.config.ts` (privacy manifest) and `src/app/data.tsx` together.

The app has no advertising, analytics, crash-reporting or tracking package. **Tracking: no.** Data is encrypted in transit (HTTPS only; plain HTTP is off outside development builds). People can delete the account in the app (More, My account, Delete my account) and on the website at `/delete-account`.

## What is collected, and where in the code

| Data | Why | Optional | Where |
| --- | --- | --- | --- |
| Name | Account; first name shown to the other side of a handover | No | sign-in, `POST /me/commuter` |
| Email or phone number | Sign in and codes | One of them | sign-in |
| Recipient's first name and phone, typed by a sender | To hand the parcel over | No, for companies | new shipment |
| An optional photo to be recognised by | Shown to the company whose parcel the person carries, while they carry it | Optional | account, `PUT /me/commuter/photo` |
| Date of birth, identity documents, a photo of the person | To confirm someone is 18 and who they say, before carrying | Only for commuters | verify, `PUT /me/commuter/documents` |
| Trips: line, stations, days, times | To find parcels on the way | Only for commuters | trips, work |
| Payout wallet or bank handle; earnings and cash records | To pay out, and accounting | Only for commuters | money |
| Photos of a parcel, seal or problem | Proof of condition | At the step that needs one | seal, handover, reports |
| Messages, reports, ratings | Support and safety | Yes | chat, safety |
| User id, push token | Sign-in; notices, only after the person turns them on | Token is optional | `PUT /me/push-token` |

**Not collected:** the phone's location. When a person presses "The point nearest me" the app reads the position once, compares it with the list of points on the phone and drops it. There is no background location permission. Also not collected: contacts, calendar, microphone, advertising id, browsing, health.

## App Store, App Privacy

Data used to track you: none. Data linked to you, purpose **App Functionality** for all:
Name, Email Address, Phone Number (Contact Info); Other Financial Info; Photos or Videos, Customer Support, Other User Content (User Content); User ID, Device ID (Identifiers); Other Data Types (date of birth, identity documents, trips).

The same list is in the privacy manifest that `app.config.ts` generates, with reasons CA92.1, C617.1, 3B52.1, E174.1 and 35F9.1 for the system APIs used by React Native and Expo.

## Google Play, Data safety

- Collects data: yes. Shares data with third parties: **no** (processors that run the service for us do not count as sharing. If a payout or identity-check provider is added later, answer again).
- Encrypted in transit: yes. Deletion can be requested: yes, in the app and at `https://belmarra.app/en/delete-account`.
- Types, all "collected", purpose "App functionality", and "Account management" where marked (A):
  Name (A), Email (A), User IDs (A), Phone number (A), Other personal info: date of birth, identity documents and trips; User payment info: payout handle; Other financial info: earnings and cash; Photos; Other in-app messages; Other user-generated content: reports and ratings; Device or other IDs: push token.
- Location: **not collected** (used on the device only, not sent).
- Optional: payout handle, photos in reports, messages, push token. The rest is required for the role that uses it.

## Permissions

| Permission | Asked when | If refused |
| --- | --- | --- |
| Camera | Pressing Scan or Take a photo | Type the number, or choose a photo |
| Location while in use | Pressing "The point nearest me" | Choose the point from the list |
| Notifications | Pressing Turn on in Notices | Everything is still in the inbox |

Photos are opened with the system picker, which needs no permission. Background location, microphone, storage, contacts and foreground services are blocked in `app.config.ts`.
