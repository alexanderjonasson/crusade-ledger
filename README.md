# Crusade Ledger

[![CI](https://github.com/alexanderjonasson/crusade-ledger/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderjonasson/crusade-ledger/actions/workflows/ci.yml)

A Warhammer 40K army builder for Android, iOS and the web. Browse around 250 units from 19 factions, put an army together with a running points total, and the app tells you if it's legal under the matched play rules.

Try the **[live demo](https://crusade-ledger.vercel.app)**, install the **[Android APK](https://github.com/alexanderjonasson/crusade-ledger/releases/latest/download/crusade-ledger.apk)** or call the **[API](https://warhammer-army-builder-api.vercel.app/api/units)** directly.

To try accounts without signing up, press *Log in to save armies* and pick **Demo user** or **Demo admin**. The demo resets every night.

<p align="center">
  <img src="docs/demo.gif" alt="Building an Ork army: the army check asks for a Warlord, a Warboss is added and the army becomes battle-ready" width="300" />
</p>

<p>
  <img src="docs/factions.png" alt="The faction overview" width="49%" />
  <img src="docs/army-builder.png" alt="The army builder with a battle-ready Tyranid army at 790 / 1000 pts" width="49%" />
</p>

## What it does

Search and filter units by faction, role or keyword, and add them to an army for a 500, 1000 or 2000 point game. The army check looks for a Warlord, the Rule of Three, a single faction and the points limit, and explains what's wrong instead of just saying no. The army is saved on the device, can be copied as a text list for a forum or chat, and with an account it can be saved, opened on another device and shared with a public link. On a wide screen the army check and points stay beside the units instead of scrolling away above them.

Admins can add, edit and remove units in the app and see simple statistics: users, saved armies and the most picked units.

It's one code base in **React Native (Expo)** for all three platforms, talking to an **Express REST API** with **MongoDB Atlas**, all in strict TypeScript. The API runs as a serverless function on Vercel.

```mermaid
flowchart LR
  web["Web app (Vercel)"] & android["Android APK"] -->|HTTPS + JSON| api["Express API (Vercel)"]
  api --> db[("MongoDB Atlas")]
  cron["Nightly cron"] -->|reset demo| db
  json["data/units.json"] -.->|npm run seed| db
```

## Decisions worth mentioning

- **The army rules are plain functions** in [`src/logic`](warhammer-reactnative/src/logic) with no React in them. They're tested directly, and the screens only show the result.
- **A saved army is a snapshot.** It stores a copy of each unit as it was when added, so changing a unit's points later doesn't quietly change someone's list.
- **The admin role is read from the database on every request**, not trusted from the JWT, so removing someone's admin rights works immediately.
- **Other people's armies answer 404, not 403**, so ids can't be probed. Share links use a separate random 128-bit code and can be turned off.
- **Anyone can be the demo admin**, so it can only delete units added in the demo, and a Vercel cron job puts the units back from `units.json` every night. Real users' armies are never touched.
- **`units.json` is validated** (known roles, whole-number points, no duplicates, store links only to warhammer.com) in CI and before every seed, so a typo can't reach the database.

## API

| Method | Route | Auth | |
| --- | --- | --- | --- |
| GET | `/api/factions` | | Every faction with its number of units |
| GET | `/api/units` `?faction=Orks` | | Units, optionally for one faction |
| GET | `/api/units/:id` | | One unit |
| POST | `/api/auth/register`, `/login`, `/demo` | | Returns a JWT and the user |
| GET / DELETE | `/api/auth/me` | user | The user, or delete the account and its armies |
| PUT | `/api/auth/password` | user | Change the password; ends other logins and returns a new token |
| GET / POST | `/api/armies` | user | List or save armies |
| GET / PUT / DELETE | `/api/armies/:id` | user | One of your armies |
| POST / DELETE | `/api/armies/:id/share` | user | Turn the public link on or off |
| GET | `/api/shared/:shareId` | | A shared army, without the owner's details |
| POST / PUT / DELETE | `/api/units`, `/api/units/:id` | admin | Manage units |
| GET | `/api/admin/stats` | admin | Totals and the most picked units |

Passwords are hashed with bcrypt, tokens expire after 7 days, login and registration are rate-limited and every body is validated with Zod. Database errors return a plain 500 without details.

## Tests

- **App:** Jest tests for the army logic, saving and restoring (including corrupt saved data) and the main screens
- **API:** Vitest + Supertest tests for every route, the account and army routes against a real in-memory MongoDB
- **End to end:** Playwright journeys in a real browser: building and fixing an army, registering, sharing and deleting an account, and the admin page

All of it runs in GitHub Actions on every pull request. The GIF and screenshots above are recorded by Playwright too (`npm run record-demo` and `npm run screenshots` in `e2e`).

## Running it locally

You need Node.js 18+ and a MongoDB Atlas cluster (the free tier is enough).

```bash
cd warhammer_api
cp .env.example .env    # MONGO_URI and JWT_SECRET
npm install
npm run seed            # load units.json into the database
npm run dev             # http://localhost:5000
```

```bash
cd warhammer-reactnative
cp .env.example .env    # EXPO_PUBLIC_API_URL, your computer's IP if you use a phone
npm install
npx expo start          # press w for the web, or scan the QR code with Expo Go
```

Make an account an admin with `npm run set-role -- you@example.com admin` in `warhammer_api`. The Android build is made with EAS: `npx eas-cli build -p android --profile preview`.

Tests: `npm test` in each project. For the end-to-end tests, `npm install`, `npx playwright install chromium`, `npm run build-app` and `npm test` in `e2e`. They start their own API with an in-memory database, so no real data is touched.

---

*A fan project, not affiliated with Games Workshop. Warhammer 40,000 and all related names belong to Games Workshop Ltd. Points values are approximate. The [MIT licence](LICENSE) covers the code in this repository, not those names.*
