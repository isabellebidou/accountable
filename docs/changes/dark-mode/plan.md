# Plan: dark mode

Intent: `intent.md`. Behaviour and look: `docs/spec.md`. No backend changes.

## Files that change

All paths under `frontend/src/` unless they start elsewhere.

| File | Change |
| --- | --- |
| `styles/tokens.css` | Every color, each with a light and a dark value |
| `styles/app.css` | Hardcoded colors become tokens; toggle at the foot of the rail |
| `components/ThemeToggle.tsx` (new) | The button; sets the mode and remembers it |
| `components/Rail.tsx` | Shows the toggle |
| `components/Badge.tsx` | Badge and stage dot colors become tokens |
| `pages/Pipeline.tsx` | Column tints become tokens |
| `pages/Dashboard.tsx` | Tile text and the Cerulean tile use tokens |
| `charts/shared.ts`, `charts/RevenueLine.tsx`, `charts/DealsBar.tsx` | Chart and tooltip colors become tokens |
| `components/ThemeToggle.test.tsx` (new) | Unit tests |
| `e2e/tests/11-dark-mode.spec.ts` (new) | End-to-end tests |
| `e2e/package.json`, `package-lock.json` | `@axe-core/playwright` (see below) |
| `docs/STATUS.md` | What was done |
| `docs/changes/dark-mode/*.png` (new) | Four screenshots |

### How it works

- Each color token is written once with CSS `light-dark(light, dark)`.
- `:root` has `color-scheme: light`. `:root[data-theme="dark"]` changes it to `dark`, which switches every token and also the browser's own controls (date picker, select lists, scrollbars).
- `ThemeToggle` reads `localStorage` (`accountable-theme`), sets `data-theme` on `<html>` in a layout effect and saves each change. Anything but `dark` means light. The device setting is never read.
- The button shows a moon in light mode and a sun in dark mode. Its tooltip and label are "Switch to dark mode" or "Switch to light mode".
- Charts and inline styles use `var(--token)`, so no component needs to know the mode.

### Dark values

| Use | Dark value |
| --- | --- |
| Page / panels, cards, rail, side panel, dialogs | `#04232e` / `#000000` |
| Ink / muted text | `#cdd8db` / `#8da2a9` |
| Gridlines / input borders / row hover | `#16313b` / `#35515c` / `#0b1a20` |
| Green, amber, coral, red text | `#06d6a0`, `#ffc145`, `#f78c6b`, `#ff7a98` |
| Alert background | `#3a0f1a` |
| Cerulean tile / delete button (white text) | `#0b6a8a` / `#c42a53` |
| Won stage, revenue line | `#cdd8db` |
| Buttons (other than primary and delete confirmation), chart tooltips | `#073b4c` |
| Badge fills (New, Qualified, Proposal, Negotiation, Won, Lost) | `#0a3d30`, `#40320c`, `#41221a`, `#0c3342`, `#24363d`, `#1c2a30` |
| Column tints (same order) | `#06241d`, `#261e08`, `#271510`, `#082029`, `#17262c`, `#10191d` |

The text colors were calculated against the page, panel, row hover, alert and column backgrounds. The lowest is muted text on the Won column, 5.8:1.

One new token does not change with the mode: `--on-accent` (Midnight), for text on Sea Green, Marigold and Coral fills (mark, primary button, three tiles, "Mark done" hover). These use `--ink` or inherit it today, and would turn pale on a bright fill.

### New dependency

`@axe-core/playwright`, a development dependency of `e2e/` only. It measures the contrast of the text actually rendered, on each screen, dialog and message. The alternative is our own contrast code checking a hand-kept list of color pairs, which would miss any pair we forgot. Nothing is added to the app itself.

## Order of work

Each phase ends with `npm run check` green before the next starts.

1. **Baseline.** Before any code, take light screenshots of all eight screens at 1440px, the deal side panel with a form error, the delete dialog and a chart tooltip. Keep them outside the repo.
2. **Tokens, light only.** Move every hardcoded color in `app.css`, `Badge.tsx`, `Pipeline.tsx`, `Dashboard.tsx` and the charts into `tokens.css`. Nothing should look different: compare with the baseline.
3. **Toggle.** Add `ThemeToggle`, `color-scheme` and `data-theme`, with its unit tests and the toggle and reload end-to-end tests.
4. **Dark values.** Add the dark side of each token. Check in the browser screen by screen: dashboard and charts, tables and record pages, pipeline while dragging, side panel, dialogs, messages.
5. **Contrast.** Add the axe tests and fix what they find, in `tokens.css` only.
6. **Proof and docs.** Compare light mode with the baseline again, save the four screenshots, use the app by hand, check `spec.md` still matches and update `STATUS.md`.

Then review and follow `docs/IMPROVE.md` before the merge.

## Risks

| Risk | How it is handled |
| --- | --- |
| Moving colors into tokens changes light mode | Phase 2 is its own step, compared with the baseline |
| Black buttons on black panels and dialogs (such as Cancel) are hard to see, since shadows vanish on black. `spec.md` says other buttons take the panel color | Judge in phase 4. If they do not read as buttons, ask before giving them a Midnight fill in dark mode and changing the spec |
| Black panels barely stand out from the `#04232e` page (1.29:1) | Follows the brand skill; judge from the screenshots |
| `var()` does not apply in a Recharts SVG attribute, leaving a black or missing shape | Check every chart in both modes; if one fails, pass the color through `style` |
| axe does not reliably check SVG text (chart labels and axes) | The end-to-end test checks their computed color; also checked by eye |
| Node's own `localStorage` can get in the way of jsdom's in Vitest | Shows in phase 3; fix in the test setup |
| A brief white screen when reloading in dark mode, before the script runs | Watch for it in phase 4; if visible, add a few lines to `index.html` that set the mode first |
| The toggle crowds the bottom bar on phones | `09-small-screen.spec.ts` and a look at 390px |

## Proof

### Unit tests (`ThemeToggle.test.tsx`)

- Light when nothing is saved.
- Clicking switches to dark, sets `data-theme` and saves it; clicking again goes back.
- A saved `dark` is applied on load.
- An unknown saved value gives light.

The existing unit tests pass unchanged.

### End-to-end tests (`11-dark-mode.spec.ts`)

- The app starts light, even when the browser asks for dark.
- The toggle switches the page to dark and back, checked by the page's background color.
- Dark is still on after a reload, and light is too after switching back.
- The toggle is on all eight screens and on "Page not found."
- In dark mode, axe finds no color contrast violations on the eight screens, the side panel with a form error, and the delete dialog.
- In dark mode, chart labels, axis text and the donut tooltip are Sea Mist, and the Won dot and revenue line are too.

The existing end-to-end tests pass unchanged, including the light tooltip color in `09-small-screen.spec.ts`.

### Success criteria

1. `npm run check` passes.
2. The reload test above.
3. `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png` in this folder, at 1440px. They are taken once, not rewritten by each test run.

### By hand, in Chrome

- Every screen in both modes, with no console errors.
- Light mode matches the baseline, apart from the toggle.
- Drag a card, open a date picker and a select list, and hover the charts in dark mode.
