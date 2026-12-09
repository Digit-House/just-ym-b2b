import { diffWords } from "diff";
import { isPriceField } from "@/util/contentLabels";
import { formatPlain, formatPrice, isEmpty, itemText, mediaPath, toPlain } from "@/components/DiffView";
import type { ReviewItem, ReviewKind } from "./types";

/** Empty values (null, undefined, "", {}, []) become null and text loses markup and extra spaces, so display-only differences compare equal. */
const norm = (v: unknown): unknown => {
  if (typeof v === "string") return toPlain(v).replace(/\s+/g, " ").trim() || null;
  if (Array.isArray(v)) {
    const xs = v.map(norm);
    return xs.length ? xs : null;
  }
  if (v && typeof v === "object") {
    const e = Object.entries(v).map(([k, x]) => [k, norm(x)] as const).filter(([, x]) => x !== null);
    return e.length ? Object.fromEntries(e) : null;
  }
  return v ?? null;
};
export const same = (a: unknown, b: unknown) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));

/** Short stable hash of any value (djb2); only used to tell "values changed". */
export const hash = (v: unknown) => {
  const s = JSON.stringify(v ?? null) ?? "";
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};

const isObj = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);
const hasPath = (v: unknown) => Array.isArray(v) && v.length > 0 && isObj(v[0]) && "path" in (v[0] as object);

/** Same decisions as DiffView's Body, as a kind. */
export const kindOf = (field: string, before: unknown, after: unknown): ReviewKind => {
  if (field === "image" || field === "media" || hasPath(before) || hasPath(after)) return "image";
  if (isPriceField(field)) return "price";
  if (Array.isArray(before) || Array.isArray(after)) return "list";
  if (isObj(before) || isObj(after)) return "package";
  return String(before ?? "").length + String(after ?? "").length > 200 ? "longtext" : "text";
};

/** The editor never sees sell, nett or markup prices (N2). */
export const isEditorHidden = (field: string) => /sell|nett|markup/i.test(field);

export const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : isEmpty(v) ? [] : [v]);

const sentences = (v: unknown) => toPlain(formatPlain(v, "")).match(/[^.!?\n]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];

/** Items only in `a` (removed) and only in `b` (added), plus how many of them pair up as "changed". */
export const tally = (a: string[], b: string[]) => {
  const removed = a.filter((x) => !b.includes(x));
  const added = b.filter((x) => !a.includes(x));
  const changed = Math.min(removed.length, added.length);
  return { removed, added, changed, onlyAdded: added.length - changed, onlyRemoved: removed.length - changed };
};

const n = (c: number, word: string) => `${c} ${word}${c === 1 ? "" : "s"}`;

/** One plain summary line per card. */
export const summarize = (it: ReviewItem): string => {
  const { before: b, after: a } = it;
  switch (it.kind) {
    case "price": {
      const line = `${formatPrice(b, it.currency)} → ${formatPrice(a, it.currency)}`;
      if (isEmpty(b) || isEmpty(a) || Number.isNaN(Number(b)) || Number.isNaN(Number(a))) return line;
      const d = Number(a) - Number(b);
      return `${line} (${d < 0 ? "-" : "+"}${Math.abs(d).toFixed(2)})`;
    }
    case "image": {
      if (!Array.isArray(b) && !Array.isArray(a))
        return isEmpty(b) ? "Image added" : isEmpty(a) ? "Image removed" : "Image replaced";
      const t = tally(asList(b).map(mediaPath), asList(a).map(mediaPath));
      return (
        [t.added.length && n(t.added.length, "image") + " added", t.removed.length && n(t.removed.length, "image") + " removed"]
          .filter(Boolean)
          .join(", ") || "Order changed"
      );
    }
    case "list": {
      const t = tally(asList(b).map(itemText), asList(a).map(itemText));
      return (
        [t.changed && n(t.changed, "item") + " changed", t.onlyAdded && n(t.onlyAdded, "item") + " added", t.onlyRemoved && n(t.onlyRemoved, "item") + " removed"]
          .filter(Boolean)
          .join(", ") || "Order changed"
      );
    }
    case "package": {
      const o = (isObj(b) ? b : {}) as Record<string, unknown>;
      const p = (isObj(a) ? a : {}) as Record<string, unknown>;
      const rows = [...new Set([...Object.keys(o), ...Object.keys(p)])].filter((k) => !same(o[k], p[k])).length;
      return n(rows, "row") + " changed";
    }
    default: {
      if (isEmpty(b)) return "Added";
      if (isEmpty(a)) return "Removed";
      const sb = sentences(b);
      const sa = sentences(a);
      if (sb.length <= 1 && sa.length <= 1) return "Text changed";
      const t = tally(sb, sa);
      return (
        [t.changed && n(t.changed, "sentence") + " changed", t.onlyAdded && n(t.onlyAdded, "sentence") + " added", t.onlyRemoved && n(t.onlyRemoved, "sentence") + " removed"]
          .filter(Boolean)
          .join(", ") || "Text changed"
      );
    }
  }
};

const cut = (s: string, max: number) => (s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s);

/** Sidebar line: the summary, or for text the first changed words, so two long texts never read the same. */
export const sidebarText = (it: ReviewItem): string => {
  if (it.kind !== "text" && it.kind !== "longtext") return summarize(it);
  const b = formatPlain(it.before, it.field ?? "");
  const a = formatPlain(it.after, it.field ?? "");
  if (!b || !a) return summarize(it);
  const parts = diffWords(b, a);
  const i = parts.findIndex((p) => p.added || p.removed);
  if (i < 0) return summarize(it);
  const out = parts.find((p, j) => j >= i && p.removed)?.value.trim() ?? "";
  const inn = parts.find((p, j) => j >= i && p.added)?.value.trim() ?? "";
  const lead = i > 0 ? "…" : "";
  return `${lead}${out ? cut(out, 26) : ""}${out && inn ? " → " : ""}${inn ? cut(inn, 26) : ""}`;
};
