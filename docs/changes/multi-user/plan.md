# Plan: sign-in, search and a user menu

Builds `intent.md` as described in `docs/spec.md` and `docs/specs/`.

## Files that change

Five parts. Each file belongs to one part only, so one agent can own each part in every phase. The number is the phase that first touches the file.

### Part A: backend

| File | Change |
| --- | --- |
| `pyproject.toml`, `uv.lock` | 1: add `psycopg[binary]`, `alembic`, `pyjwt[crypto]`, `python-dotenv` |
| `backend/db.py` | 1: pick the database, run migrations, seed a new one, `created_by` and `updated_by`, the Postgres fixes under Risks |
| `backend/migrations/` (new: `env.py`, `script.py.mako`, `versions/0001_baseline.py`, `versions/0002_who.py`) | 1: today's four tables, then the two new columns |
| `backend/auth.py` (new) | 1: verify the token, return the user's email |
| `backend/main.py` | 1: require a user on every route, turn off `/docs`, `/redoc` and `/openapi.json`. 2: add the search router. 4: serve the built frontend, allow the Render host name |
| `backend/seed.py` | 1: "Sample data", refuse Supabase from the command line, move Postgres id sequences on |
| `backend/routers/organizations.py`, `contacts.py`, `deals.py`, `activities.py` | 1: set `created_by` and `updated_by` |
| `backend/routers/search.py` (new) | 2: the search route |

### Part B: backend tests and the sign-in stand-in

| File | Change |
| --- | --- |
| `backend/tests/auth_stand_in.py` (new) | 1: a small app that answers like Supabase Auth |
| `backend/tests/conftest.py` | 1: clear `DATABASE_URL`, use a test key, send a token with every request |
| `backend/tests/test_auth.py`, `test_who.py`, `test_migrations.py`, `test_postgres.py` (new) | 1 |
| `backend/tests/test_db.py`, `test_health.py`, `test_seed.py` | 1: adjust for sign-in and migrations |
| `backend/tests/test_search.py` (new) | 2 |
| `backend/tests/test_serving.py` (new) | 4 |

### Part C: frontend

| File | Change |
| --- | --- |
| `frontend/package.json`, `package-lock.json` | 1: add `@supabase/supabase-js` |
| `frontend/vite.config.ts`, `src/env.d.ts` (new) | 1: pass in the Supabase URL and publishable key, fixed fake values under Vitest |
| `frontend/src/auth/supabase.ts`, `auth/AuthGate.tsx`, `pages/SignIn.tsx`, `components/RecordBy.tsx` (new) | 1 |
| `frontend/src/api/client.ts` | 1: send the token, sign out on 401 |
| `frontend/src/types.ts`, `components/Timeline.tsx`, `pages/OrganizationDetail.tsx`, `ContactDetail.tsx`, `DealDetail.tsx` | 1: who added and changed |
| `frontend/src/App.tsx`, `styles/app.css` | 1: sign-in gate. 2: top bar. 3: menu |
| `frontend/src/test/fakeApi.tsx`, `fixtures.ts`, `setupTests.ts`, `test/auth.test.tsx` (new) | 1: signed-in fake session |
| `frontend/src/components/TopBar.tsx`, `SearchBox.tsx`, `test/search.test.tsx` (new), `api/hooks.ts` | 2 |
| `frontend/src/components/UserMenu.tsx`, `lib/initials.ts`, `lib/theme.ts` and their tests (new) | 3 |
| `frontend/src/components/TopBar.tsx`, `Rail.tsx`, `frontend/index.html` | 3: hold the menu, drop the toggle, set "system" before first paint |
| `frontend/src/components/ThemeToggle.tsx`, `ThemeToggle.test.tsx` | 3: delete |

### Part D: end-to-end tests

| File | Change |
| --- | --- |
| `e2e/playwright.config.ts`, `helpers.ts`, `auth.setup.ts` (new) | 1: start the stand-in, sign in once, reuse the session |
| `e2e/tests/06-dashboard.spec.ts`, `08-reset-restart.spec.ts` | 1: send a token. 08 must also stop waiting for a 2xx from `/api/health` |
| `e2e/tests/12-sign-in.spec.ts` (new) | 1 |
| `e2e/tests/13-search.spec.ts` (new), `09-small-screen.spec.ts` | 2 |
| `e2e/tests/14-user-menu.spec.ts` (new), `11-dark-mode.spec.ts` | 3 |

### Part E: scripts, deploy and docs

| File | Change |
| --- | --- |
| `package.json` | 1: `dev` passes `--env-file .env` to uvicorn, add `dev:test`. 4: add `build` and `start` |
| `scripts/dev-test.mjs` (new) | 1: the app on the stand-in and its own SQLite file, on every OS |
| `.env.example` (new) | 1: the three setting names, no values |
| `render.yaml` (new) | 4 |
| `.claude/agents/ui-check.md` | 3: use `dev:test`, sign in (needs `browser_type` in its tools), check sign-in, search and the menu |
| `docs/specs/technical.md`, `testing.md` | as each phase lands: new files, commands, anything that turned out differently |
| `docs/STATUS.md` | end of each phase |

### What the parts agree on

Agree these first. They let the parts be built side by side.

- **Settings:** `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`. `ACCOUNTABLE_DB` wins over `DATABASE_URL`.
- **API:** every `/api` route needs `Authorization: Bearer <token>` and otherwise gives 401 `{detail}`. All four record types return `created_by` and `updated_by`.
- **Search:** `GET /api/search?q=` returns `{organizations, contacts, deals}`, each a list of up to five `{id, name}`. A blank `q` returns empty lists.
- **Stand-in:** `uv run uvicorn backend.tests.auth_stand_in:app`. It serves `token`, `user`, `logout` and `.well-known/jwks.json` under `/auth/v1`, with CORS for the web app. It makes a new signing key at each start. Its one account is `test.user@example.com` with password `accountable-test`.
- **Ports:** end-to-end uses 8765 (API), 5273 (web), 8767 (stand-in). `dev:test` uses 8001, 5174, 8768.
- **Names on screen:** fields "Email" and "Password", button "Sign in", search box labelled "Search", menu button labelled with the email, menu items "Light", "Dark", "System" and "Sign out".

## Order of work

Each phase ends with `npm run check` green and a look in the browser, before the next starts.

### Phase 1: sign-in and the database

Before any code, by hand in Supabase's dashboard:

- Turn off sign-ups and anonymous sign-ins. Add the users.
- Check that the project signs tokens with an asymmetric key (its `jwks.json` lists at least one key). If it does not, switch it, or this plan's token check will not work.
- Check that the `public` schema is empty.
- Put the three settings in `.env`. Use the session pooler string for `DATABASE_URL`.

Then, in this order:

1. **Migrations, still on SQLite.** Baseline, then the new columns. A database that has tables but no migration record is marked as baseline first. Back up `data/accountable.db` before the first run.
2. **Postgres.** The database choice, the fixes under Risks, seeding in the same transaction as the migrations, only when that start created the tables.
3. **Sign-in, backend.** Stand-in, token check, who added and changed. Check the issuer, the audience `authenticated`, the expiry and the email, and accept only ES256 or RS256.
4. **Sign-in, frontend.** Gate, sign-in screen, token on requests, "Added by" and "Last changed by". Clear cached data when the session ends.
5. **Tests end to end** on the stand-in.
6. **Prove it on Supabase** by hand (see Proof).

There is no "Sign out" on screen until phase 3.

### Phase 2: search

Search route, then the top bar and search box, then tests. The route compares names in Python (`casefold` after Unicode normalizing), so SQLite and Postgres give the same results and `%` and `_` are ordinary characters.

### Phase 3: the user menu

Initials and theme logic with their tests, then the menu in the top bar, then remove the toggle from the rail, then the end-to-end tests and `ui-check.md`.

### Phase 4: deploy

FastAPI's `app.frontend()` serves `frontend/dist` with `index.html` as the fallback. `render.yaml` builds with `uv sync --frozen` and `npm ci`, and starts uvicorn on `0.0.0.0:$PORT`. Run the built app locally the same way first, then deploy.

## Risks

| Risk | What we do |
| --- | --- |
| The check `(contact_id IS NOT NULL) + (deal_id IS NOT NULL) = 1` fails on Postgres, which cannot add booleans | Write it with SQLAlchemy `and_` and `or_` |
| Deal value goes to 1,000,000,000,000, too big for a Postgres `INTEGER` | `BigInteger` |
| Seed rows have their own ids, so the first record added on Postgres would clash | Move each sequence past the highest id after seeding, with SQLAlchemy functions |
| `postgres://` and `postgresql://` strings pick the driver differently | Rewrite both to `postgresql+psycopg://`. Set `pool_pre_ping` for dropped idle connections |
| All tests run on SQLite, so a Postgres-only fault shows up only live | `test_postgres.py` compiles the tables and migrations for Postgres without a server. The by-hand run covers the rest |
| Changing a SQLite table by rebuilding it could cascade and delete activities | Migrations only add columns, with a default of "Sample data". No batch mode |
| The default could hide a write that forgets who made it | `test_who.py` checks every route that writes |
| Records you typed into the local database will show "Sample data" | Accepted. The spec says so |
| Turning on row level security takes raw SQL, against the "no raw SQL" rule | **Needs your OK.** One `ENABLE ROW LEVEL SECURITY` per table, including `alembic_version`, in the Postgres migration. The alternative is to turn off Supabase's Data API in the dashboard |
| The stand-in could become a way past sign-in | It is a separate test app, with no bypass in the real one. The app refuses to start if it would use Postgres with a `SUPABASE_URL` that is not `https` |
| A developer's `.env` could leak into tests | pytest and Playwright never load it. Only `dev`, `start` and `seed` do |
| Vite could put secrets in the browser bundle | Pass in exactly the two public values by name, never a `SUPABASE_` prefix |
| A signed-out token stays valid until it expires, up to an hour by default | Accepted for a small team |
| Render cannot use Supabase's direct connection, which is IPv6 | Session pooler string |
| Moving cards sends one update per card, slow across a network | Put Render and Supabase in the same region. Measure before changing code |
| Two people move cards at once and positions repeat | Order stays stable by id. A move past the end is refused and the card goes back |
| Render's native Python build may not give the Node version we need | Check on the first deploy, set `NODE_VERSION` if needed |
| Free plans sleep or pause when unused | Accepted |

New dependencies, which the intent says need a case:

| Dependency | Why |
| --- | --- |
| `psycopg[binary]` | The Postgres driver |
| `alembic` | Migrations on both databases. SQLAlchemy Core cannot add a column by itself |
| `pyjwt[crypto]` | Checks tokens here, without a call to Supabase on every request |
| `python-dotenv` | Already installed with uvicorn, now used directly by `seed` |
| `@supabase/supabase-js` | Sign-in, keeping the session and renewing tokens |

## Proof

### Unit tests: pytest

| File | Shows |
| --- | --- |
| `test_auth.py` | Every route in the app refuses with no token, a bad signature, an expired token, the wrong issuer or audience, and a token with no email. The docs routes are gone. A plain-HTTP Supabase URL with Postgres is refused |
| `test_who.py` | Create sets both names. Form save, stage move, done and reopen set the changer. Reordering and knock-on changes do not. A stage-change entry names the mover. Names sent in a request are ignored |
| `test_migrations.py` | A new file gets all tables. An old-style database keeps its rows, activities included, and they show "Sample data" |
| `test_postgres.py` | Tables and migrations compile for Postgres, value is `BIGINT`, the URL is rewritten, `ACCOUNTABLE_DB` wins |
| `test_seed.py` | Sample data is named, seeding happens once, the command refuses a Postgres setting and changes nothing |
| `test_search.py` | Part of a name, any case, accents, `%` and `_`, five per type in name order, blank query |
| `test_serving.py` | Deep links get `index.html`, an unknown `/api` address gets 404, the Render host is accepted and others refused |

### Unit tests: Vitest

| File | Shows |
| --- | --- |
| `auth.test.tsx` | Signed out shows the sign-in screen, wrong password and unreachable messages, the token is sent, 401 returns to sign-in, record pages and timelines show names |
| `search.test.tsx` | Grouped results, arrows, Enter, Escape, click outside, no matches |
| `lib/initials.test.ts` | "jane.doe@" gives "JD", "sam@" gives "S", each separator |
| `lib/theme.test.ts` and the menu's test | Three choices, remembered, System follows a change on the device, sign out |

### End-to-end tests: Playwright

| File | Shows |
| --- | --- |
| `12-sign-in.spec.ts` | Every address shows sign-in when signed out, `/api` gives 401, signing in lands on the address asked for, a new record shows the email, sample records show "Sample data" |
| `13-search.spec.ts` | Finds an organization, a contact and a deal, and opens each |
| `14-user-menu.spec.ts` | Theme choices survive a reload, System follows the emulated device, sign out returns to sign-in |
| `06`, `08`, `09`, `11` (changed) | Everything works as before, signed in, on small screens and in dark mode |

The existing helper already fails a test on any request outside this computer, which shows that Supabase is never touched.

### By hand

- `npm run check` passes with and without the settings in `.env`.
- Unit test speed: `uv run pytest --durations=10` and Vitest's verbose report show nothing near a second. Today the slowest is under 0.4s.
- On Supabase, after phase 1: sample data appears once, a restart does not add it again, a new record of each type saves, a deal of 1,000,000,000,000 saves, and a delete works.
- With the publishable key, reading and writing each table directly is refused, and signing up is refused.
- After phase 4: the built app runs locally as Render runs it, signed in against Supabase, then again at the onrender.com address.
