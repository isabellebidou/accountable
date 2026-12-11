# Status

## Done

- Intent written and clarified in `intent.md` (scope, deletion rules, stage probabilities, required fields, browser, success criteria).
- Spec written in `spec.md`: concerns with decisions, requirements, design and build order.

## In progress

- Project started; no application code yet.

- Three dashboard and pipeline mockups made in `mockups/`. Mockup 3 (icon rail, editorial) is chosen, and `spec.md` is updated to match.

## Next

Build in this order, checking each step before the next (details in `spec.md`):

1. Repo skeleton: npm workspace, FastAPI app, Vite app, `npm run dev`, `npm test` with one test per layer.
2. Data model, rules, sample data and `npm run seed`.
3. Organizations end to end, as the pattern for the rest.
4. Contacts, then Deals, with the "Needs contact" flag and late marking.
5. Activities and timelines, including stage-change entries.
6. Pipeline board.
7. Dashboard.
8. Brand polish, end-to-end tests for each success criterion, and a hand run in Chrome.

## How to run

Not available yet. Once the skeleton exists: `npm run dev` starts the app, `npm run seed` resets the sample data, `npm test` runs all tests. It needs Node.js 24 or later, `uv` with Python 3.12, and Google Chrome for the end-to-end tests.

## Decisions to carry into the build

- Deleting a contact keeps its deals but leaves them without a main contact. Any deal without a main contact is flagged "Needs contact" (table, pipeline card, dashboard) until a person assigns one.
- Fonts are installed as npm packages so the app works offline.
- Brand colors are fills only. Text uses the darkened colors in `spec.md`.
- Stage changes are stored as system activities of type `stage_change`.
- The funnel counts a deal toward every stage up to its current one, Lost excluded.
- Sample data dates are relative to the day the seed runs.
