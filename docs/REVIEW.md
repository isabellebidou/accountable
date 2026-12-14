# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches the spec and plan.md:** the change does what those documents say, with nothing missing and nothing extra. The spec is `docs/spec.md` and the files in `docs/specs/` for the areas the change touches. `plan.md` is the one in `docs/changes/<branch name>/`.
- **Described in the spec:** flag any code that neither `docs/spec.md` nor a file in `docs/specs/` describes.
- **Spec kept up to date:** flag any text in `docs/spec.md` or `docs/specs/` that the change makes untrue, and any area file missing from the index in `docs/spec.md`.
- **Standards:** the change follows `docs/STANDARDS.md`.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.