# Search

- A search box in the top bar, on every screen once signed in, finds organizations, contacts and deals by part of their name. Its placeholder is "Search organizations, contacts and deals".
- Case is ignored, for accented letters too, and the results are the same on SQLite and Postgres. Every character typed is matched as itself.
- Results appear under the box as you type, grouped into Organizations, Contacts and Deals, up to five of each in name order. With none, it says "No matches. Try another part of the name."
- Choosing a result, by click or with the arrow keys and Enter, opens the record's page and clears the box. Escape or a click outside closes the results.
- The search boxes on the tables are separate and filter only their own table.
