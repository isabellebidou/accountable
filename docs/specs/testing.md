# Testing

- All tests run only on their own SQLite databases and never touch Supabase, even when `.env` holds its settings. They need no internet connection, and CI needs no secrets.
- The end-to-end tests and `ui-check` sign in through a local stand-in for Supabase Auth, with no real password. The stand-in cannot be used with Supabase data or on Render. pytest signs its requests with the stand-in's key, and Playwright starts the stand-in on port 8767 beside the API (8765) and the web server (5273), signs in once and reuses the session. Only `dev`, `start` and `seed` read `.env`, and `seed` stops before touching a Postgres setting.
- Some behavior needs Supabase itself and is checked by hand: sample data appears once and a restart does not add it again, a new record of each type and a deal of 1,000,000,000,000 save, the publishable key cannot read or write a table directly, signing up is refused, and the built app runs against Supabase and at its onrender.com address.
- Every unit test runs in under a second on the development computer, because CI is much slower.
- pytest (`backend/tests/`): rules, records, deletes, moves, activities, dashboard figures, sample data, sign-in checks, who added and changed, search, migrations.
- Vitest (beside the code in `frontend/src/`): formatting, totals, funnel, reordering, tables, forms, delete messages, sign-in, user menu, search.
- Playwright (`e2e/tests/`), in installed Chrome, on its own ports and database files: starting, records, links and flags, pipeline, activities, dashboard, look, reset and restart, light and dark mode, small screens, server errors, sign-in and sign-out, search.
- `npm run check` also runs Prettier, ESLint (recommended JavaScript, TypeScript, React Hooks and accessibility rules) and `tsc` on the frontend; `ruff format`, `ruff check` and `ty` on the backend; and gitleaks on the history and the working folder, allowing `.env`. A function's cyclomatic complexity is at most 15. Backend and frontend unit test coverage is at least 80%.
- Passing tests is not enough. A change is also used in a real browser, with each screen checked by eye and no errors in the console.
