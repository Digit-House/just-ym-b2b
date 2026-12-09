import { diffArrays, diffWords } from "diff";

/** Sentences of a text: split after . ! ? and the Myanmar full stop, and on newlines; whitespace collapsed. */
export const splitSentences = (text: string): string[] =>
  (text.match(/[^.!?\u104b\n]+(?:[.!?\u104b]+["'\u201d\u2019)\]]*)?|[.!?\u104b]+/g) ?? []).map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);

const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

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
      const w = diffWords(d, adds[k]);
      out.push({ kind: "del", text: d, pieces: w.filter((x) => !x.added).map((x) => ({ text: x.value, mark: !!x.removed })) });
      out.push({ kind: "add", text: adds[k], pieces: w.filter((x) => !x.removed).map((x) => ({ text: x.value, mark: !!x.added })) });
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
