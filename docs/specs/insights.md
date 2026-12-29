# Owner insights page

Last Updated: 2026-12-25

Status: built on `feat/insights`, not merged. Needs the API with `shopInsights` first; on an older API the page says the server needs an update.

- Route `/insights`, menu item "Insights", owner only (`types/navitem.type.ts`; the API refuses everyone else too).
- Shows revenue, paid orders, tickets sold and ticket views against the period before, a chart per day, tickets, top searches, searches without a result, and payment success per method.
- Period 7, 30 or 90 days is kept in the address (`?days=`); anything else falls back to 30.
- Reseller orders are not included. Amounts are THB. Days are Bangkok days.

| Case | What the owner sees |
|---|---|
| Ticket with fewer than 20 views | A dash, "Too few views" |
| 50 or more views and no order | "Viewed, not bought" |
| Nothing in the period before | "New" |
| Switching the period | Old numbers dimmed until the new ones arrive |
| Request failed | "Couldn't load the numbers" with "Try again" |

Code: `pages/admin/insights/`, `lib/insights.ts`, `graphql/insights.ts`. Tests: `node --test lib/__tests__/insights.test.ts`.
