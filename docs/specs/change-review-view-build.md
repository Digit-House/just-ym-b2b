# Change review view: build notes

Part of change-review-view.md. Facts from the build; the spec's Decisions and I/O examples still hold where not contradicted here.

## Build notes
- Shared code in components/change-review/: ChangeReview, ChangeCard, SaveReview, saveItems, h1Items, helpers, useViewed, context, types, ImageChangeCards. (src: components/change-review/, 2026-12-09)
- History "Review N changes" opens AuditSaveDiffModal: Prev/Next save over the loaded list, plus an "Open as page" link. (src: components/AuditSaveDiffModal.tsx, 2026-12-09)
- Inline expander and old "Show in diff" navigation removed. (src: unverified)
- Escape and backdrop click close the modal (ModalWrapper closeOnBackdrop prop). (src: unverified)
- Save diff page (TicketSaveDiff.tsx) shows only changed fields in the shared view. (src: pages/admin/tickets/edit/[id]/TicketSaveDiff.tsx, 2026-12-09)
- The save diff page no longer renders the locked TicketEditForm, OtherChanges or SaveDiffProvider (removed). (src: pages/admin/tickets/edit/[id]/TicketSaveDiff.tsx, 2026-12-09)
- Non-form fields (status etc.) go to an "Other" folder; currency changes get a card. (src: unverified)
- Compare view: unchanged fields show only the Current control, full width, plus a "Same as supplier" pill. (src: unverified)
- Changed wide list fields (arrays, termsAndConditions) stack Supplier original above Current. (src: unverified)
- Long text shows only changed sentences or lines plus one neighbour, "… N unchanged lines" expanders, and "Show full text". (src: unverified)
- same() in helpers.ts ignores null, "", {}, [], markup and extra spaces. (src: components/change-review/helpers.ts, 2026-12-09)
- saveItems.ts and h1Items.ts drop no-difference cards; Supplier updates keep them so a pending update stays resolvable. (src: components/change-review/saveItems.ts, h1Items.ts, 2026-12-09)
- First card is current on mount; Next, Prev and Next unreviewed mark the card left as viewed. (src: unverified)
- Ticking Viewed moves to the next unviewed card. Next unreviewed is disabled when no other card is open. (src: unverified)
- Sidebar defaults collapsed; the open choice is saved in localStorage. (src: unverified)
- Viewed marks are saved per device only, never sent to the server (N3). (src: unverified)

## Navigation
- Sticky bar sits 8px under the measured app header (Header.tsx data-app-header, ResizeObserver). (src: Header.tsx, 2026-12-09)
- In the history pop-up the bar sticks at the top of the [data-review-scroll] body. (src: ModalWrapper.tsx, 2026-12-09)
- Scroll container is the closest [data-review-scroll], else the window. Overflow-based lookup picked inner boxes and broke jumps. (src: handoff payload, 2026-12-09)
- Jump target is the field's [data-review-anchor] wrapper only when it holds one card; else the card article. (src: ContentFields.tsx FieldFrame, 2026-12-09)
- After scrollend or 450 ms the real gap is measured and corrected. (src: handoff payload, 2026-12-09)
- Scroll spy changes the current card only within 600 ms of user input (wheel, touch, pointer, scroll keys). (src: handoff payload, 2026-12-09)
- Programmatic scrolls never change the current card. (src: handoff payload, 2026-12-09)
- Bottom spacer is 100% of the window or pop-up body height, so the last cards reach the bar. (src: handoff payload, 2026-12-09)
- ChangeCard resolves the review's own item via review.find(id), so Viewed, sidebar check and counter agree. (src: ChangeCard, 2026-12-09)
- Embedded cards had no version and showed unticked; resolving by id fixes this. (src: ChangeCard, 2026-12-09)
- Browser check on staging data: Next/Prev order exact both ways, gaps 6-16px, counter +1 per card, Viewed tick moves to next unviewed. (src: browser check, staging data, 2026-12-09)
- Build check: tsc 15 errors (baseline); vite build 0. (src: handoff payload, 2026-12-09)
