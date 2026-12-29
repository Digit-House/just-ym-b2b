/** The internal booking status decided by the API (OWNER only). Pages read this, never the raw flags. */
export type BookingOpsStatus =
  | "AWAITING_PAYMENT"
  | "CHECKOUT_FAILED"
  | "PAYMENT_FAILED"
  | "EXPIRED"
  | "HELD_LOW_CREDIT"
  | "HELD_SUPPLIER_ERROR"
  | "NEEDS_TICKET"
  | "TICKET_FILE_PROBLEM"
  | "PAID_NOT_BOOKED"
  | "WAITING_SUPPLIER"
  | "NEEDS_CONFIRMATION"
  | "TICKET_SENT"
  | "IN_SECURITY_REVIEW"
  | "REFUND_IN_PROGRESS"
  | "REFUNDED";

/** Owner work lists: HELD = no ticket yet, act now (red); NEEDS_CONFIRMATION = only the confirm is left (yellow). */
export type BookingOpsGroup = "HELD" | "NEEDS_CONFIRMATION";

export type OpsAction = "resume" | "refund" | "attach" | "upload";

type Info = {
  label: string;
  tone: "red" | "yellow" | "blue" | "green" | "violet" | "gray";
  /** What happened. */
  what: string;
  /** What the owner does next; empty = nothing to do. */
  next: string;
  /** Buttons shown for this status. The API refuses the others. */
  actions: OpsAction[];
};

export const OPS_STATUS: Record<BookingOpsStatus, Info> = {
  HELD_LOW_CREDIT: {
    label: "Held: low credit",
    tone: "red",
    what: "The customer paid, but supplier credit was too low to book.",
    next: "Top up and press Resume. Or upload the ticket, add a supplier ref, or refund.",
    actions: ["resume", "upload", "attach", "refund"],
  },
  HELD_SUPPLIER_ERROR: {
    label: "Held: supplier error",
    tone: "red",
    what: "The customer paid, but the supplier did not take the booking.",
    next: "Press Resume to try again. Or upload the ticket, add a supplier ref, or refund.",
    actions: ["resume", "upload", "attach", "refund"],
  },
  NEEDS_TICKET: {
    label: "Held: needs ticket",
    tone: "red",
    what: "The customer paid. This booking was never sent to the supplier.",
    next: "Book it by hand, then upload the ticket or add the supplier ref.",
    actions: ["upload", "attach"],
  },
  TICKET_FILE_PROBLEM: {
    label: "Held: ticket file problem",
    tone: "red",
    what: "The supplier booking is done, but its ticket file could not be saved.",
    next: "Upload a clean ticket PDF.",
    actions: ["upload"],
  },
  PAID_NOT_BOOKED: {
    label: "Held: not booked",
    tone: "red",
    what: "The customer paid, but nothing is booked.",
    next: "Upload the ticket or add the supplier ref.",
    actions: ["upload", "attach"],
  },
  NEEDS_CONFIRMATION: {
    label: "Needs confirmation",
    tone: "yellow",
    what: "The ticket is ready. The customer does not have it yet.",
    next: "Check the ticket, then press Confirm Booking to email it.",
    actions: [],
  },
  WAITING_SUPPLIER: {
    label: "Waiting for supplier ticket",
    tone: "blue",
    what: "Booked with the supplier. The ticket is on its way.",
    next: "",
    actions: [],
  },
  TICKET_SENT: { label: "Ticket sent", tone: "green", what: "The ticket is confirmed and sent to the customer.", next: "", actions: [] },
  AWAITING_PAYMENT: { label: "Awaiting payment", tone: "gray", what: "The customer has not paid yet.", next: "", actions: [] },
  CHECKOUT_FAILED: { label: "Checkout failed", tone: "gray", what: "Checkout stopped before the customer could pay. No money was taken.", next: "", actions: [] },
  PAYMENT_FAILED: { label: "Payment failed", tone: "gray", what: "The payment did not go through.", next: "", actions: [] },
  EXPIRED: { label: "Expired", tone: "gray", what: "The customer did not pay in time.", next: "", actions: [] },
  IN_SECURITY_REVIEW: {
    label: "Security check",
    tone: "violet",
    what: "The customer paid, but the security check stopped this booking.",
    next: "Decide on the Payment review page. If it was rejected, refund the payment.",
    actions: [],
  },
  REFUND_IN_PROGRESS: {
    label: "Refund in progress",
    tone: "violet",
    what: "The refund was sent, but it is not confirmed yet.",
    next: "Card: this updates by itself. MMQR: check the payment portal, then confirm the refund here.",
    actions: [],
  },
  REFUNDED: { label: "Refunded", tone: "violet", what: "The money went back to the customer.", next: "", actions: [] },
};

/** Unknown = a status added to the API after this build: show nothing rather than crash. */
export const opsInfo = (s?: string | null): Info | null => (s && OPS_STATUS[s as BookingOpsStatus]) || null;

export const isHeldStatus = (s?: string | null) => opsInfo(s)?.tone === "red";
