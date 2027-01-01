type Row = {
  kind: string;
  actorName?: string | null;
  guestId?: string | null;
  userAgent?: string | null;
  targetEmail?: string | null;
  reason?: string | null;
};

const KIND_TEXT: Record<string, string> = {
  LINK_ISSUED: "Link created",
  VIEW_LIST: "Seen in booking list",
  VIEW_DETAIL: "Booking page opened",
  VOUCHER_FETCH: "Voucher opened",
  DOWNLOAD: "Ticket opened",
  EMAIL_SENT: "Ticket email sent",
  RESEND: "Ticket email sent again",
  DENIED: "Blocked",
};

const BLOCK_TEXT: Record<string, string> = {
  expired: "link expired",
  locked: "tickets locked",
  fraud_signal: "card fraud warning",
  dispute: "card dispute",
  cancelled: "booking cancelled",
  not_paid: "not paid",
  not_confirmed: "not confirmed yet",
  not_found: "booking not found",
  no_object: "no ticket file",
  presign_failed: "file could not be opened",
  resend_email_mismatch: "email does not match",
};

export const logAction = (r: Row): string => {
  const text = KIND_TEXT[r.kind] ?? r.kind;
  return r.kind === "DENIED" && r.reason ? `${text}: ${BLOCK_TEXT[r.reason] ?? r.reason}` : text;
};

/** A ticket link needs no sign-in, so the log cannot name who opened it. */
export const logPerson = (r: Row): string => {
  if (r.targetEmail) return `To ${r.targetEmail}`;
  const owner = r.reason === "owner_preview" || r.reason === "owner";
  if (r.actorName) return owner ? `${r.actorName} (owner)` : r.actorName;
  if (owner) return "Owner";
  if (r.guestId) return "Guest";
  return r.kind === "EMAIL_SENT" ? "—" : "Not signed in";
};

export const logDevice = (ua?: string | null): string => {
  if (!ua) return "—";
  const device = /ipad|tablet/i.test(ua)
    ? "Tablet"
    : /iphone/i.test(ua)
      ? "iPhone"
      : /android/i.test(ua)
        ? "Android"
        : /macintosh/i.test(ua)
          ? "Mac"
          : /windows/i.test(ua)
            ? "Windows"
            : null;
  const browser = /edg/i.test(ua)
    ? "Edge"
    : /chrome|crios/i.test(ua)
      ? "Chrome"
      : /firefox|fxios/i.test(ua)
        ? "Firefox"
        : /safari/i.test(ua)
          ? "Safari"
          : null;
  return [device, browser].filter(Boolean).join(", ") || ua.slice(0, 40);
};
