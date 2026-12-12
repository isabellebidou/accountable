# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` before finishing any piece of work. It runs all the tests in order: backend (pytest), frontend unit tests (Vitest), then end-to-end tests (Playwright in Chrome). It stops and exits non-zero if any of them fail, so all three must pass. It starts its own servers on separate ports and database files, so it is safe to run while `npm run dev` is running.
