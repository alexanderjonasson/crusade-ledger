# Crusade Ledger

**A Warhammer 40K army builder.**

[![CI](https://github.com/alexanderjonasson/warhammer-army-builder/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderjonasson/warhammer-army-builder/actions/workflows/ci.yml)

A full-stack mobile app for browsing Warhammer 40,000 units and putting together an army list with a running points total.

**Live demo:** [warhammer-army-builder-app.vercel.app](https://warhammer-army-builder-app.vercel.app) · **Android:** [download the APK](https://github.com/alexanderjonasson/warhammer-army-builder/releases/latest/download/crusade-ledger.apk) · **API:** [warhammer-army-builder-api.vercel.app/api/units](https://warhammer-army-builder-api.vercel.app/api/units)

- **App:** React Native (Expo), runs on Android, iOS and web
- **API:** Node.js + Express REST API
- **Database:** MongoDB Atlas via Mongoose
- **Language:** TypeScript (strict mode) in both the app and the API
- **Testing:** Jest + React Native Testing Library (app), Vitest + Supertest (API) and Playwright end-to-end tests in a real browser, all run on every push with GitHub Actions

**Try it without signing up:** open the live demo, press *Log in to save armies* and pick **Demo user** or **Demo admin**. The demo is reset every night.

<p align="center">
  <img src="docs/demo.gif" alt="Building an Ork army: the army check asks for a Warlord, a Warboss is added and the army becomes battle-ready" width="300" />
</p>

![Faction overview](docs/factions.png)

<p>
  <img src="docs/units.png" alt="Space Marines units" width="49%" />
  <img src="docs/army-builder.png" alt="Army builder with the army check: a battle-ready Tyranid army at 790 / 1000 pts" width="49%" />
</p>

<p align="center">
  <img src="docs/unit-details.png" alt="Unit details with a link to the Warhammer store" width="40%" />
</p>

## Features

- Start screen with live totals and 19 factions grouped into Imperium, Chaos and Xenos, each with its own icon, colour, description and unit count
- Around 250 units (12–14 per faction), browsable per faction or all together
- A consistent dark theme with a Cinzel heading font, faction-coloured cards and a soft background glow in the faction's colour
- Search by name, faction, role or keyword, and filter with faction and role chips
- Unit detail screen with the faction's emblem, role, points cost and keywords
- Every unit links to the official Warhammer store, to its own product page or to a store search for its name, so users can see the real models and prices
- Army builder: add or remove units and see the total points update live
- Game sizes (500 / 1000 / 2000 pts) with a progress bar and a warning when the army goes over the limit
- Army check based on the matched play rules: a Warlord (HQ) is required, the Rule of Three (at most 3 of a unit, 6 for Battleline and Transports), one faction and the points limit, with a "Battle-ready" badge or a list of what to fix
- The army and game size are saved on the device and restored on the next visit
- Copy the army list as text, grouped by faction and role, ready to paste into a chat or forum
- Accounts: register and log in to save named armies and open them on any device, or try it instantly with a one-tap demo user or demo admin
- Account settings: change the password, or delete the account together with every saved army (asks for the password and a second confirmation)
- Share links: turn on a public link for a saved army; anyone can open it without an account, copy the list or load it into their own army builder, and the owner can turn the link off again
- Admin page: admins can add, edit and delete units from inside the app, with search, validation messages and a confirm step before deleting, plus statistics: users, saved and shared armies, average army size and the most picked units and factions
- Identical units are grouped in the army list (e.g. "Boyz ×3")
- Responsive layout from phone to wide desktop
- Skeleton placeholders while data loads, and error states with a retry button
- Custom app icon, favicon, page titles per screen and a link preview image for sharing

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    web["Web app<br/>(Vercel)"]
    android["Android APK<br/>(EAS Build)"]
    expo["Expo Go<br/>(development)"]
  end
  subgraph API["Express API on Vercel"]
    public["Public routes<br/>units, factions, shared armies"]
    auth["requireAuth<br/>JWT"]
    admin["requireAdmin<br/>role read from DB"]
    cron["Nightly cron<br/>demo reset"]
  end
  db[("MongoDB Atlas<br/>units, users, armies")]
  json["data/units.json"]

  web & android & expo -->|HTTPS + JSON| public
  web & android & expo -->|Bearer token| auth
  auth --> admin
  public & auth & admin --> db
  cron -->|seed| db
  json -.->|npm run seed| db
```

One React Native code base runs on the web, on Android and in Expo Go, and talks to one Express API. The API runs as a serverless function on Vercel and keeps a single cached MongoDB connection between requests.

### Design decisions

- **Army rules are pure functions.** Points, grouping and the matched play rules live in `src/logic` with no React in them, so they are tested directly and the screens only display the result. The rules explain problems instead of blocking the player.
- **The army is a snapshot.** A saved army stores a copy of each unit as it was when added, so later changes to the unit data never change someone's saved list.
- **The admin role is checked in the database on every request,** not trusted from the token. Taking someone's admin rights away works at once, even for a login that is already open.
- **Other people's armies answer 404, not 403,** so ids can't be probed. Share links use a separate random 128-bit code instead of the army's id, and can be turned off.
- **Anyone can be the demo admin, so the demo resets itself.** A Vercel cron job puts the units back to `units.json` every night and gives the demo accounts only their sample army back; real users are never touched.
- **`units.json` is the source of truth for unit data.** It is validated (roles, points, duplicates, store links only to the official store) in CI and before every seed, so a typo can't reach the database.
- **Tests at three levels.** Pure logic and screens with Jest, every API route against a real in-memory MongoDB with Vitest, and the main user journeys in a real browser with Playwright, all on every pull request.

## Project structure

```
warhammer-reactnative/   Expo app
  src/screens/           Factions, Units, UnitDetails, Army, Account, SharedArmy and Admin screens
  src/auth/              AuthContext, API calls for accounts and armies, token storage
  src/context/           ArmyContext: global army state (React Context)
  src/logic/             Pure army logic: points, grouping, limits, filtering and the army rules
  src/storage.ts         Saves and restores the army with AsyncStorage
  src/components/        Shared UI components
  src/theme/             Faction colours, icons and descriptions
  src/store.ts           Builds the Warhammer store link for a unit
  src/types.ts           Shared types: Unit, Faction, ArmyUnit and the screen params
  src/config.ts          API URL configuration
warhammer_api/           Express API
  data/units.json        All unit data (the source of truth for the database)
  data/loadUnits.ts      Reads and validates units.json
  scripts/seed.ts        Uploads units.json to MongoDB
  scripts/set-role.ts    Makes an account an admin (or a normal user again)
  scripts/reset-demo.ts  Runs the nightly demo reset by hand
  models/                Mongoose schemas: Unit, User and Army
  routes/                Auth, army, share and admin unit routes (with integration tests)
  middleware/            requireAuth / requireAdmin and the JSON error handler
  lib/tokens.ts          Signs and verifies JWT login tokens
  lib/userRoles.ts       Changes an account's role
  lib/demo.ts            The demo accounts and the nightly demo reset
  api/index.ts           Vercel serverless entry point
  app.ts                 Express app and routes
  db.ts                  Shared MongoDB connection
  server.ts              Local development server
e2e/                     Playwright end-to-end tests, and the scripts that make the README images
```

## API

| Method | Route                     | Description                                          |
| ------ | ------------------------- | ---------------------------------------------------- |
| GET    | `/`                       | Health check                                         |
| GET    | `/api/factions`           | Every faction with its number of units               |
| GET    | `/api/units`              | All units, sorted by faction and then name           |
| GET    | `/api/units?faction=Orks` | Only one faction's units                             |
| GET    | `/api/units/:id`          | One unit (`400` for an invalid id, `404` if missing) |

### Accounts and saved armies

| Method | Route                | Auth | Description                                                      |
| ------ | -------------------- | ---- | ---------------------------------------------------------------- |
| POST   | `/api/auth/register` |      | Create an account; returns a token and the user                  |
| POST   | `/api/auth/login`    |      | Log in; the same error for a wrong password and an unknown email |
| POST   | `/api/auth/demo`     |      | Log into a shared demo account: `{ "account": "user" }` (default) or `"admin"` |
| GET    | `/api/auth/me`       | ✓    | The logged-in user                                               |
| PUT    | `/api/auth/password` | ✓    | Change the password (`currentPassword`, `newPassword`)            |
| DELETE | `/api/auth/me`       | ✓    | Delete the account and all its armies (`password` to confirm)     |
| GET    | `/api/armies`        | ✓    | The user's saved armies, newest first                            |
| POST   | `/api/armies`        | ✓    | Save a new army (`name`, `units`, `pointLimit`)                  |
| GET    | `/api/armies/:id`    | ✓    | One of the user's armies                                         |
| PUT    | `/api/armies/:id`    | ✓    | Update one of the user's armies                                  |
| DELETE | `/api/armies/:id`    | ✓    | Delete one of the user's armies                                  |
| POST   | `/api/armies/:id/share` | ✓ | Turn on the public share link; returns the same `shareId` if already shared |
| DELETE | `/api/armies/:id/share` | ✓ | Turn the share link off; the old link stops working              |
| GET    | `/api/shared/:shareId` |    | A shared army, for anyone with the link (no owner email or army id) |

Routes marked ✓ need an `Authorization: Bearer <token>` header. Passwords are hashed with bcrypt, tokens are JWTs that expire after 7 days, login and registration are rate-limited, request bodies are validated with zod, and another user's army always answers `404`, so ids can't be probed. Changing the password or deleting the account asks for the current password again, and the shared demo accounts can do neither. Share links use a random 128-bit code rather than the army's id, so they can't be guessed either.

### Admin

| Method | Route            | Auth  | Description                                          |
| ------ | ---------------- | ----- | ---------------------------------------------------- |
| POST   | `/api/units`     | admin | Add a unit (`409` if the faction already has that name) |
| PUT    | `/api/units/:id` | admin | Change a unit                                        |
| DELETE | `/api/units/:id` | admin | Delete a unit                                        |
| GET    | `/api/admin/stats` | admin | Totals and the most picked units and factions (no user details) |

Normal users get `403`. The admin check reads the role from the database on every request instead of trusting the token, so taking the role away works at once. There is no way to become an admin through the API; an admin is made from the command line:

```bash
cd warhammer_api
npm run set-role -- you@example.com admin   # or "user" to take it away again
```

The account must already exist (register in the app first). The admin page then shows up on the start screen.

### Demo admin and the nightly reset

So that anyone can try the admin page, the login screen has a **Demo admin** button next to **Demo user**. Since anyone can change units that way, the demo is put back every night: Vercel Cron calls `GET /api/cron/reset-demo` at 03:00 UTC (see `vercel.json`), which makes the units match `units.json` again and gives the demo accounts only their sample army back. Real users' armies are not touched. The route only answers requests carrying the `CRON_SECRET` environment variable, which Vercel sends automatically. To run the reset by hand:

```bash
cd warhammer_api
npm run reset-demo
```

## Unit data

All units live in [`warhammer_api/data/units.json`](warhammer_api/data/units.json). To add or change units, edit that file and run:

```bash
cd warhammer_api
npm run seed            # add new units and update changed ones
npm run seed -- --prune # also remove units that are no longer in the file
```

A unit can have an optional `storeUrl` with a direct link to its product page; without one the app links to a store search for the unit's name.

The seed script validates the whole file first (known roles, whole-number points, no duplicates, store links only to www.warhammer.com) and only then writes to the database. Units are matched on faction + name, so it is safe to run as often as you like. The same validation runs in the test suite, so CI fails if the file contains a broken unit.

Changes made on the admin page go straight into the database, but only until the nightly reset. To add units for good, add them to `units.json` and run the seed script.

Points values are approximate and for demonstration only; they are not official and may not match the current rules.

## Getting started

Requirements: Node.js 18 or later, and a MongoDB Atlas cluster (the free tier is enough).

### 1. API

```bash
cd warhammer_api
cp .env.example .env    # then fill in MONGO_URI and JWT_SECRET (CRON_SECRET is only needed on Vercel)
npm install
npm run dev
```

`npm run dev` starts the API at http://localhost:5000 and restarts it when you save a file. Run `npm run typecheck` to check the whole API for type errors.

### 2. App

```bash
cd warhammer-reactnative
cp .env.example .env    # point EXPO_PUBLIC_API_URL at the API
npm install
npx expo start
```

Press `w` to open the app in the browser, or scan the QR code with Expo Go. On a phone, `EXPO_PUBLIC_API_URL` must be your computer's local IP address rather than `localhost`. Run `npm run typecheck` to check the app for type errors.

## Android app

The app is built for Android with [EAS Build](https://docs.expo.dev/build/introduction/). The `preview` profile in [`eas.json`](warhammer-reactnative/eas.json) makes an installable APK that talks to the live API:

```bash
cd warhammer-reactnative
npx eas-cli build -p android --profile preview
```

The latest APK is attached to the [GitHub releases](https://github.com/alexanderjonasson/warhammer-army-builder/releases/latest). Android asks to allow installing apps from outside the Play Store the first time.

## Testing

Both projects have their own test suite and neither needs network access. The unit route tests mock MongoDB; the account and army tests run against a real MongoDB server started in memory (`mongodb-memory-server`); the app tests mock the API and device storage.

```bash
cd warhammer-reactnative && npm test   # Jest + React Native Testing Library
cd warhammer_api && npm test           # Vitest + Supertest
```

- **App:** the army logic (points, grouping, limits, search and filters), saving and restoring the army (including corrupt saved data), the `ArmyContext` provider, and the factions, units, army and account screens rendered against a mocked API: navigation, filtering, searching, adding units, copying the list, logging in and out, restoring a login, saving and opening armies, and the error states.
- **API:** every route via HTTP requests (including CORS, 400/404 responses and that database errors return a 500 without leaking details), plus validation of the unit data file. Account tests cover registration, password hashing, login, forged and expired tokens, the demo account, and that users can never read, change or delete each other's armies.

### End-to-end tests

The [`e2e`](e2e) folder has Playwright tests that click through the real web app in Chromium, the way a user would:

- browsing from the factions to a unit, with search
- building an army and fixing what the army check finds, and the army surviving a reload
- registering, saving an army, sharing it and opening the link as a visitor, then deleting the account (after which the link and the login stop working)
- the demo admin seeing the statistics and adding and deleting a unit, and a normal user not getting the admin page

Playwright starts the API with its own in-memory MongoDB (`npm run e2e-server` in `warhammer_api`) and serves a web build of the app that points at it, so the tests never touch real data.

```bash
cd e2e
npm install
npx playwright install chromium
npm run build-app   # web build of the app, pointed at the test API
npm test
```

The images in this README are made the same way, so they can be refreshed when the app changes: `npm run record-demo` in `e2e` clicks through the app and writes `docs/demo.gif`, and `npm run screenshots` retakes the screenshots in `docs/`.

GitHub Actions runs the type check and the tests for both projects, and the end-to-end tests, on every push and pull request ([workflow](.github/workflows/ci.yml)).

---

*This is a fan project made for learning purposes and is not affiliated with Games Workshop. Warhammer 40,000 and all related names and images belong to Games Workshop Ltd.*
