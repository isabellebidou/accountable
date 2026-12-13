# Spec: Accountable

What the product is and does today, built on the stack in `docs/TECH_STACK.md` and the brand skill (`.claude/skills/brand/SKILL.md`).

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a sales CRM for one person, running on their own computer. It is meant to grow into a full Business OS, including ERP. It is also a course project and a showcase, so it comes with realistic sample data.

- One salesperson uses it every day. A few hundred records of each type is the most it needs to handle, so tables have no pagination.
- No other systems are involved.
- It has no sign-in, user accounts or several users; no AI features; no email, calendar or phone integrations; no currency but US dollars; no reports beyond the dashboard; no tags or custom fields; no changing the pipeline stages; no importing or exporting data.

## Records and rules

| Record | Fields | Required |
| --- | --- | --- |
| Organization | name, website, industry, notes | name |
| Contact | name, email, phone, job title, organization, status (lead, qualified, customer) | name, status |
| Deal | name, organization, main contact, stage, value (USD), probability, close date | name, organization, stage, value |
| Activity | type (note, call, email), contact or deal, description, date, follow-up date, done | type, one of contact or deal, description, date |

- A lead is a contact with the lead status. There is no separate list of leads.
- Stages are New, Qualified, Proposal, Negotiation, Won and Lost. Open deals are those in the first four.
- Value is in whole dollars, from zero to 1,000,000,000,000. Probability is a whole percent from 0 to 100. Emails are checked for a valid form when filled in. Dates are plain dates with no time zone. Text is trimmed, and a blank field is stored as empty.
- Each stage has a usual probability: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A deal takes its new stage's probability whenever the stage changes. A probability typed by hand, including one typed together with a new stage, stays until the next stage change.
- Moving a deal to Won or Lost sets its close date to today. A deal created as Won or Lost with no close date gets today. A Won or Lost deal keeps its close date if the field is left blank while editing. Moving it back to an open stage keeps that date, since the new expected date is unknown, so the deal shows as late until someone edits it.
- A deal's main contact is one of the contacts of the deal's organization. Changing the deal's organization clears a main contact that no longer fits, and so does moving the contact to another organization.
- A deal is late when it is open and its close date is before today.
- A deal with no main contact is flagged "Needs contact", however it got there, whether open or closed.
- Expected revenue is value times probability, summed over open deals.
- An activity belongs to exactly one contact or one deal.
- Every stage change is logged on the deal by itself, such as "Moved from Proposal to Negotiation". The entry is an activity of a system type, `stage_change`. People cannot add, edit or delete one, and it is never a follow-up.
- A follow-up is an activity with a follow-up date that is not done. It is overdue when that date is before today. Giving an activity a new follow-up date makes it not done.

### Deleting records

Deleting always asks first. The dialog names the record and what happens to the records linked to it, with counts from the server, for example "3 contacts and 2 deals will be kept but no longer belong to an organization".

- **Organization**: its contacts and deals are kept and show "No organization". Activities are untouched. The deal form requires an organization, so the next edit of such a deal means picking one.
- **Contact**: its activities are deleted with it. Deals where it is the main contact are kept and flagged "Needs contact".
- **Deal**: its activities are deleted with it, including stage changes.
- **Activity**: deleted on its own.

## Screens

Five sections: Dashboard (the landing page), Organizations, Contacts, Deals and Pipeline. An address that matches no screen says "Page not found."

### Tables

Organizations, Contacts and Deals each have a table with a search box, columns that sort by clicking their headings, an "Add" button, and edit and delete on each row. Search ignores case. Clicking a row opens the record's page.

| Table | Columns |
| --- | --- |
| Organizations | name, industry, website, number of contacts, number of open deals |
| Contacts | name, organization, job title, email, status. Has a filter by status |
| Deals | name, organization, main contact, stage, value, probability, close date. Late and "Needs contact" deals are marked in the row |

### Record pages

Each has the record's fields, with Edit and Delete.

- **Organization**: its contacts and its deals.
- **Contact**: the deals where they are the main contact, and a timeline. The timeline also shows activities on those deals, labelled with the deal name.
- **Deal**: a timeline.

Timelines are newest first. Activities are logged from a contact or deal page, and can be edited and deleted there. An edited activity stays on the record it belongs to. A follow-up can be marked done and reopened.

### Forms and messages

Adding and editing use a side panel that slides in from the right. Deleting uses a centered dialog. Both close on Escape or a click outside. Missing or invalid fields are reported in the form, and so are errors from the server. A screen whose data cannot be loaded says so rather than looking empty, and a record that no longer exists is reported as gone.

In the deal form the main contact list holds only the chosen organization's contacts, and changing the stage clears the probability so that the usual one applies. A new activity is dated today.

### Pipeline

- Six columns, one per stage, sharing the width (at least 190px each, so all six fit at 1440px) and scrolling sideways on narrower screens. A long column scrolls on its own.
- A card can be dropped anywhere in any column, including an empty one, and stays where it was dropped. Another column changes the deal's stage. The card moves at once; if the server refuses, it goes back and a message says why.
- Cards can be moved by mouse, touch or keyboard.
- A card shows the deal name (linking to the deal), organization, value, probability, main contact and close date. Late deals show the date in red with a "Late" tag. "Needs contact" deals carry that tag.
- The board head shows the value and expected revenue of open deals, and a strip splits the open value by stage. A column head shows the stage, card count and value, and for open stages the expected revenue. The figures change as soon as a card moves.
- "Add deal" sits in the page header and at the foot of each column. From a column, the stage is fixed to that column and the deal goes to the end of it.

### Dashboard

A headline, "Here is how sales are going.", and the date. Then four stat tiles: revenue won (Sea Green), open pipeline with the number of open deals (Marigold), expected revenue (Coral) and deals won (Cerulean, white text). Revenue won and deals won cover the current month and the five before it. A won deal counts in the month of its close date.

- **Revenue won by month**: line chart, ink line with a faint fill, value labels and a tooltip.
- **Open pipeline**: donut of open value by stage, with the total in the middle and a legend of each stage's value.
- **Deals won by month**: bar chart, Coral bars, each labelled with its count.
- **Sales funnel**: columns for New to Won. Each shows the value of deals now at that stage or any later one, Lost left out, because the path a deal took is not used.
- **Follow-ups**: overdue first, then upcoming, each with a link to its record and a "Mark done" button.
- **Recent activity**: the latest 10 activities, stage changes included, with a link to the record.
- **Needs contact**: deals with no main contact, largest first. Hidden when there are none.

All figures are worked out by the server and update after any change.

### Light and dark mode

Every screen has a toggle that switches between light and dark mode. It sits at the foot of the icon rail (in the bottom bar on phones), shows a sun or moon icon, and is named by tooltip and accessible label. Light is the default. The choice is remembered in the browser, so it survives a reload and a restart. The device's own dark mode setting is not followed.

The mode covers everything: screens, side panel, dialogs, form errors and other messages, charts and tooltips.

## Look and feel

The brand guidelines take priority over general design guidance. The layout follows mockup 3 (`docs/mockups/mockup-3-editorial.html`).

- **Type.** Instrument Sans for text. Instrument Serif for page titles. JetBrains Mono for numbers, money and dates. Base size 15px, table text 14px.
- **Color.** Colors are defined once, as tokens with a light and a dark value. In light mode the page is `#F0F4F5`, panels are white and ink is Midnight `#073B4C`. In dark mode the page is `#04232E`, panels, cards, the icon rail, side panel and dialogs are black, and ink is Sea Mist `#CDD8DB`. In both, panels have rounded corners, a soft shadow and no outline. In both modes the primary button is Sea Green with Midnight text, other buttons have ink text on the panel color in light mode and on Midnight in dark mode, so they show on black, and the delete confirmation button is Raspberry (darker in dark mode, see below) with white bold text.
- **Color as text.** Sea Green, Marigold and Coral are too light to use as text on white, so there they are fills only. In light mode, text that carries green, amber, coral or red meaning uses `#067A5E`, `#8A5A00`, `#B4452A` or `#C42A53`; dark mode uses lighter shades of the same four. Fills that carry Midnight or white text (tiles, buttons, the Accountable mark) look the same in both modes, except the two with white text: in dark mode the Cerulean tile is `#0B6A8A` and the delete confirmation button is `#C42A53`.
- **Contrast.** Text in dark mode meets WCAG AA: 4.5:1 for normal text and 3:1 for large text. The small note on the Cerulean tile is 13px white, which is low contrast in light mode only.
- **Stages.** New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean, Won Midnight (Sea Mist in dark mode), Lost grey `#8DA2A9`. Badges use a tinted fill with ink text and a colored dot; in dark mode the tints, including those of the pipeline columns, are dark. Contact statuses use the same fills: lead Coral, qualified Marigold, customer Sea Green. Raspberry is kept for alerts (late, overdue, needs contact), so a stage never looks like a warning.
- **Charts.** Labels where they fit, no 3D, no gradient fills, faint gridlines, 12px ink axis text. Color is never the only way to tell series apart. Tooltips have ink text on the panel color in light mode and on Midnight in dark mode, and sit above everything else.
- **Money** always carries its currency: "$48,000 USD" in tables, cards and totals, "$48k" on charts, which say "USD" alongside.
- **Tone.** Plain business English, short labels, no exclamation marks. Empty states say what to do.
- **Navigation.** A floating icon rail on the left with the Accountable mark, an icon for each section, named by tooltip and accessible label, and the mode toggle. The current section has an ink fill with its icon in the panel color.
- **Screen sizes.** Designed for 1280px and up; 1024px works. Below 720px (phones) the rail becomes a bottom bar, the page is one column, and tables and the board scroll inside their own panel.

## Design

### Running it

- `npm run dev` starts the backend and the frontend. `npm run seed` resets to sample data. `npm test` runs all the tests. `npm run check` runs every check and the tests, `npm run check:quick` leaves out the end-to-end tests, and `npm run format` fixes formatting. Prerequisites are in `docs/STATUS.md`.
- It works in the latest Chrome, offline. Fonts come from `@fontsource` packages, not from Google Fonts. Other browsers are not tested.
- Data is kept in a local SQLite file, `data/accountable.db`, so changes survive a refresh and a restart. `ACCOUNTABLE_DB` picks another file. `ACCOUNTABLE_TODAY` fixes the date the server treats as today. `ACCOUNTABLE_API` points the development server's proxy at another backend.

### Architecture

- `frontend/`: React, TypeScript, Vite. It talks JSON to the backend on `/api`, proxied by Vite, so there is no CORS setup. It uses TanStack Table, TanStack Query, React Router, dnd-kit and Recharts. The server decides what is today, late and overdue.
- `backend/`: FastAPI, SQLAlchemy Core with no raw SQL, SQLite. It listens on `127.0.0.1` and answers only to the host names `127.0.0.1` and `localhost`, since there is no sign-in. `db.py` holds the tables, `rules.py` the stage and date rules, `schemas.py` the input checks, `seed.py` the sample data, and `routers/` one file per record type and one for the dashboard.
- `e2e/`: Playwright Test.

### Data model

- `organizations`: id, name, website, industry, notes.
- `contacts`: id, name, email, phone, job_title, status, organization_id (nullable).
- `deals`: id, name, organization_id (nullable), contact_id (nullable), stage, value, probability, close_date (nullable), position (order within its stage).
- `activities`: id, type (note, call, email, stage_change), contact_id (nullable), deal_id (nullable), description, occurred_at, follow_up_date (nullable), done. A check allows exactly one of contact_id and deal_id.

Foreign keys are enforced, and each delete or move happens in one transaction.

### API

REST over JSON. List endpoints return everything, and the browser searches and sorts.

- `GET/POST /api/organizations`, `GET/PUT/DELETE /api/organizations/{id}`. The same for `contacts`, `deals` and `activities`.
- `GET /api/{record}/{id}/impact`: what the delete dialog needs.
- `GET /api/contacts/{id}/timeline`, `GET /api/deals/{id}/timeline`.
- `PATCH /api/activities/{id}/done` with `{done}`.
- `POST /api/deals/{id}/move` with `{stage, position}`. A stage change made in the edit form goes through the same code.
- `GET /api/dashboard`: all the dashboard's figures.
- `GET /api/health`: status and today's date.

Invalid input gives 422 and a missing record 404, with `{detail}`.

### Sample data

Written by `backend/seed.py` on the first start, and by `npm run seed`, with dates relative to the day it runs and a fixed random seed, so every reset has the same shape: 11 organizations across several industries, 30 contacts at every status, 32 deals at every stage (won and lost over past months, some expected ahead, some late, one with no main contact, one with a hand-set probability), and about 60 activities, with stage-change entries for later-stage deals and follow-ups upcoming, overdue and done.

## Testing

- pytest (`backend/tests/`): rules, records, deletes, moves, activities, dashboard figures, sample data.
- Vitest (beside the code in `frontend/src/`): formatting, totals, funnel, reordering, tables, forms, delete messages.
- Playwright (`e2e/tests/`), in installed Chrome, on its own ports and database files: starting, records, links and flags, pipeline, activities, dashboard, look, reset and restart, light and dark mode, small screens, server errors.
- `npm run check` also runs Prettier, ESLint (recommended JavaScript, TypeScript, React Hooks and accessibility rules) and `tsc` on the frontend; `ruff format`, `ruff check` and `ty` on the backend; and gitleaks on the history and the working folder, allowing `.env`. A function's cyclomatic complexity is at most 15. Backend and frontend unit test coverage is at least 80%.
- Passing tests is not enough. A change is also used in a real browser, with each screen checked by eye and no errors in the console.
