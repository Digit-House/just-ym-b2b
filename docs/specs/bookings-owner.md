---
feature: bookings-owner
status: built
touches: {tables: [], routes: [], files: [pages/web/booking/Bookings.tsx, TicketLogDialog.tsx, lib/ticketLog.ts], env: []}
parts: []
updated: 2027-01-01
---
# Owner bookings list

## Rules
- Flow: owner Bookings filters: Payment status, Tickets (All/Locked), Confirmation, Booked (src: pages/web/booking/Bookings.tsx, 2027-01-01).
- Edge: Tickets=Locked sets Payment status to All; a refunded booking can be locked.
- Edge: Tickets=Locked turns Confirmation off.
- Edge: Confirmation=Needs confirmation turns Tickets Locked off; it is a different query.
- Flow: TicketLockPanel on booking page (ticket and hotel) has "Ticket log" button; opens TicketLogDialog.
- Flow: TicketLogDialog views: Opened, Blocked, Emails, Everything; 50 per page (src: TicketLogDialog.tsx, 2027-01-01).
- Flow: ticket log text comes from lib/ticketLog.ts (src: lib/ticketLog.ts, 2027-01-01).

## Decisions
D1: No sidebar item for ticket log; user decision, why unstated; date unverified
