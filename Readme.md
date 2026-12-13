# Incident Tracker

A small full-stack app for logging production incidents, tracking them through a validated lifecycle, and keeping a timeline of actions taken. Built with the MERN stack for the Frigga Cloud software developer assessment.

## Problem

Small engineering teams often handle production incidents in chat threads and ad-hoc spreadsheets. That leaves no single source of truth for what is open or how severe it is, loses the history of what was tried, and gives no visibility into how long incidents take to resolve. Incident Tracker gives a team one place to log incidents, follow a clear lifecycle, record timeline notes, and see summary stats.

## Features

- Report an incident (title, description, severity SEV1-SEV3, service, reporter)
- Browse incidents with filters (status, severity, service), text search, and pagination
- Incident detail page with a timeline of notes
- Add timeline notes, optionally changing status
- Validated status lifecycle: `open → investigating → resolved → closed`, with `resolved → investigating` (reopen, requires a note); `closed` is final
- Resolving an incident sets `resolvedAt`
- Stats strip: totals by status and severity
- Clear error messages for validation errors (400), unknown ids (404), and illegal transitions (409)

## Tech stack

- **MongoDB** with Mongoose
- **Express.js** and **Node.js** (ES modules)
- **React** (Vite) with react-router-dom
- Testing: Node's built-in test runner
- Tooling: Code0 (VS Code extension) with Codex as its agent

## Architecture

```
React (Vite, :5173)  --/api proxy-->  Express (:5000)  -->  MongoDB
```

```
server/src
  routes/        URL → controller mapping
  controllers/   HTTP handling
  services/      business rules (status transitions)
  models/        Mongoose schemas (incident with embedded timeline)
  validators/    request validation
  app.js         Express app (importable by tests)
  server.js      starts the DB connection and the server
server/test      API and rule tests
client/src
  App.jsx        pages: list, create form, detail
  api.js         all API calls
docs/            SPEC.md, AI_LOG.md, evidence screenshots
```

Design choices:
- **Timeline embedded in the incident document.** Notes are always read with their incident, so one document is simpler and faster than a second collection.
- **Business rules in the service layer.** The transition rule can be tested without HTTP.
- **`app.js` and `server.js` are separate.** Tests import the app without opening a database connection.

## API
| Method | Route | Description |
|---|---|---|
| POST | `/api/incidents` | Create an incident (starts as `open`) |
| GET | `/api/incidents` | List with `status`, `severity`, `service`, `search`, `page`, `limit` |
| GET | `/api/incidents/stats` | Counts by status and severity |
| GET | `/api/incidents/:id` | One incident with its timeline |
| PATCH | `/api/incidents/:id` | Edit incident fields |
| DELETE | `/api/incidents/:id` | Delete an incident |
| POST | `/api/incidents/:id/updates` | Add a note, optionally changing status |
| GET | `/api/health` | Health check, including DB state |
## Setup

Prerequisites: Node.js 20+, MongoDB running locally (or a MongoDB Atlas URI).

```bash
git clone https://github.com/ApoorvS004/incident-tracker.git
cd incident-tracker
```

**Server**
```bash
cd server
npm install
cp .env.example .env      # on Windows PowerShell: copy .env.example .env
npm run dev
```

**Client** (in a second terminal)
```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173.

Environment variables (`server/.env`): `PORT`, `MONGO_URI`, `CLIENT_ORIGIN`. See `.env.example`.

## Running tests

```bash
cd server
npm test
```

The tests cover request validation (400), unknown routes (404), pagination validation, and the status-transition rules. I also verified they catch regressions by deliberately breaking the transition rule and confirming a test failed.

## Screenshots

TODO: add images from `docs/screenshots/`: incident list, create form, detail with timeline, validation error, backend-down error state.

## AI development experience (Code0)

I used the Code0 extension with Codex as the agent. My approach: write the spec first (`docs/SPEC.md`), have Code0 produce a plan, review it before approving, then verify every result myself.

Full entries with prompts, outcomes and evidence are in [docs/AI_LOG.md](docs/AI_LOG.md). Summary:

1. **Understanding the codebase:** asked Code0 to explain how the server starts and how the health check works; checked its answer against `server.js` and `app.js`.
2. **Building the incident API:** Code0 first stopped because my spec left the rules blank; I completed the spec, re-ran the plan, then verified the endpoints manually (create, filters, bad ids, illegal transitions, stats) and in MongoDB.
3. **API tests:** Code0 wrote tests; I ran them, then broke the transition rule on purpose to confirm they fail.
4. **Building the React UI:** Code0 built the pages, but its sandbox couldn't install `react-router-dom`; I installed it and verified the build and flows in the browser. Code0 also wrote the styles but missed the stylesheet import, which I found and fixed.
5. TODO: add a fifth entry if you complete the `App.jsx` refactor or the database-backed tests.

## Known limitations

- No authentication or user accounts
- No real-time updates or notifications
- Automated tests do not cover database-backed flows (create, list, notes, stats); these were verified manually
- Not all illegal transitions are covered by tests
- The UI does not offer editing or deleting incidents (the API supports both via PATCH and DELETE)
- `App.jsx` holds all pages in one file (planned refactor into components)
- Tested on Windows with a local MongoDB only