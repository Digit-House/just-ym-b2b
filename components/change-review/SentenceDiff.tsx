import { ReactNode, useMemo, useState } from "react";
import { formatPlain } from "@/components/DiffView";
import { diffText, type Row } from "./textDiff";

const STYLE = {
  del: { row: "bg-red-50", mark: "rounded bg-red-200", sign: "\u2212" },
  add: { row: "bg-green-50", mark: "rounded bg-green-200", sign: "+" },
  same: { row: "", mark: "", sign: "" },
};

const RowView = ({ row }: { row: Row }) => {
  const s = STYLE[row.kind];
  return (
    <div className={`grid grid-cols-[1.25rem_1fr] gap-1 px-1 py-0.5 ${s.row}`}>
      <span className="select-none text-center font-semibold text-gray-600" aria-hidden>{s.sign}</span>
      <p className="min-w-0 whitespace-pre-wrap break-words leading-relaxed">
        {row.pieces ? row.pieces.map((p, i) => <span key={i} className={p.mark ? s.mark : undefined}>{p.text}</span>) : row.text}
      </p>
    </div>
  );
};

/** GitHub-style sentence rows: removed (red, -) and added (green, +), edited pairs with word marks, long unchanged runs folded. */
const SentenceDiff = ({ before, after }: { before: unknown; after: unknown }) => {
  const b = formatPlain(before, "");
  const a = formatPlain(after, "");
  const d = useMemo(() => diffText(b, a), [b, a]);
  const [open, setOpen] = useState<number[]>([]);
  if (d.rewritten)
    return (
      <div className="space-y-2">
        <p className="text-xs font-semibold text-gray-700">Rewritten</p>
        <p className="whitespace-pre-wrap break-words rounded bg-red-50 p-2 leading-relaxed">{b}</p>
        <p className="whitespace-pre-wrap break-words rounded bg-green-50 p-2 leading-relaxed">{a}</p>
      </div>
    );
  // runs of more than 2 unchanged sentences keep 1 sentence of context next to a change and fold the rest
  const out: ReactNode[] = [];
  const rows = d.rows;
  for (let i = 0; i < rows.length; ) {
    if (rows[i].kind !== "same") {
      out.push(<RowView key={i} row={rows[i]} />);
      i++;
      continue;
    }
    let j = i;
    while (j < rows.length && rows[j].kind === "same") j++;
    const len = j - i;
    const keepStart = i > 0 ? 1 : 0;
    const keepEnd = j < rows.length ? 1 : 0;
    const hidden = len - keepStart - keepEnd;
    if (len <= 2 || hidden < 1 || open.includes(i)) rows.slice(i, j).forEach((r, k) => out.push(<RowView key={i + k} row={r} />));
    else {
      rows.slice(i, i + keepStart).forEach((r, k) => out.push(<RowView key={i + k} row={r} />));
      out.push(
        <button
          key={`f${i}`}
          type="button"
          onClick={() => setOpen([...open, i])}
          className="my-0.5 block w-full rounded bg-gray-100 px-2 py-0.5 text-left text-xs text-gray-600 hover:bg-gray-200"
        >
          … {hidden} unchanged {hidden === 1 ? "sentence" : "sentences"}
        </button>
      );
      rows.slice(j - keepEnd, j).forEach((r, k) => out.push(<RowView key={j - keepEnd + k} row={r} />));
    }
    i = j;
  }
  return <div className="space-y-0.5">{out}</div>;
};

export default SentenceDiff;
