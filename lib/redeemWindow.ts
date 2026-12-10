import { formatUtcDate } from "@/lib/dateFormat";

export type RedeemPhase = "current" | "upcoming" | "ended";

// The index signature keeps weak-type checks from rejecting option types that carry these fields loosely (index-signature records).
type RedeemFields = {
  redeemStart?: string | null;
  redeemEnd?: string | null;
  ticketValidity?: string | null;
  definedDuration?: number | null;
  [key: string]: unknown;
};

// Empty, null or unparsable dates count as open on that side.
const ms = (d?: string | null) => {
  if (!d) return null;
  const t = Date.parse(d);
  return Number.isNaN(t) ? null : t;
};

const phaseOf = (o: RedeemFields, now: number): RedeemPhase => {
  const s = ms(o.redeemStart);
  const e = ms(o.redeemEnd);
  if (s !== null && s > now) return "upcoming";
  if (e !== null && e < now) return "ended";
  return "current";
};

export const redeemPhase = (o: RedeemFields, now = Date.now()) => phaseOf(o, now);

const PHASE_RANK: Record<RedeemPhase, number> = { current: 0, upcoming: 1, ended: 2 };

// Rank within a phase; lower sorts first. Current: dated end ascending, open-ended, then both empty.
const withinRank = (o: RedeemFields, phase: RedeemPhase): number => {
  const s = ms(o.redeemStart);
  const e = ms(o.redeemEnd);
  if (phase === "upcoming") return s as number;
  if (phase === "ended") return -(e as number);
  if (e !== null) return e;
  return s !== null ? Number.MAX_SAFE_INTEGER - 1 : Number.MAX_SAFE_INTEGER;
};

/** Display order: current, upcoming, ended. Returns original indexes (stable), so callers keep index-based form state. */
export const redeemOrder = (options: RedeemFields[], now = Date.now()): number[] =>
  options
    .map((o, i) => {
      const phase = phaseOf(o, now);
      return { i, rank: PHASE_RANK[phase], within: withinRank(o, phase) };
    })
    .sort((a, b) => a.rank - b.rank || a.within - b.within || a.i - b.i)
    .map((x) => x.i);

/** Collapsed-header props: phase pill plus the redeem window text. */
export const redeemInfo = (o: RedeemFields, now = Date.now()) => {
  const phase = phaseOf(o, now);
  const fmt = (d?: string | null) => (ms(d) === null ? "" : formatUtcDate(d as string, "dd MMM yyyy"));
  const s = fmt(o.redeemStart);
  const e = fmt(o.redeemEnd);
  let text: string;
  if (s && e) text = `Redeem ${s} – ${e}`;
  else if (s) text = `Redeem from ${s}`;
  else if (e) text = `Redeem until ${e}`;
  else if (o.ticketValidity) text = o.definedDuration ? `${o.ticketValidity} (${o.definedDuration} days)` : o.ticketValidity;
  else text = "No redeem dates";
  return { phase, text };
};
