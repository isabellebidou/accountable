# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. Add a mistake seen only once to the list below, and take one off the list once it has been dealt with.
3. Remove anything out of date.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

- dark-mode: a library's default colors got past the color tokens (Recharts hover dot and line cursor).
- dark-mode: buttons and tooltips passed the contrast tests but could not be seen on black. Found by eye.
- dark-mode: the plan's table of files left out two files that the build changed.
- multi-user: startup ran the migration and seed before the settings check, so a bad `SUPABASE_URL` still wrote to the database before the refusal. Config checks should come before any side effect.
- multi-user: a blocking network call (`PyJWKClient`, JWKS fetch) was left on its default 30 s timeout inside a sync dependency.
- multi-user: behavior before sign-in (the sign-in screen's theme) was not covered by the spec.
