# Notes for the people who review the app

Paste the English part into App Review Information (Apple) and App access (Play).

> Belmarra lets people who already travel by metro, bus or microbus carry one light sealed parcel between stations on their own trip, and lets companies send and recipients track those parcels. It is for people in Greater Cairo and opens in Arabic. To change it: More (last tab), Settings, Language, English. The app restarts once to turn the layout around.
>
> No account is needed to track a parcel. To see each role, sign in with email:
>
> - Commuter: `commuter@demo.belmarra.test`
> - Company: `company@demo.belmarra.test`
> - Partner shop: `point@demo.belmarra.test`
> - Password for all three: *(owner: put the review password here, not in this file)*
>
> All parcels, people and money in these accounts are demonstration data. No real payment is made. Payment here is for physical delivery services outside the app, so in-app purchase is not used.
>
> A handover needs two people. To see it on one phone: sign in as the company, open a shipment that is waiting for its courier and read the code; sign out, sign in as the commuter, open the same parcel, press the main button and type the code.
>
> The safety button reports to our team and shows the national emergency numbers. It never calls anyone by itself.
>
> Location is used only after pressing "The point nearest me", once, on the phone. It is not sent. There is no background location.
>
> Account deletion: More, My account, Delete my account. An account with a parcel in hand or an open balance must settle it first; the page says so.
>
> Users can report and block another person from a parcel's page, and write to support from More.

**Before submitting:** the review server must have the demo accounts (`npm run setup` in `website/` seeds them; use a staging copy, never the live data), with a password that is not the public one in the repository.

## Age rating answers

- Apple questionnaire: no violence, sexual content, profanity, horror, gambling, contests, alcohol or drugs, medical content, unrestricted web access. Messaging between users: **yes**, tied to a parcel or support, with report and block. User-generated content: **yes**, messages only, not public. Advertising: no. Parental controls or age assurance: the courier role needs identity documents and is 18 and over. Set the minimum age by hand to **18+**, because the terms are for adults.
- Play (IARC): category "All other app types". Users can interact: **yes**. Shares location with other users: **no**. Digital purchases: **no**. Target audience: **18 and over**; not made for children.

## Words we do not use

No promise of income, speed records or number of users; no claim that a metro, bus or railway operator approves or works with us. Keep it so when editing the texts.
