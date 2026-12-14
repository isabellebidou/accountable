# Activities

## Record and rules

| Record | Fields | Required |
| --- | --- | --- |
| Activity | type (note, call, email), contact or deal, description, date, follow-up date, done | type, one of contact or deal, description, date |

- An activity belongs to exactly one contact or one deal.
- Every stage change is logged on the deal by itself, such as "Moved from Proposal to Negotiation". The entry is an activity of a system type, `stage_change`. People cannot add, edit or delete one, and it is never a follow-up.
- A follow-up is an activity with a follow-up date that is not done. It is overdue when that date is before today. Giving an activity a new follow-up date makes it not done.

## Timelines

Timelines are newest first, and each entry shows who added it. Activities are logged from a contact or deal page, and can be edited and deleted there. An edited activity stays on the record it belongs to. A follow-up can be marked done and reopened.

## Form

A new activity is dated today.

## Deleting

- **Activity**: deleted on its own.
