import { useState } from "react";
import { Link } from "react-router-dom";
import { format, formatDistanceToNow } from "date-fns";
import { ExternalLink, GitCompare, RefreshCw } from "lucide-react";
import AuditSaveDiffModal from "@/components/AuditSaveDiffModal";
import { AuditSaveT } from "@/types/contentEditor.type";

type Props = {
  saves: AuditSaveT[];
  /** Show an "Open ticket" link per entry (platform-wide view). */
  showTicketLink?: boolean;
  /** Only the newest saves were loaded. */
  truncated?: boolean;
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";

const SaveEntry = ({ save, showTicketLink, onReview }: { save: AuditSaveT; showTicketLink?: boolean; onReview: () => void }) => {
  const isSync = save.source === "SYNC";
  const who = isSync ? "Supplier sync" : save.user?.name || save.user?.email || "Unknown user";
  const created = new Date(save.createdAt);
  const n = save.changes.length;

  return (
    <li className="flex gap-3 rounded-xl border border-gray-200 bg-white p-4">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
          isSync ? "bg-amber-100 text-amber-700" : "bg-indigo-100 text-indigo-700"
        }`}
      >
        {isSync ? <RefreshCw size={16} /> : initials(who)}
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="text-sm text-gray-900">
            <span className="font-semibold">{who}</span>{" "}
            <span className="text-gray-600">{isSync ? "synced" : "saved"} {n} {n === 1 ? "change" : "changes"}</span>
          </p>
          <time dateTime={save.createdAt} title={format(created, "PPpp")} className="text-xs text-gray-500">
            {formatDistanceToNow(created, { addSuffix: true })}
          </time>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
          {save.productName && <span className="font-medium text-gray-600">{save.productName}</span>}
          {save.location && <span title="Ticket › option › ticket type">{save.location}</span>}
          <span>{isSync ? "Supplier sync" : "Person"}</span>
          {showTicketLink && save.productId && (
            <Link
              to={`/admin-tickets/edit/${save.productId}`}
              className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
            >
              Open ticket <ExternalLink size={12} />
            </Link>
          )}
        </div>
        <button
          type="button"
          onClick={onReview}
          className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
        >
          <GitCompare size={12} /> Review {n} {n === 1 ? "change" : "changes"}
        </button>
      </div>
    </li>
  );
};

const AuditTimeline = ({ saves, showTicketLink, truncated }: Props) => {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="space-y-3">
      {truncated && (
        <p className="text-sm text-gray-500">Showing the newest saves only. Narrow the filters to see older saves.</p>
      )}
      <ol className="space-y-3">
        {saves.map((s, i) => (
          <SaveEntry key={s.saveId} save={s} showTicketLink={showTicketLink} onReview={() => setOpen(i)} />
        ))}
      </ol>
      {open !== null && <AuditSaveDiffModal saves={saves} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
};

export default AuditTimeline;
