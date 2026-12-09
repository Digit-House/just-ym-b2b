# Change review view (shared before/after + changes sidebar + progress bar)

Frontend only, repo just-ym-b2b. Status: built on develop, uncommitted; browser-checked on staging data 2026-12-09 (src: unverified). Mockup: /private/tmp/claude-501/s/314028504531/scratchpad/ticket-diff-mockups/index-v3.html (look and layout source; changes below win).

## Decisions
- D1 One shared view replaces every diff display. Hosts: (H1) "Compare with supplier" diff-view toggle in the owner form (pages/admin/tickets/_components/TicketEditForm.tsx) and the editor form (pages/content/ContentTicketEdit.tsx, ContentFields.tsx:174, components/ContentDiffField.tsx:73); (H2) Supplier updates (pages/content/_components/SupplierUpdatesPanel.tsx:296,309; owner via components/OwnerReviewContext.tsx:393); (H3) History tab (TicketEditForm.tsx:679) and /audit-log (pages/admin/audit/AuditLog.tsx:119) via components/AuditLogList.tsx:46 and components/AuditTimeline.tsx:55,124,129, plus components/AuditSaveDiffModal.tsx; (H4) Save diff page pages/admin/tickets/edit/[id]/TicketSaveDiff.tsx:56-67 (route App.tsx:139-147).
- D2 Cards: normal font, two labelled blocks side by side (stacked < 760px). Labels: H1 "Supplier original" / "Current"; H2 "Your text" / "Supplier text"; H3-H4 "Before" / "After". Removed words: light red + strikethrough; added: light green + bold (jsdiff diffWords, as components/DiffView.tsx:2,89 does). One plain summary line per card ("3 sentences changed, 1 sentence added", "3 items changed", "Image replaced", "THB 1,200 → THB 1,350 (+150)"). Lists: Added / Removed / Changed lines. Package rows as a label/value table. No monospace, line numbers, +/- gutters or diffstat squares.
- D3 Sidebar "Changes" on the right: folder tree grouped by form tab category in form order (owner: Basic Info, Details, Location, Media, Operating Hours, Pricing & Packages, Related Tickets; editor: its own tab names, ContentTicketEdit.tsx:520-526). Folder row: chevron, name, count ("2 left" / check when all done). Line: field name + short plain summary; long text summaries are cut around the first changed words (never two identical truncated strings). Click a line: switch tab if needed, scroll to the card, brief highlight. Current card marked in the tree while scrolling. Expand all / Collapse all. Filter Open / Done / All. Sticky while the page scrolls.
- D4 Sidebar DEFAULT COLLAPSED to a thin rail showing the change count and an open button. Open/closed and folder fold state saved in localStorage (one key for the sidebar, per user device). 390px: a "Changes (N)" button opens the same tree in a bottom sheet.
- D5 Progress bar on EVERY host (H1-H4), sticky above the cards: "X of N done" + bar + Prev + Next + "Next unreviewed". H2: done = resolved (server state: Keep mine / Use supplier / Merge / image pick); resolved cards fold to one line "Used supplier ✓ <field>  Undo" where an undo exists today, else no Undo. H1, H3, H4: done = viewed; label "X of N viewed". A card becomes viewed when the user ticks its "Viewed" box, clicks Next/Prev from it, or clicks it in the sidebar. Viewed state lives only in localStorage, key = host + ticket id + (saveId for H3/H4 | a hash of the baseline/current values for H1) so a new change resets it. Keyboard: j / k = Next / Prev, n = Next unreviewed, ignored while focus is in an input, textarea or contenteditable.
- D6 Existing actions and data flow unchanged: same GraphQL queries/mutations (graphql/contentEditorReview.ts), same Save behaviour, same role guards. The shared view takes an actions slot; each host passes its own buttons. Only presentation changes.
- D7 Zero changes: no bar, no sidebar, an empty state "No changes".

## Anti-goals
- N1 No API, GraphQL document or schema change; no change to mutation inputs.
- N2 CONTENT_EDITOR never sees sell, nett or markup prices (existing rule) and gets no History, audit log or save diff (owner only, routes/ProtectedRoute.tsx:18,32-39).
- N3 Viewed state is never sent to the server.
- N4 H3/H4 are read-only: no mutation reachable (existing N-r3-4).
- N5 H1 Save never writes the supplier baseline (existing N11).
- N6 No change to the booking list or any page outside these hosts.

## I/O examples
| ID | Input | Expected |
|---|---|---|
| R1 | Owner opens Supplier updates, 12 pending | Sidebar is a rail "12"; bar "0 of 12 done"; Use supplier on card 1 → card folds, bar "1 of 12 done", page scrolls to the next open card |
| R2 | Editor opens Supplier updates with price-only updates pending | Price changes absent from cards, sidebar and count; no THB/sell/nett/markup text |
| R3 | Owner opens History, picks a save with 3 fields | Cards Before/After; bar "0 of 3 viewed"; Next twice → "2 of 3 viewed"; reload → still 2 of 3 |
| R4 | Owner opens /admin-tickets/edit/:id/save/:saveId | Same view read-only, bar "0 of N viewed", no action buttons |
| R5 | Owner or editor turns on Compare with supplier | Only fields that differ from the baseline get cards; bar counts viewed; editing Current + Save works as before |
| R6 | Ticket with no changes on any host | Empty state "No changes", no bar, no sidebar |
| R7 | 390px wide, any host | No horizontal scroll; "Changes (N)" opens the bottom sheet |
| R8 (most likely misread) | First visit vs after opening the sidebar and reloading | First visit: collapsed. After the user opens it: stays open on reload (saved choice wins over the default) |

## Access
| Role | H1 | H2 | H3 History / audit log | H4 Save diff |
|---|---|---|---|---|
| OWNER | yes | yes (resolve) | yes, read-only | yes, read-only |
| CONTENT_EDITOR | yes (no prices) | yes (resolve, no prices) | refused (ProtectedRoute.tsx, AuditLogList.tsx:15 owner-only API) | refused (admin-tickets OWNER only) |
| Others | refused | refused | refused | refused |

## Checks
No test runner in just-ym-b2b. Planned: `npx tsc --noEmit` error count not above the develop baseline; `vite build` exit 0. Results and R1-R8 pass/fail: unverified (src: unverified). Browser check on staging data 2026-12-09 (src: unverified).

## Assumptions
- "Edit changes" in the request = H1 (diff view in the edit form).
- Viewed state per device is enough (no cross-device sync).

## Build notes
Build facts (shared code, history, save diff, compare, long text, progress, sidebar): see change-review-view-build.md.
