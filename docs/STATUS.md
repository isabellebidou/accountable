# Status

## Done

- Sign-in, search and a user menu (`docs/changes/multi-user/`), all four phases built and checked here: Alembic migrations on SQLite and Postgres, sign-in with Supabase Auth (the backend checks the token on every route), who added and changed each record, search, the user menu with Light, Dark and System, and `render.yaml` with the built app served by FastAPI. Not done: the deploy to Render, and the rest of the by-hand run on Supabase (see `docs/specs/testing.md`). Done by hand: the Data API is off, and the publishable key is refused for reading and for sign-up. Row level security is on, see below.
- Spec split by product area: `docs/spec.md` is a summary with an index, and the detail is in `docs/specs/`.
- Two Claude Code subagents added in `.claude/agents/`: `reviewer` (reviews a branch against `docs/REVIEW.md`; a hook limits its shell to read-only `git` commands and `grep`) and `ui-check` (checks the running app in the browser, changes no code; a hook keeps its screenshots in `.playwright-mcp/`).
- Dark mode (`docs/changes/dark-mode/`): a toggle on every screen, light by default, remembered in the browser. All colors are tokens in `styles/tokens.css`. Screenshots of the dashboard and pipeline in both modes are in that folder. Reviewed with no Important findings; the hovered point and hover line on the revenue chart still use the chart library's colors.
- `docs/IMPROVE.md` added: the steps for improving the harness at Deploy, linked from `AGENTS.md`.
- CI added (`.github/workflows/ci.yml`): every branch push scans for secrets, then runs `npm run check:quick`, which leaves out the end-to-end tests.
- Hooks added: a lefthook pre-commit hook, and two Claude Code hooks (quick checks at the end of a turn, no edits to `.env`).
- Docs reorganized: `spec.md` describes the product as it stands, and each change keeps its intent and plan in `docs/changes/<branch name>/`.
- `npm run check` added: formatting, lint, complexity, types, secrets and tests with 80% unit coverage.
- Intent, spec and mockup (mockup 3, icon rail) written.
- Phases 1 to 9 of `docs/changes/mvp/plan.md` built: skeleton, data model and seed, organizations, contacts and deals, activities and timelines, pipeline board, dashboard, polish, small screens.
- Small screens (phase 9): below 720px wide the rail is a bottom bar and the dashboard stacks in one column. The donut tooltip now sits above its centre label (all chart tooltips share `TOOLTIP` in `charts/shared.ts`).
- Review fixes: activity edits keep their record and done state; moving a contact clears them from the old organization's deals; closed deals keep their close date; a typed probability is kept and checked; the pipeline works from the keyboard; screens say when data cannot be loaded; deal values are capped; the API answers only to local host names.
- `npm run check` is green: 73 pytest, 83 Vitest and 47 Playwright tests (Chrome).
- The by-hand run in Chrome (success criterion 8), checklist below.

## Ideas for later

- Teams, each with its own users.
- Each team has at least one team leader or admin who can add users.
- Data (organizations, contacts, deals and the rest) is confidential: only users in the owning team can access it.
- Users can export organizations and contacts to CSV and Excel.
- Admins can bulk import teams or users, organizations and contacts.
- Row level security is on for all five Supabase tables (migration `0003`, applied and confirmed with the advisors; the "RLS enabled, no policy" notice is expected). Supabase's Data API is also turned off in its dashboard: a request with the publishable key gets no rows, and sign-ups are refused ("Signups not allowed for this instance"). Both were checked by hand. The one open advisor warning is leaked password protection, off in Auth.
- In dark mode, the greenish column colors on the pipeline (New, Negotiation, Won, Lost) are too dark.

## How to run

Prerequisites: Node.js 24 or later, `uv` with Python 3.12, [gitleaks](https://github.com/gitleaks/gitleaks) on the PATH (for `npm run check`; `brew install gitleaks` on a Mac), and Google Chrome (for the end-to-end tests only).

```
npm install      # once; also sets up the git pre-commit hook
npm run dev      # backend and frontend on the settings in .env (copy .env.example), then open http://localhost:5173
npm run dev:test # the same on a local stand-in for Supabase, no .env or internet: http://127.0.0.1:5174, sign in as test.user@example.com / accountable-test
npm run build    # builds the frontend; then `npm start` runs it as Render does, at http://127.0.0.1:8000
npm run seed     # resets a local SQLite database to the sample data
npm test         # pytest, Vitest and Playwright; needs nothing else running
npm run check    # all checks, then npm test
npm run check:quick  # the same without the end-to-end tests
npm run format   # fixes formatting
```

- The database is `data/accountable.db`. It is created and filled with sample data on the first start. Set `ACCOUNTABLE_DB` to use another file.
- Sample dates are relative to the day the seed runs. `ACCOUNTABLE_TODAY=YYYY-MM-DD` fixes the date the backend treats as today (the end-to-end tests use it).
- The end-to-end tests use `data/e2e.db` and `data/e2e-restart.db`, on their own ports (5273, 8765, 8766), and never touch `accountable.db`. They save screenshots of every screen to `e2e/screenshots/`.
- Only tried on this Mac. Windows and Linux are untested.

## By-hand checklist (criterion 8)

Run `npm run seed`, then `npm run dev`, open the app with the console open.

- [x] Start with the one documented command and land on the dashboard.
- [x] Use every section and every action in `docs/changes/mvp/intent.md` the way a salesperson would.
- [x] Compare each screen with the mockup and the brand by eye (`e2e/screenshots/` has them all).
- [x] No errors in the console on any screen.

## Notes for whoever continues

- A new color goes in `styles/tokens.css` with a light and a dark value (`light-dark()`). `index.html` links that file and sets the mode before the first paint, so a reload in dark mode does not flash.
- The dark mode contrast tests use axe, which cannot judge SVG chart text or rows scrolled out of view. A separate test checks the chart colors.
- Deleting a contact keeps its deals but leaves them without a main contact. Any deal without one is flagged "Needs contact" in the table, on the card and on the dashboard.
- Brand colors are fills only. Text uses the darkened colors in `specs/look-and-feel.md`. Fonts come from `@fontsource`, so the app works offline.
- Stage changes are stored as `stage_change` activities. The funnel counts a deal toward every stage up to its current one, Lost excluded.
- The browser never works out "today" or "late" on its own: the backend sends `late`, `overdue` and `today`.
- Pipeline drag and drop uses dnd-kit with pointer-based collision detection. Using `closestCorners` made a card flip between two columns forever (Maximum update depth); keep the pointer-only detection for mouse and touch in `Pipeline.tsx` (`closestCorners` is used for keyboard drags only).
- TanStack Table is v9 (`useTable`, explicit features); `DataTable.tsx` wraps it so pages only describe columns.
- Vite 8 refuses a second dev server in the same project; the end-to-end config passes `--bypass-lock` so `npm test` works while `npm run dev` is running.
