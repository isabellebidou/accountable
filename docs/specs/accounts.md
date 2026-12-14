# Accounts

## Signing in

- Signed out, every address shows the sign-in screen: the Accountable mark, the title "Sign in", email, password and a "Sign in" button. After signing in, the person sees the address they asked for.
- A wrong email or password is reported in the form as "Wrong email or password." If Supabase cannot be reached, the form says so.
- There is no sign-up page and no password reset. People are added in Supabase's dashboard, and sign-ups are turned off there.
- The browser stays signed in across reloads and restarts until the person signs out. If the sign-in stops being valid, the sign-in screen returns.
- Everyone signed in sees and can change the same records. There are no roles or permissions.

## User menu

- A round button with the person's initials sits at the right of the top bar, named by tooltip and accessible label with their email address. The initials are the first letters of the first two parts of the email before the @, split at dots, hyphens, underscores and plus signs: "jane.doe@example.com" is "JD", "sam@example.com" is "S".
- The menu holds the theme, with Light, Dark and System and the current choice marked, and "Sign out". It closes on Escape or a click outside.

## Who added and changed records

- Every organization, contact, deal and activity records who added it and who last changed it. A person is shown by their email address.
- A new record was last changed by whoever added it. Saving it in a form, moving a deal to another stage, and marking a follow-up done or reopening it are changes. Reordering cards within a column is not, and neither is a change that follows from editing or deleting another record.
- A stage-change entry is added by the person who moved the deal.
- Sample data shows as added and last changed by "Sample data".
- Organization, contact and deal pages show "Added by" and "Last changed by". Each timeline entry shows who added it. Tables, pipeline cards and the dashboard show neither.
