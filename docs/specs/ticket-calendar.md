---
feature: ticket-calendar
status: built 2026-12-23
touches: {tables: [], routes: ["GraphQL query ticketCalendar(data:{productId,dateFrom,dateTo})"], files: ["lib/ticketCalendar.ts", "lib/__tests__/ticketCalendar.test.ts", "pages/web/ticket/detail/useTicketCalendar.ts", "pages/web/ticket/detail/useTicketDetail.tsx", "pages/web/ticket/detail/TicketDetail.tsx", "pages/web/ticket/detail/_components/DatePicker.tsx", "pages/web/ticket/detail/_components/SevenDayPicker.tsx", "pages/web/ticket/detail/_components/ProductionOptionSelecter.tsx", "graphql/product.ts", "graphql/type-query/product.ts", "types/product.type.ts"], env: []}
parts: []
updated: 2026-12-23
---
## Rows

Browser = production build, Meridian Cruise 2, 1280 px and 390 px, 2026-12-23 (src: handoff). R1 and N2 ran before the later-month search was removed; rerun unverified.

| ID | case | input | expected | check | result |
|---|---|---|---|---|---|
| R1 | open on first bookable day | first open day 27 Dec | strip starts 27 Dec; options requested once, for 27 Dec | browser | pass (before change) |
| R2 | closed day | 24 and 25 Dec, CLOSED | "Closed"; disabled in strip and See More | browser | pass |
| R3 | sold-out day | 23 and 26 Dec, SOLD_OUT | "Sold out"; disabled in strip and See More | browser | pass |
| R4 | agent pick | agent picks day, then late answer lands | pick not moved | SevenDayPicker.tsx:52, 61-63 | unverified |
| R5 | helper unit tests | 3 node tests | pass | lib/__tests__/ticketCalendar.test.ts:13, 20, 34 | pass 3/3 |
| R6 | newest options answer | pick A, then B | only B lands | useTicketDetail.tsx:91, 100, 107 | unverified |
| R7 | nothing open in the 2 loaded months | ticket 696f374de7f923b345648ad2: all days closed or sold out | strip starts on first day, marked Sold out; pick not moved | SevenDayPicker.tsx:53, 92 | pass: strip 23 to 29 Dec all Sold out and disabled, no crash, one ticketCalendar request (browser, 2026-12-23, src: handoff); pick not moved unverified |
| R8 | sold-out pick, no packages | picked day has no options | EmptyState "No packages available"; "This date is sold out. Please choose another date." | ProductionOptionSelecter.tsx:74-81; TicketDetail.tsx:100 | pass: title "No packages available" shown for ticket 696f374de7f923b345648ad2; never in 214 samples over 8 s while open ticket packages loaded (browser, production build, 1280 and 390 px, 2026-12-23, src: handoff); description text unverified |
| R9 | later month opened in calendar | visitor opens a month past the 2 loaded | that month loads once; strip starts on pick | browser | unverified |
| N1 | **MOST MISREAD**: unknown day | isComplete=false, query error, or API without query | day stays clickable; no toast | useTicketCalendar.ts:74-76 | partial: API without query (400) pass, page opens, no toast, other day picked (src: handoff, 2026-12-23); isComplete=false unverified |
| N2 | closed day clicked by force | forced click on 24 or 25 Dec | pick stays 27 Dec | browser | pass (before change) |

## Rules

- Flow: `getTicketCalendar` runs GET_TICKET_CALENDAR, fetchPolicy no-cache (src: graphql/product.ts:211-218; graphql/type-query/product.ts:173-184)
- Flow: one request covers firstDay to end of next month (src: lib/ticketCalendar.ts:24-28)
- Flow: firstDay = venue today + first option advanceBooking.day (src: SevenDayPicker.tsx:24-31)
- Flow: first open day = first open day from firstDay to end of next month; null when none (src: useTicketCalendar.ts:121; lib/ticketCalendar.ts:51-56)
- Flow: auto-pick = first open day, else firstDay; strip starts at stripStart(firstDay, pick) (src: SevenDayPicker.tsx:53-57)
- Flow: ready on answer or after 2 s (src: useTicketCalendar.ts:15, 97-100)
- Flow: later month loads only when visitor picks it in the calendar, once per month (src: SevenDayPicker.tsx:68-72; useTicketCalendar.ts:102-108)
- Rule: blockedDate day = CLOSED and wins over API (src: lib/ticketCalendar.ts:33-40)
- Rule: stripStart: strip starts on the pick, moved back so it ends on the last day of its loaded month (src: lib/ticketCalendar.ts:30-35)
- Rule: auto-pick kept while its day stays open or is still the next pick (src: SevenDayPicker.tsx:54-55)
- Rule: agent pick never moved by auto-pick; late answer only moves the auto-pick (src: SevenDayPicker.tsx:52, 61-63)
- Rule: calendar pick re-centers the strip only when the day is not visible (src: SevenDayPicker.tsx:70)
- Rule: See More range = firstDay month to one year after firstDay (src: DatePicker.tsx:68-70)
- Edge: nothing open in the 2 loaded months: firstDay auto-picked, shown Sold out (src: SevenDayPicker.tsx:53, 92, 114)
- Edge: failed or incomplete month asked again only when visitor opens it again (src: useTicketCalendar.ts:80, 102-108)
- Edge: calendar failure logs console.error only, no toast (src: useTicketCalendar.ts:74-76)
- Rule: picked day keeps selected highlight when closed or sold out; pill says "Closed" for CLOSED, else "Sold out" (src: SevenDayPicker.tsx:89-93, 100-115)
- Edge: picked day with no packages: pill "Sold out", day stays enabled (src: SevenDayPicker.tsx:91, 93)
- Edge: picked day with no packages shows EmptyState "No packages available", description "This date is sold out. Please choose another date." (src: ProductionOptionSelecter.tsx:74-81; TicketDetail.tsx:91, 100)
- Edge: options answer for an older pick is dropped (src: useTicketDetail.tsx:91, 100, 107)

## Limits

- Browser check: production build, product Meridian Cruise 2 (src: handoff, 2026-12-23)
- Stand-in login used, not a real agent login (src: handoff, 2026-12-23)
- Prices show 0: public data has no agent price (src: handoff, 2026-12-23)
- Checks: tsc 0, production build 0, node --test 3/3 (src: handoff, 2026-12-23)
- Calendar slower than 2 s: page opens on firstDay, then moves; second options request (unverified live)

## Risks

- Calendar answer slower than 2 s → page opens on firstDay, then moves → not run → unverified
- Old API without the query → page opens, other days clickable → N1 partial → pass; isComplete=false not run
- Picked sold-out pill stays enabled, unlike calendar sold-out → R3 covers calendar days only → open
- Nothing open in 2 loaded months → first day shown Sold out → R7 → pass; pick not moved unverified
- Later month after failure → asked again only on visitor pick → R9 → unverified
