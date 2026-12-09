import { diffArrays } from "diff";

/** Sentences of a text: split on newlines, after the Myanmar full stop, and after . ! ? followed by a space (so 3.5 and 8:00 stay whole). "\u104a" stays inside. */
export const splitSentences = (text: string): string[] =>
  text
    .split(/\n+|(?<=\u104b)(?!\u104b)|(?<=[.!?]["'\u201d\u2019)\]]*)\s+/u)
    .map((s) => (s ?? "").replace(/\s+/g, " ").trim())
    .filter(Boolean);

// Burmese has no spaces between words: the word segmenter gives real words. Without it, sentences are diffed whole (no word marks).
const segmenter: { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> } | null =
  typeof Intl !== "undefined" && (Intl as any).Segmenter ? new (Intl as any).Segmenter("my", { granularity: "word" }) : null;

const tokens = (s: string): string[] => (segmenter ? [...segmenter.segment(s)].map((x) => x.segment) : []);
const words = (s: string): string[] =>
  segmenter ? [...segmenter.segment(s.toLowerCase())].filter((x) => x.isWordLike).map((x) => x.segment) : s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** Font and line height for text holding Myanmar characters, so stacked marks are not clipped. */
export const hasMyanmar = (s: string) => /[\u1000-\u109f]/.test(s);
export const myStyle = (s: string) =>
  hasMyanmar(s) ? { fontFamily: '"Noto Sans Myanmar","Myanmar Text",Padauk,sans-serif', lineHeight: 1.9 } : undefined;

/** Shared words (counted once each) over the longer word count: 0 to 1. */
export const similarity = (a: string, b: string): number => {
  const wa = words(a);
  const wb = words(b);
  if (!wa.length || !wb.length) return 0;
  const pool = new Map<string, number>();
  wb.forEach((w) => pool.set(w, (pool.get(w) ?? 0) + 1));
  let shared = 0;
  wa.forEach((w) => {
    if ((pool.get(w) ?? 0) > 0) {
      shared++;
      pool.set(w, pool.get(w)! - 1);
    }
  });
  return shared / Math.max(wa.length, wb.length);
};

const merge = (ps: Piece[]) => ps.reduce<Piece[]>((o, p) => (o.length && o[o.length - 1].mark === p.mark ? ((o[o.length - 1].text += p.text), o) : (o.push({ ...p }), o)), []);

export type Piece = { text: string; mark: boolean };
export type Row = { kind: "same" | "del" | "add"; text: string; pieces?: Piece[] };
export type TextDiffResult = { rewritten: boolean; rows: Row[]; edited: number; added: number; removed: number };

/** Sentence-level diff; a removed and an added sentence at the same spot that share >= half their words are one edited sentence. */
export const diffText = (before: string, after: string): TextDiffResult => {
  const sb = splitSentences(before);
  const sa = splitSentences(after);
  let edited = 0;
  let added = 0;
  let removed = 0;
  let same = 0;
  const out: Row[] = [];
  const parts = diffArrays(sb, sa);
  for (let p = 0; p < parts.length; p++) {
    const cur = parts[p];
    if (!cur.added && !cur.removed) {
      cur.value.forEach((text) => out.push({ kind: "same", text }));
      same += cur.value.length;
      continue;
    }
    const dels = cur.removed ? cur.value : [];
    const adds = cur.removed ? (parts[p + 1]?.added ? parts[++p].value : []) : cur.value;
    let j = 0;
    for (const d of dels) {
      const k = adds.findIndex((a, i) => i >= j && similarity(d, a) >= 0.5);
      if (k < 0) {
        out.push({ kind: "del", text: d });
        removed++;
        continue;
      }
      adds.slice(j, k).forEach((text) => {
        out.push({ kind: "add", text });
        added++;
      });
      if (segmenter) {
        const w = diffArrays(tokens(d), tokens(adds[k]));
        out.push({ kind: "del", text: d, pieces: merge(w.filter((x) => !x.added).map((x) => ({ text: x.value.join(""), mark: !!x.removed }))) });
        out.push({ kind: "add", text: adds[k], pieces: merge(w.filter((x) => !x.removed).map((x) => ({ text: x.value.join(""), mark: !!x.added }))) });
      } else {
        out.push({ kind: "del", text: d });
        out.push({ kind: "add", text: adds[k] });
      }
      edited++;
      j = k + 1;
    }
    adds.slice(j).forEach((text) => {
      out.push({ kind: "add", text });
      added++;
    });
  }
  // A full rewrite: little in common overall, or nothing unchanged and nothing that pairs up. Not when one side is empty.
  if (sb.length && sa.length && (similarity(before, after) < 0.3 || (!same && !edited))) return { rewritten: true, rows: [], edited, added, removed };
  return { rewritten: false, rows: out, edited, added, removed };
};

/** Long enough (or several sentences) to be read as sentence rows instead of an inline word diff. */
export const isRichText = (before: string, after: string) =>
  !!(before || after) && (Math.max(before.length, after.length) >= 80 || splitSentences(before).length > 1 || splitSentences(after).length > 1);

/** The card's summary line, from the same diff the rows show. */
export const textSummary = (before: string, after: string): string => {
  if (!isRichText(before, after)) return "Text changed";
  const d = diffText(before, after);
  if (d.rewritten) return "Rewritten";
  const n = (c: number, w: string) => `${c} ${w}${c === 1 ? "" : "s"}`;
  return (
    [d.edited && n(d.edited, "sentence") + " edited", d.added && n(d.added, "sentence") + " added", d.removed && n(d.removed, "sentence") + " removed"]
      .filter(Boolean)
      .join(", ") || "Text changed"
  );
};
