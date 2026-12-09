import { ReactNode, useState } from "react";
import { diffWords } from "diff";
import { Check } from "lucide-react";
import { fieldLabel } from "@/util/contentLabels";
import { Collapsible, Thumb, formatPlain, formatPrice, itemText, mediaPath } from "@/components/DiffView";
import { asList, summarize, tally } from "./helpers";
import { useChangeReview } from "./context";
import type { ReviewItem, ReviewLabels } from "./types";

const DEL = "rounded bg-red-100 px-0.5 text-red-700 line-through";
const ADD = "rounded bg-green-100 px-0.5 font-bold text-green-800";
const Empty = () => <span className="text-gray-500">Empty</span>;

type Span = { text: string; cls?: string };
type Unit = { spans: Span[]; changed: boolean };

/** One side of a word diff cut into lines and sentences; a unit is changed when it holds an added or removed word. */
const unitsOf = (parts: ReturnType<typeof diffWords>, skip: "added" | "removed", cls: string): Unit[] => {
  const units: Unit[] = [];
  let cur: Unit = { spans: [], changed: false };
  for (const p of parts) {
    if (p[skip]) continue;
    const mark = p.added || p.removed;
    for (const piece of p.value.match(/[^\n.!?။]+[.!?။]*\s*|\n+|[.!?။]+\s*/g) ?? []) {
      cur.spans.push({ text: piece, cls: mark ? cls : undefined });
      if (mark) cur.changed = true;
      if (/[.!?။]\s*$|\n\s*$/.test(piece)) {
        units.push(cur);
        cur = { spans: [], changed: false };
      }
    }
  }
  if (cur.spans.length) units.push(cur);
  return units;
};

const renderUnit = (u: Unit, k: number) => (
  <span key={k}>
    {u.spans.map((sp, i) => (
      <span key={i} className={sp.cls}>{sp.text}</span>
    ))}
  </span>
);

/** Long text: changed lines plus one unchanged neighbour stay visible; the rest folds into "... N unchanged lines" (click to expand). */
const LongSide = ({ units }: { units: Unit[] }) => {
  const [full, setFull] = useState(false);
  const [openGaps, setOpenGaps] = useState<number[]>([]);
  const show = units.map((u, i) => u.changed || units[i - 1]?.changed || units[i + 1]?.changed);
  const out: ReactNode[] = [];
  for (let i = 0; i < units.length; ) {
    if (full || show[i] || openGaps.includes(i)) {
      out.push(renderUnit(units[i], i));
      i++;
      continue;
    }
    let j = i;
    while (j < units.length && !show[j] && !full) j++;
    const start = i;
    out.push(
      <button
        key={`g${start}`}
        type="button"
        onClick={() => setOpenGaps([...openGaps, ...Array.from({ length: j - start }, (_, n) => start + n)])}
        className="my-1 block rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-200"
      >
        … {j - start} unchanged {j - start === 1 ? "line" : "lines"}
      </button>
    );
    i = j;
  }
  return (
    <div>
      <p className="whitespace-pre-wrap break-words leading-relaxed">{out}</p>
      {units.some((u, i) => !(u.changed || show[i])) && (
        <button type="button" onClick={() => setFull(!full)} className="mt-1 text-xs font-medium text-indigo-600 hover:underline">
          {full ? "Show changes only" : "Show full text"}
        </button>
      )}
    </div>
  );
};

const TextBlocks = ({ it }: { it: ReviewItem }) => {
  const f = it.field ?? "";
  const b = formatPlain(it.before, f);
  const a = formatPlain(it.after, f);
  const parts = diffWords(b, a);
  const long = b.length + a.length > 280;
  const side = (skip: "added" | "removed", cls: string) => {
    if (!parts.some((p) => !p[skip])) return <Empty />;
    if (long) return <LongSide units={unitsOf(parts, skip, cls)} />;
    return (
      <p className="whitespace-pre-wrap break-words leading-relaxed">
        {parts.map((p, i) => (p[skip] ? null : <span key={i} className={p.added || p.removed ? cls : undefined}>{p.value}</span>))}
      </p>
    );
  };
  return [side("added", DEL), side("removed", ADD)];
};

const ListBlocks = ({ it }: { it: ReviewItem }) => {
  const b = asList(it.before).map(itemText);
  const a = asList(it.after).map(itemText);
  const t = tally(b, a);
  const side = (xs: string[], mark: string[], cls: string) =>
    xs.length ? (
      <Collapsible long={xs.length > 8}>
        <ul className="space-y-1">
          {xs.map((x, i) => (
            <li key={i} className={mark.includes(x) ? `rounded px-1.5 py-0.5 ${cls}` : "px-1.5 py-0.5"}>{x}</li>
          ))}
        </ul>
      </Collapsible>
    ) : (
      <Empty />
    );
  return [
    side(b, t.removed, "bg-red-100 text-red-700 line-through"),
    side(a, t.added, "bg-green-100 font-bold text-green-800"),
  ];
};

const ImageBlocks = ({ it }: { it: ReviewItem }) => {
  if (!Array.isArray(it.before) && !Array.isArray(it.after))
    return [<Thumb key="b" path={String(it.before ?? "")} />, <Thumb key="a" path={String(it.after ?? "")} />];
  const b = asList(it.before).map(mediaPath);
  const a = asList(it.after).map(mediaPath);
  const t = tally(b, a);
  const side = (xs: string[], mark: string[], ring: string) =>
    xs.length ? (
      <div className="flex flex-wrap gap-2">
        {xs.map((p) => (
          <div key={p} className={mark.includes(p) ? `rounded-md p-0.5 ring-2 ${ring}` : "p-0.5"}>
            <Thumb path={p} />
          </div>
        ))}
      </div>
    ) : (
      <Empty />
    );
  return [side(b, t.removed, "ring-red-400"), side(a, t.added, "ring-green-500")];
};

const PackageBlocks = ({ it }: { it: ReviewItem }) => {
  const o = (it.before && typeof it.before === "object" ? it.before : {}) as Record<string, unknown>;
  const p = (it.after && typeof it.after === "object" ? it.after : {}) as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(o), ...Object.keys(p)])];
  const side = (v: Record<string, unknown>, cls: string) => (
    <dl className="space-y-1">
      {keys.map((k) => {
        const changed = JSON.stringify(o[k] ?? null) !== JSON.stringify(p[k] ?? null);
        return (
          <div key={k} className="grid grid-cols-[8rem_1fr] gap-2">
            <dt className="text-gray-500">{fieldLabel(k)}</dt>
            <dd className={changed ? cls : undefined}>{formatPlain(v[k], k) || "-"}</dd>
          </div>
        );
      })}
    </dl>
  );
  return [side(o, DEL), side(p, ADD)];
};

const PriceBlocks = ({ it }: { it: ReviewItem }) => [
  <span key="b" className="text-red-700 line-through">{formatPrice(it.before, it.currency)}</span>,
  <span key="a" className="font-bold text-green-800">{formatPrice(it.after, it.currency)}</span>,
];

const BODY = { text: TextBlocks, longtext: TextBlocks, list: ListBlocks, image: ImageBlocks, package: PackageBlocks, price: PriceBlocks };

/** The two labelled blocks side by side (stacked under 760px). `afterNode` replaces the After block, e.g. an editable control. */
export const ChangeBlocks = ({ item, labels, afterNode, unchanged, stack }: { item: ReviewItem; labels: ReviewLabels; afterNode?: ReactNode; unchanged?: boolean; stack?: boolean }) => {
  const [before, after] = unchanged ? [null, null] : (BODY[item.kind]({ it: item }) as ReactNode[]);
  return (
    // Unchanged: no Before column. The Before slot stays a (null) child so the After block never moves in the tree.
    <div className={`grid items-start gap-3 ${unchanged || stack ? "" : "min-[760px]:grid-cols-2"}`}>
      {unchanged ? null : (
        <div className="min-w-0">
          <p className="mb-1 text-xs font-medium text-gray-600">{labels.before}</p>
          <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800">{before}</div>
        </div>
      )}
      <div className="min-w-0">
        <p className="mb-1 text-xs font-medium text-gray-600">{labels.after}</p>
        {afterNode ?? <div className="rounded-md border border-gray-200 bg-white p-3 text-sm text-gray-800">{after}</div>}
      </div>
    </div>
  );
};

/** One change: title, plain summary, before/after blocks, Viewed box, host buttons. */
const ChangeCard = ({
  item,
  labels,
  afterNode,
  actions,
  embedded,
  unchanged,
  stack,
}: {
  item: ReviewItem;
  labels?: ReviewLabels;
  afterNode?: ReactNode;
  actions?: ReactNode;
  /** Inside a form row that already shows the field name: no frame, no title. */
  embedded?: boolean;
  /** The field has no change: there is no Before block, no summary, Viewed box or card anchor. The After block keeps its place, so an editable control is never remounted. */
  unchanged?: boolean;
  /** Wide control: Before above After, both full width. */
  stack?: boolean;
}) => {
  const review = useChangeReview();
  const lab = labels ?? review?.labels ?? { before: "Before", after: "After" };
  // the review's own item carries the version the viewed mark is stored under; an embedded card builds its item without it
  const reviewItem = review?.find(item.id) ?? item;
  const done = review?.isDone(reviewItem) ?? false;
  const current = review?.currentId === item.id;
  if (item.folded)
    return (
      <div
        data-change-id={item.id}
        className="flex flex-wrap items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-900"
      >
        <Check size={16} aria-hidden /> {item.foldedText ?? "Done"} <span className="font-medium">{item.label}</span>
        {item.onUndo && (
          <button type="button" onClick={item.onUndo} className="ml-auto text-xs font-semibold underline">
            Undo
          </button>
        )}
      </div>
    );
  return (
    <article
      data-change-id={unchanged ? undefined : item.id}
      aria-current={current || undefined}
      className={
        embedded
          ? "space-y-3"
          : `space-y-3 rounded-xl border bg-white p-4 shadow-sm ${current ? "border-indigo-300" : "border-gray-200"}`
      }
    >
      <div className="flex flex-wrap items-center gap-2 empty:hidden">
        {!embedded && <h4 className="text-base font-semibold text-gray-900">{item.label}</h4>}
        {item.sub && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{item.sub}</span>}
        {embedded && !unchanged && <p className="text-sm text-gray-600">{summarize(item)}</p>}
        {review?.unit === "viewed" && !unchanged && (
          <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={done}
              onChange={(e) => {
                review.setViewed(reviewItem, e.target.checked);
                if (e.target.checked) review.advance(item.id); // ticking Viewed moves on to the next unviewed change
              }}
              className="h-4 w-4"
            />
            Viewed
          </label>
        )}
      </div>
      {!embedded && !unchanged && <p className="text-sm text-gray-600">{summarize(item)}</p>}
      <ChangeBlocks item={item} labels={lab} afterNode={afterNode} unchanged={unchanged} stack={stack} />
      {actions}
    </article>
  );
};

export default ChangeCard;
