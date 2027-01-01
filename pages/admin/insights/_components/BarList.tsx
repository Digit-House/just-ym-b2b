type Row = { key: string; label: string; value: string; share: number; note?: string | null };

/** Label and value with a bar underneath; the words carry the meaning, the bar only compares. */
const BarList = ({ rows }: { rows: Row[] }) => (
  <ul className="flex flex-col gap-3">
    {rows.map((row) => (
      <li key={row.key} className="text-sm">
        <div className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 text-gray-900 [overflow-wrap:anywhere]">{row.label}</span>
          <span className="text-right tabular-nums text-gray-600">{row.value}</span>
        </div>
        <div aria-hidden className="mt-1 h-2 rounded-full bg-gray-100">
          <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${Math.min(row.share, 1) * 100}%` }} />
        </div>
        {row.note && <p className="mt-1 text-xs text-gray-500">{row.note}</p>}
      </li>
    ))}
  </ul>
);

export default BarList;
