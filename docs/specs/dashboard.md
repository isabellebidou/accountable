# Dashboard

A headline, "Here is how sales are going.", and the date. Then four stat tiles: revenue won (Sea Green), open pipeline with the number of open deals (Marigold), expected revenue (Coral) and deals won (Cerulean, white text). Revenue won and deals won cover the current month and the five before it. A won deal counts in the month of its close date.

- **Revenue won by month**: line chart, ink line with a faint fill, value labels and a tooltip.
- **Open pipeline**: donut of open value by stage, with the total in the middle and a legend of each stage's value.
- **Deals won by month**: bar chart, Coral bars, each labelled with its count.
- **Sales funnel**: columns for New to Won. Each shows the value of deals now at that stage or any later one, Lost left out, because the path a deal took is not used.
- **Follow-ups**: overdue first, then upcoming, each with a link to its record and a "Mark done" button.
- **Recent activity**: the latest 10 activities, stage changes included, with a link to the record.
- **Needs contact**: deals with no main contact, largest first. Hidden when there are none.

All figures are worked out by the server and update after any change.
