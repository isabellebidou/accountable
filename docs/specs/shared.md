# Shared behaviour

What applies to more than one record type.

## Values

- Value is in whole dollars, from zero to 1,000,000,000,000. Probability is a whole percent from 0 to 100. Emails are checked for a valid form when filled in. Dates are plain dates with no time zone. Text is trimmed, and a blank field is stored as empty.

## Tables

Organizations, Contacts and Deals each have a table with a search box, columns that sort by clicking their headings, an "Add" button, and edit and delete on each row. Search ignores case. Clicking a row opens the record's page.

## Record pages

Each has the record's fields, with Edit and Delete, and shows who added the record and who last changed it (see `accounts.md`).

## Working together

A screen shows other people's changes when it is loaded again. It does not update by itself. When two people edit the same record, the later save wins. Today is the server's date, the same for everyone; on Render that is the date in UTC.

## Forms and messages

Adding and editing use a side panel that slides in from the right. Deleting uses a centered dialog. Both close on Escape or a click outside. Missing or invalid fields are reported in the form, and so are errors from the server. A screen whose data cannot be loaded says so rather than looking empty, and a record that no longer exists is reported as gone.

## Deleting records

Deleting always asks first. The dialog names the record and what happens to the records linked to it, with counts from the server, for example "3 contacts and 2 deals will be kept but no longer belong to an organization".
