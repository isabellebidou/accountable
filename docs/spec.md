# Spec: Accountable

What the product is and does today, built on the stack in `docs/TECH_STACK.md` and the brand skill (`.claude/skills/brand/SKILL.md`).

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a sales CRM that a small team shares on the web. It is meant to grow into a full Business OS, including ERP. It is also a course project and a showcase, so it comes with realistic sample data.

- A small team uses it every day. Everyone signs in and works on the same records, and each record shows who added it. A few hundred records of each type is the most it needs to handle, so tables have no pagination.
- It uses Supabase for sign-in and the database, and runs on Render. No other systems are involved.
- It has no sign-up page, password reset or sign-in with Google or magic links; no roles or permissions; no AI features; no email, calendar or phone integrations; no currency but US dollars; no reports beyond the dashboard; no tags or custom fields; no changing the pipeline stages; no importing or exporting data.

## Screens

Five sections: Dashboard (the landing page), Organizations, Contacts, Deals and Pipeline. A top bar holds a search box and a user menu. Signed out, every address shows the sign-in screen. Signed in, an address that matches no screen says "Page not found."

## Areas

| File | What it covers |
| --- | --- |
| [accounts](specs/accounts.md) | Signing in and out, the user menu, who added and changed records |
| [search](specs/search.md) | The search box in the top bar |
| [organizations](specs/organizations.md) | Fields, table, record page and deleting |
| [contacts](specs/contacts.md) | Fields, leads, table, record page and deleting |
| [deals](specs/deals.md) | Fields, stages, probability, close dates, late and "Needs contact", expected revenue, table, record page, form |
| [activities](specs/activities.md) | Notes, calls and emails, stage-change entries, follow-ups, timelines |
| [pipeline](specs/pipeline.md) | The board: columns, cards, dragging, totals |
| [dashboard](specs/dashboard.md) | Stat tiles, charts, follow-ups, recent activity |
| [shared](specs/shared.md) | Value checks, working together, and what tables, record pages, forms and deleting have in common |
| [look-and-feel](specs/look-and-feel.md) | Type, color, charts, money, tone, navigation, top bar, screen sizes, themes |
| [technical](specs/technical.md) | Running it, deploying, architecture, data model, API, sample data |
| [testing](specs/testing.md) | Test suites and checks |
