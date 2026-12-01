# Warhammer 40K Army Builder

[![CI](https://github.com/alexanderjonasson/warhammer-army-builder/actions/workflows/ci.yml/badge.svg)](https://github.com/alexanderjonasson/warhammer-army-builder/actions/workflows/ci.yml)

A full-stack mobile app for browsing Warhammer 40,000 units and putting together an army list with a running points total.

**Live demo:** [warhammer-army-builder-app.vercel.app](https://warhammer-army-builder-app.vercel.app) · **API:** [warhammer-army-builder-api.vercel.app/api/units](https://warhammer-army-builder-api.vercel.app/api/units)

- **App:** React Native (Expo), runs on Android, iOS and web
- **API:** Node.js + Express REST API
- **Database:** MongoDB Atlas via Mongoose
- **Language:** TypeScript (strict mode) in both the app and the API
- **Testing:** Jest + React Native Testing Library (app), Vitest + Supertest (API), run on every push with GitHub Actions

![Home screen](docs/home.png)

<p>
  <img src="docs/army-builder.png" alt="Army builder" width="58%" />
  <img src="docs/unit-details.png" alt="Unit details" width="38%" />
</p>

## Features

- Lists units from the API, with a colour theme for each faction
- Search by name, faction, role or keyword, and filter with faction and role chips
- Unit detail screen with image, faction, role, points cost and keywords
- Army builder: add or remove units and see the total points update live
- Game sizes (500 / 1000 / 2000 pts) with a progress bar and a warning when the army goes over the limit
- The army and game size are saved on the device and restored on the next visit
- Identical units are grouped in the army list (e.g. "Boyz x3")
- Responsive layout with two columns on wide screens
- Loading and error states, including a retry button

## Project structure

```
warhammer-reactnative/   Expo app
  src/screens/           Home, UnitDetails and Army screens
  src/context/           ArmyContext: global army state (React Context)
  src/logic/             Pure army logic: points, grouping, limits, filtering
  src/storage.ts         Saves and restores the army with AsyncStorage
  src/components/        Shared UI components
  src/theme/             Faction colours
  src/types.ts           Shared types: Unit, ArmyUnit and the screen params
  src/config.ts          API URL configuration
warhammer_api/           Express API
  models/                Mongoose schema and Unit type
  api/index.ts           Vercel serverless entry point
  app.ts                 Express app and routes
  db.ts                  Shared MongoDB connection
  server.ts              Local development server
```

## API

| Method | Route        | Description                                  |
| ------ | ------------ | -------------------------------------------- |
| GET    | `/`          | Health check                                 |
| GET    | `/api/units` | All units, sorted by faction and then name   |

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

- **App:** the army logic (points, grouping, limits, search and filters), saving and restoring the army (including corrupt saved data), the `ArmyContext` provider, and the home screen rendered against a mocked API: listing, filtering, searching, adding units and the error/retry state.
- **API:** the routes via HTTP requests, including CORS headers and that database errors return a 500 without leaking details.

GitHub Actions runs the type check and the tests for both projects on every push and pull request ([workflow](.github/workflows/ci.yml)).

---

*This is a fan project made for learning purposes and is not affiliated with Games Workshop. Warhammer 40,000 and all related names and images belong to Games Workshop Ltd.*
