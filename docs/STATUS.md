# Status

## Done

- Intent written and clarified in `intent.md` (scope, deletion rules, stage probabilities, required fields, browser, success criteria).

## In progress

- Project started; no application code yet.

## Next

- Choose and confirm the stack in `TECH_STACK.md`.
- Build incrementally, validating each step: data model and sample data, then the five sections.

## Decisions to carry into the build

- Deleting a contact keeps its deals but leaves them without a main contact. These deals are flagged "Needs contact" (table, pipeline card, dashboard) until a person reassigns them.
