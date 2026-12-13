# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the whole product as it stands today. Read this first
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: coding standards to follow
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: one folder per change, with its `intent.md` and `plan.md`. Read only the folder for the current change

Update `docs/spec.md` when a change alters what the product does. This includes a change asked for during the build: search the whole spec for text it makes untrue, not only the line it adds to

Update `docs/STATUS.md` when you finish a piece of work

Follow `docs/IMPROVE.md` at Deploy, after the review fixes and before the merge

## Testing

Run `npm run check` before finishing any piece of work. It runs format, lint, complexity, type and secret checks, then `npm test`. `npm run check:quick` is the same without the end-to-end tests, and `npm run format` fixes formatting. Don't weaken a rule to make a check pass; if a rule doesn't suit, ask first.

Hooks: lefthook formats staged files and runs lint, types and gitleaks before each commit (`lefthook.yml`). In Claude Code, `.claude/hooks/` runs `check:quick` when a turn ends and blocks edits to `.env`.

`npm test` runs all the tests in order: backend (pytest), frontend unit tests (Vitest), then end-to-end tests (Playwright in Chrome). Unit test coverage must be at least 80%. It stops and exits non-zero if any of them fail, so all three must pass. It starts its own servers on separate ports and database files, so it is safe to run while `npm run dev` is running.
