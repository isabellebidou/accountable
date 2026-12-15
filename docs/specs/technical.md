# Technical design

## Running it

- `npm run dev` starts the backend and the frontend on the settings in `.env` (copy `.env.example` and fill it in). `npm run dev:test` starts them on a local stand-in for Supabase Auth and their own SQLite file, with no internet and no `.env`; it signs in as `test.user@example.com` with the password `accountable-test`, on ports 8001 (API), 5174 (web) and 8768 (stand-in). `npm run build` and then `npm start` run the built app the way Render does, at `http://127.0.0.1:8000`. `npm run seed` resets a local SQLite database to sample data, and stops with a message, changing nothing, when the database is Supabase. `npm test` runs all the tests. `npm run check` runs every check and the tests, `npm run check:quick` leaves out the end-to-end tests, and `npm run format` fixes formatting. Prerequisites are in `docs/STATUS.md`.
- It works in the latest Chrome. It needs an internet connection, for Supabase; the tests run without one. Fonts come from `@fontsource` packages, not from Google Fonts. Other browsers are not tested.
- Settings are in `.env`: `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. The last two are needed to sign in.
- Data is kept in Postgres on Supabase, at `DATABASE_URL`. Without it, data is kept in a local SQLite file, `data/accountable.db`. Either way, changes survive a refresh and a restart. `ACCOUNTABLE_DB` picks a SQLite file and wins over `DATABASE_URL`. `ACCOUNTABLE_TODAY` fixes the date the server treats as today. `ACCOUNTABLE_API` points the development server's proxy at another backend.
- Migrations (Alembic, in `backend/migrations/`) run when the app starts, on either database, and a new database is filled with sample data in the same transaction. A SQLite file from before migrations is marked as the baseline first and keeps its rows. Records from before sign-in show as added by "Sample data". Migrations only add columns, with a default of "Sample data", so they never rebuild a table.
- The app refuses to start with no `SUPABASE_URL`, or with Postgres and a `SUPABASE_URL` that is not `https`.

## Deploying

- Render's free plan runs one web service at its onrender.com address: FastAPI serves the built frontend and the API. Every address outside `/api` gets the frontend.
- `render.yaml` describes the service. The three settings are entered in Render, not written in the file.
- The built app can be run on this computer the same way: `npm run build`, then `npm start`.
- On Render the build runs `uv sync --frozen`, `npm ci` and `npm run build`, and the start command runs `.venv/bin/uvicorn` on `0.0.0.0:$PORT`. Use the session pooler connection string for `DATABASE_URL`, because Supabase's direct connection is IPv6 only. Render's health check is `/`, because `/api/health` needs a token.

## Architecture

- `frontend/`: React, TypeScript, Vite. It talks JSON to the backend on `/api`, proxied by Vite in development and served by the same service when built, so there is no CORS setup. It signs in with Supabase Auth, holds only the publishable key, which it is given when built, and sends the sign-in token with every API request. It uses TanStack Table, TanStack Query, React Router, dnd-kit and Recharts. The server decides what is today, late and overdue.
- `backend/`: FastAPI, SQLAlchemy Core with no raw SQL, Postgres or SQLite. It checks the token on every API request and takes the user from it, never from anything else in the request. On this computer it listens on `127.0.0.1`. It answers only to the host names `127.0.0.1`, `localhost` and, on Render, its onrender.com name. `db.py` holds the tables and chooses and migrates the database, `auth.py` checks the token (ES256 or RS256, against the keys at `SUPABASE_URL/auth/v1/.well-known/jwks.json`: issuer, audience `authenticated`, expiry and email), `main.py` builds the app, serves the built frontend with `index.html` for any address that is not `/api`, and gives an unknown `/api` address a 404, `rules.py` the stage and date rules, `schemas.py` the input checks, `seed.py` the sample data, and `routers/` one file per record type and one for the dashboard.
- The publishable key cannot read or write any table directly. Only the backend does. On Postgres, a migration turns on row level security for every table, with no policies; the backend connects as the tables' owner, which is not subject to them.
- `e2e/`: Playwright Test.
- `backend/tests/auth_stand_in.py`: a small app that answers like Supabase Auth (`token`, `user`, `logout` and `jwks.json` under `/auth/v1`), with a new signing key at each start. Only tests and `npm run dev:test` use it; the real app has no way past sign-in.

## Data model

- `organizations`: id, name, website, industry, notes.
- `contacts`: id, name, email, phone, job_title, status, organization_id (nullable).
- `deals`: id, name, organization_id (nullable), contact_id (nullable), stage, value, probability, close_date (nullable), position (order within its stage).
- `activities`: id, type (note, call, email, stage_change), contact_id (nullable), deal_id (nullable), description, occurred_at, follow_up_date (nullable), done. A check allows exactly one of contact_id and deal_id.

All four tables also have created_by and updated_by: the person's email address, or "Sample data".

Foreign keys are enforced, and each delete or move happens in one transaction.

## API

REST over JSON. List endpoints return everything, and the browser searches and sorts. The top bar search is the exception: the server does it.

- `GET/POST /api/organizations`, `GET/PUT/DELETE /api/organizations/{id}`. The same for `contacts`, `deals` and `activities`.
- `GET /api/{record}/{id}/impact`: what the delete dialog needs.
- `GET /api/contacts/{id}/timeline`, `GET /api/deals/{id}/timeline`.
- `PATCH /api/activities/{id}/done` with `{done}`.
- `POST /api/deals/{id}/move` with `{stage, position}`. A stage change made in the edit form goes through the same code.
- `GET /api/dashboard`: all the dashboard's figures.
- `GET /api/search?q=`: `{organizations, contacts, deals}`, each up to five `{id, name}` in name order. Names are compared in Python, so SQLite and Postgres agree. A blank `q` gives empty lists.
- `GET /api/health`: status and today's date.

Every route, health included, needs a signed-in user (`Authorization: Bearer <token>`) and gives 401 without one. The `/docs`, `/redoc` and `/openapi.json` pages are turned off. Invalid input gives 422 and a missing record 404, with `{detail}`.

## Sample data

Written by `backend/seed.py` when the app starts on a new database, on Supabase only when it has no data, and by `npm run seed`, with dates relative to the day it runs and a fixed random seed, so every reset has the same shape: 11 organizations across several industries, 30 contacts at every status, 32 deals at every stage (won and lost over past months, some expected ahead, some late, one with no main contact, one with a hand-set probability), and about 60 activities, with stage-change entries for later-stage deals and follow-ups upcoming, overdue and done.
