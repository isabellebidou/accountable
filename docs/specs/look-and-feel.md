# Look and feel

The brand guidelines take priority over general design guidance. The layout follows mockup 3 (`docs/mockups/mockup-3-editorial.html`).

- **Type.** Instrument Sans for text. Instrument Serif for page titles. JetBrains Mono for numbers, money and dates. Base size 15px, table text 14px.
- **Color.** Colors are defined once, as tokens with a light and a dark value. In light mode the page is `#F0F4F5`, panels are white and ink is Midnight `#073B4C`. In dark mode the page is `#04232E`, panels, cards, the icon rail, side panel and dialogs are black, and ink is Sea Mist `#CDD8DB`. In both, panels have rounded corners, a soft shadow and no outline. In both modes the primary button is Sea Green with Midnight text, other buttons have ink text on the panel color in light mode and on Midnight in dark mode, so they show on black, and the delete confirmation button is Raspberry (darker in dark mode, see below) with white bold text.
- **Color as text.** Sea Green, Marigold and Coral are too light to use as text on white, so there they are fills only. In light mode, text that carries green, amber, coral or red meaning uses `#067A5E`, `#8A5A00`, `#B4452A` or `#C42A53`; dark mode uses lighter shades of the same four. The tiles, the primary button and the Accountable mark look the same in both modes, except that in dark mode the Cerulean tile is `#0B6A8A`. The delete confirmation button is `#C42A53` in dark mode.
- **Contrast.** Text in dark mode meets WCAG AA: 4.5:1 for normal text and 3:1 for large text. The small note on the Cerulean tile is 13px white, which is low contrast in light mode only.
- **Stages.** New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean, Won Midnight (Sea Mist in dark mode), Lost grey `#8DA2A9`. Badges use a tinted fill with ink text and a colored dot; in dark mode the tints, including those of the pipeline columns, are dark. Contact statuses use the same fills: lead Coral, qualified Marigold, customer Sea Green. Raspberry is kept for alerts (late, overdue, needs contact), so a stage never looks like a warning.
- **Charts.** Labels where they fit, no 3D, no gradient fills, faint gridlines, 12px ink axis text. Color is never the only way to tell series apart. Tooltips have ink text on the panel color in light mode and on Midnight in dark mode, and sit above everything else.
- **Money** always carries its currency: "$48,000 USD" in tables, cards and totals, "$48k" on charts, which say "USD" alongside.
- **Tone.** Plain business English, short labels, no exclamation marks. Empty states say what to do.
- **Navigation.** A floating icon rail on the left with the Accountable mark, an icon for each section, named by tooltip and accessible label. The current section has an ink fill with its icon in the panel color.
- **Top bar.** Above the page, to the right of the rail, with no line or fill of its own. The search box is a rounded field in the panel color, and the search results and user menu are panels like the others. The initials button is a circle with an ink fill and initials in the panel color.
- **Sign-in screen.** One panel in the middle of the page, with no rail or top bar. The title is in Instrument Serif and the button is the primary button.
- **Screen sizes.** Designed for 1280px and up; 1024px works. Below 720px (phones) the rail becomes a bottom bar, the top bar stays at the top with the search box filling the space beside the initials, the page is one column, and tables and the board scroll inside their own panel.

## Light and dark mode

The user menu offers the themes Light, Dark and System. System follows the device's setting, and changes with it while the app is open. Light is the default. The choice is remembered in the browser, so it survives a reload, a restart and signing out. The sign-in screen uses the remembered choice.

The mode covers everything: screens, the sign-in screen, the top bar and its panels, side panel, dialogs, form errors and other messages, charts and tooltips.
