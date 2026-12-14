# Testing

- pytest (`backend/tests/`): rules, records, deletes, moves, activities, dashboard figures, sample data.
- Vitest (beside the code in `frontend/src/`): formatting, totals, funnel, reordering, tables, forms, delete messages.
- Playwright (`e2e/tests/`), in installed Chrome, on its own ports and database files: starting, records, links and flags, pipeline, activities, dashboard, look, reset and restart, light and dark mode, small screens, server errors.
- `npm run check` also runs Prettier, ESLint (recommended JavaScript, TypeScript, React Hooks and accessibility rules) and `tsc` on the frontend; `ruff format`, `ruff check` and `ty` on the backend; and gitleaks on the history and the working folder, allowing `.env`. A function's cyclomatic complexity is at most 15. Backend and frontend unit test coverage is at least 80%.
- Passing tests is not enough. A change is also used in a real browser, with each screen checked by eye and no errors in the console.
