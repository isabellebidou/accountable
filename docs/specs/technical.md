# Technical design

## Running it

- `npm run dev` starts the backend and the frontend. `npm run seed` resets to sample data. `npm test` runs all the tests. `npm run check` runs every check and the tests, `npm run check:quick` leaves out the end-to-end tests, and `npm run format` fixes formatting. Prerequisites are in `docs/STATUS.md`.
- It works in the latest Chrome, offline. Fonts come from `@fontsource` packages, not from Google Fonts. Other browsers are not tested.
- Data is kept in a local SQLite file, `data/accountable.db`, so changes survive a refresh and a restart. `ACCOUNTABLE_DB` picks another file. `ACCOUNTABLE_TODAY` fixes the date the server treats as today. `ACCOUNTABLE_API` points the development server's proxy at another backend.

## Architecture

- `frontend/`: React, TypeScript, Vite. It talks JSON to the backend on `/api`, proxied by Vite, so there is no CORS setup. It uses TanStack Table, TanStack Query, React Router, dnd-kit and Recharts. The server decides what is today, late and overdue.
- `backend/`: FastAPI, SQLAlchemy Core with no raw SQL, SQLite. It listens on `127.0.0.1` and answers only to the host names `127.0.0.1` and `localhost`, since there is no sign-in. `db.py` holds the tables, `rules.py` the stage and date rules, `schemas.py` the input checks, `seed.py` the sample data, and `routers/` one file per record type and one for the dashboard.
- `e2e/`: Playwright Test.

## Data model

- `organizations`: id, name, website, industry, notes.
- `contacts`: id, name, email, phone, job_title, status, organization_id (nullable).
- `deals`: id, name, organization_id (nullable), contact_id (nullable), stage, value, probability, close_date (nullable), position (order within its stage).
- `activities`: id, type (note, call, email, stage_change), contact_id (nullable), deal_id (nullable), description, occurred_at, follow_up_date (nullable), done. A check allows exactly one of contact_id and deal_id.

Foreign keys are enforced, and each delete or move happens in one transaction.

## API

REST over JSON. List endpoints return everything, and the browser searches and sorts.

- `GET/POST /api/organizations`, `GET/PUT/DELETE /api/organizations/{id}`. The same for `contacts`, `deals` and `activities`.
- `GET /api/{record}/{id}/impact`: what the delete dialog needs.
- `GET /api/contacts/{id}/timeline`, `GET /api/deals/{id}/timeline`.
- `PATCH /api/activities/{id}/done` with `{done}`.
- `POST /api/deals/{id}/move` with `{stage, position}`. A stage change made in the edit form goes through the same code.
- `GET /api/dashboard`: all the dashboard's figures.
- `GET /api/health`: status and today's date.

Invalid input gives 422 and a missing record 404, with `{detail}`.

## Sample data

Written by `backend/seed.py` on the first start, and by `npm run seed`, with dates relative to the day it runs and a fixed random seed, so every reset has the same shape: 11 organizations across several industries, 30 contacts at every status, 32 deals at every stage (won and lost over past months, some expected ahead, some late, one with no main contact, one with a hand-set probability), and about 60 activities, with stage-change entries for later-stage deals and follow-ups upcoming, overdue and done.
