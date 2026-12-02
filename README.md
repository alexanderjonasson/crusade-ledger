# Warhammer 40K Army Builder

[![CI](https://github.com/alexanderjonasson/warhammer-army-builder/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderjonasson/warhammer-army-builder/actions/workflows/ci.yml)

A full-stack mobile app for browsing Warhammer 40,000 units and putting together an army list with a running points total.

**Live demo:** [warhammer-army-builder-app.vercel.app](https://warhammer-army-builder-app.vercel.app) · **API:** [warhammer-army-builder-api.vercel.app/api/units](https://warhammer-army-builder-api.vercel.app/api/units)

- **App:** React Native (Expo), runs on Android, iOS and web
- **API:** Node.js + Express REST API
- **Database:** MongoDB Atlas via Mongoose
- **Language:** TypeScript (strict mode) in both the app and the API
- **Testing:** Jest + React Native Testing Library (app), Vitest + Supertest (API), run on every push with GitHub Actions

![Faction overview](docs/factions.png)

<p>
  <img src="docs/units.png" alt="Space Marines units" width="49%" />
  <img src="docs/army-builder.png" alt="Army builder with a 1000 pt limit" width="49%" />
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
- The army and game size are saved on the device and restored on the next visit
- Copy the army list as text, grouped by faction and role, ready to paste into a chat or forum
- Identical units are grouped in the army list (e.g. "Boyz ×3")
- Responsive layout from phone to wide desktop
- Skeleton placeholders while data loads, and error states with a retry button
- Custom app icon, favicon, page titles per screen and a link preview image for sharing

## Project structure

```
warhammer-reactnative/   Expo app
  src/screens/           Factions, Units, UnitDetails and Army screens
  src/context/           ArmyContext: global army state (React Context)
  src/logic/             Pure army logic: points, grouping, limits, filtering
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
  models/                Mongoose schema and Unit type
  api/index.ts           Vercel serverless entry point
  app.ts                 Express app and routes
  db.ts                  Shared MongoDB connection
  server.ts              Local development server
```

## API

| Method | Route                     | Description                                          |
| ------ | ------------------------- | ---------------------------------------------------- |
| GET    | `/`                       | Health check                                         |
| GET    | `/api/factions`           | Every faction with its number of units               |
| GET    | `/api/units`              | All units, sorted by faction and then name           |
| GET    | `/api/units?faction=Orks` | Only one faction's units                             |
| GET    | `/api/units/:id`          | One unit (`400` for an invalid id, `404` if missing) |

## Unit data

All units live in [`warhammer_api/data/units.json`](warhammer_api/data/units.json). To add or change units, edit that file and run:

```bash
cd warhammer_api
npm run seed            # add new units and update changed ones
npm run seed -- --prune # also remove units that are no longer in the file
```

A unit can have an optional `storeUrl` with a direct link to its product page; without one the app links to a store search for the unit's name.

The seed script validates the whole file first (known roles, whole-number points, no duplicates, store links only to www.warhammer.com) and only then writes to the database. Units are matched on faction + name, so it is safe to run as often as you like. The same validation runs in the test suite, so CI fails if the file contains a broken unit.

Points values are approximate and for demonstration only; they are not official and may not match the current rules.

## Getting started

Requirements: Node.js 18 or later, and a MongoDB Atlas cluster (the free tier is enough).

### 1. API

```bash
cd warhammer_api
cp .env.example .env    # then fill in MONGO_URI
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

## Testing

Both projects have their own test suite. Neither needs a database or network access: the API tests mock MongoDB, and the app tests mock the API and device storage.

```bash
cd warhammer-reactnative && npm test   # Jest + React Native Testing Library
cd warhammer_api && npm test           # Vitest + Supertest
```

- **App:** the army logic (points, grouping, limits, search and filters), saving and restoring the army (including corrupt saved data), the `ArmyContext` provider, and the factions and units screens rendered against a mocked API: navigation, per-faction loading, filtering, searching, adding units and the error/retry states.
- **API:** every route via HTTP requests (including CORS, 400/404 responses and that database errors return a 500 without leaking details), plus validation of the unit data file.

GitHub Actions runs the type check and the tests for both projects on every push and pull request ([workflow](.github/workflows/ci.yml)).

---

*This is a fan project made for learning purposes and is not affiliated with Games Workshop. Warhammer 40,000 and all related names and images belong to Games Workshop Ltd.*
