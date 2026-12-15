# Deals

## Record and rules

| Record | Fields | Required |
| --- | --- | --- |
| Deal | name, organization, main contact, stage, value (USD), probability, close date | name, organization, stage, value |

- Stages are New, Qualified, Proposal, Negotiation, Won and Lost. Open deals are those in the first four.
- Each stage has a usual probability: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A deal takes its new stage's probability whenever the stage changes. A probability typed by hand, including one typed together with a new stage, stays until the next stage change.
- Moving a deal to Won or Lost sets its close date to today. A deal created as Won or Lost with no close date gets today. A Won or Lost deal keeps its close date if the field is left blank while editing. Moving it back to an open stage keeps that date, since the new expected date is unknown, so the deal shows as late until someone edits it.
- A deal's main contact is one of the contacts of the deal's organization. Changing the deal's organization clears a main contact that no longer fits, and so does moving the contact to another organization.
- A deal is late when it is open and its close date is before today.
- A deal with no main contact is flagged "Needs contact", however it got there, whether open or closed.
- Expected revenue is value times probability, summed over open deals.

## Table

| Table | Columns |
| --- | --- |
| Deals | name, organization, main contact, stage, value, probability, close date. Late and "Needs contact" deals are marked in the row |

## Record page

- **Deal**: a timeline.

## Form

In the deal form the main contact list holds only the chosen organization's contacts, and changing the stage clears the probability so that the usual one applies.

## Deleting

- **Deal**: its activities are deleted with it, including stage changes.
