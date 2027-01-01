# Dashboard (owner insights and reseller sales)

Last Updated: 2027-01-01

Status: panel built on `develop`, not committed. Needs the API with `shopInsights(from, to)`, `shopTraffic` and `mySales` first; on an older API the page says the server needs an update.

- One menu item "Dashboard" at `/`. Owner: shop numbers. Reseller: own sales. Content editor: redirected to `/content-tickets`. `/insights` redirects to `/` with its query.
- Period: `?period=7d|30d|month|lifetime` or `?from=&to=` (max 366 days); default 30 days; old `?days=` still works. All days are Bangkok days.
- Both pages export CSV for the chosen period (reseller: own sales only).
- Owner: revenue, profit, a separate reseller sales card (not part of the other numbers; profit never shows to resellers), orders, tickets, views, trend, steps to payment card, tickets, world map and top countries, devices, new and returning customers, destinations, booking lead time, searches, payments, website visitors.
- Steps to payment card (`pages/admin/insights/_components/StepsCard.tsx`): directly after the trend chart. All website visitors, also those who refused cookies; tickets only; no app. Shows "Counted since <day>", or "Nothing counted yet" before the first count.
- Owner numbers leave out reseller orders. Amounts are THB.

| Case | What the user sees |
|---|---|
| Ticket with fewer than 20 views | A dash, "Too few views" |
| 50 or more views and no order | "Viewed, not bought" |
| Nothing in the period before | "New" |
| Switching the period | Old numbers dimmed until the new ones arrive |
| Request failed | "Couldn't load the numbers" with "Try again" |
| Visitor analytics not connected | "Not connected yet" on that card only |
| Visitor analytics failed | "Website visitors could not be loaded." with "Retry" |
| Lifetime | From the first order to today; no comparison; chart per month; "returning" means more than one paid order |
| No location data | A note that location is collected from now on |
| Steps to payment, no count yet | "Nothing counted yet" |
| Steps to payment, counting | "Counted since <day>" |

Code: `pages/web/dashboard/`, `pages/admin/insights/`, `lib/{period,home,geo,dashboard,insights}.ts`, `graphql/insights.ts`. Tests: `node --test lib/__tests__/dashboard.test.ts`.
