import { errorCode } from "./stepUp.ts";

export const LOCK_REASON_TEXT: Record<string, string> = {
  ADMIN_LOCK: "Locked by an owner",
  ADMIN_REFUND: "Refund recorded",
  FRAUD_WARNING: "Card fraud warning",
  DISPUTE: "Card dispute",
};

const FORCE_TEXT: Record<string, string> = {
  REFUND_LOCK_NEEDS_FORCE: "This booking was refunded. Unlock anyway?",
  AUTOMATIC_LOCK_NEEDS_FORCE: "Stripe flagged this booking. Release the tickets anyway?",
};

const STALE = ["changed while you were editing", "already locked", "not locked", "already marked as refunded"];

export type LockError =
  | { type: "force"; text: string }
  | { type: "stale"; text: string }
  | { type: "show"; text: string };

export const lockError = (err: unknown): LockError => {
  const code = errorCode(err);
  const force = Object.keys(FORCE_TEXT).find((k) => code.startsWith(k));
  if (force) return { type: "force", text: FORCE_TEXT[force] };
  const text = err instanceof Error ? err.message : "Action failed";
  return { type: STALE.some((s) => text.includes(s)) ? "stale" : "show", text };
};

/** Empty means "no amount"; null means the text is not a valid amount. */
export const parseAmount = (input: string): number | undefined | null => {
  const text = input.trim();
  if (!text) return undefined;
  const value = Number(text);
  return Number.isFinite(value) && value >= 0 ? value : null;
};
