import { cn } from "@/lib/utils";
import { opsInfo } from "@/lib/bookingOpsStatus";

const TONE = {
  red: "bg-red-50 text-red-700 border-red-200",
  yellow: "bg-amber-50 text-amber-700 border-amber-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  green: "bg-green-50 text-green-700 border-green-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
  gray: "bg-slate-50 text-slate-600 border-slate-200",
};

type Props = { status?: string | null; reason?: string | null; className?: string };

/** OWNER only: the API sends opsStatus as null to everyone else, so nothing renders. */
export const OpsStatusChip = ({ status, className }: Props) => {
  const info = opsInfo(status);
  if (!info) return null;
  return (
    <span
      title={info.what}
      className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", TONE[info.tone], className)}
    >
      {info.label}
    </span>
  );
};

/** What happened, the saved reason, and what to do next. */
export const OpsStatusText = ({ status, reason, className }: Props) => {
  const info = opsInfo(status);
  if (!info) return null;
  return (
    <div className={cn("grid gap-0.5 text-sm text-slate-700", className)}>
      <p>{info.what}</p>
      {reason && <p className="break-words text-slate-500">Reason: {reason}</p>}
      {info.next && <p className="font-medium">{info.next}</p>}
    </div>
  );
};
