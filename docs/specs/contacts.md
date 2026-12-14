# Contacts

## Record

| Record | Fields | Required |
| --- | --- | --- |
| Contact | name, email, phone, job title, organization, status (lead, qualified, customer) | name, status |

- A lead is a contact with the lead status. There is no separate list of leads.

## Table

| Table | Columns |
| --- | --- |
| Contacts | name, organization, job title, email, status. Has a filter by status |

## Record page

- **Contact**: the deals where they are the main contact, and a timeline. The timeline also shows activities on those deals, labelled with the deal name.

## Deleting

- **Contact**: its activities are deleted with it. Deals where it is the main contact are kept and flagged "Needs contact".
