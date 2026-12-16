import { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import type { RedeemPhase } from "@/lib/redeemWindow";

const PHASE_STYLE: Record<RedeemPhase, { label: string; cls: string }> = {
  current: { label: "Current", cls: "bg-green-100 text-green-700" },
  upcoming: { label: "Upcoming", cls: "bg-blue-100 text-blue-700" },
  ended: { label: "Ended", cls: "bg-gray-200 text-gray-600" },
};

/**
 * One collapsible package card. `keepMounted` hides the body instead of unmounting it, so unsaved
 * edits survive collapsing; otherwise the body animates in and out.
 */
const PackageCardShell = ({
  index,
  name,
  published,
  badges,
  open,
  onToggle,
  children,
  keepMounted,
  ticketTypeCount,
  hasError,
  redeemInfo,
  notice,
}: {
  index: number;
  name?: string | null;
  published?: boolean | null;
  badges?: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  keepMounted?: boolean;
  ticketTypeCount: number;
  hasError?: boolean;
  redeemInfo?: { phase: RedeemPhase; text: string };
  notice?: ReactNode;
}) => {
  const body = "space-y-4 px-6 pb-6 pt-2 border-t";
  return (
    <div
      className={`rounded-xl border bg-white transition-shadow duration-200 ${
        open ? "shadow-md" : "shadow-sm hover:shadow-md"
      } ${hasError ? "border-red-300" : "border-gray-200"}`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`flex w-full items-center gap-3 px-6 py-4 text-left cursor-pointer transition-colors hover:bg-gray-50 ${
          open ? "rounded-t-xl" : "rounded-xl"
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Package {index + 1}</p>
          <p className="truncate text-base font-semibold text-gray-900">{name || "Untitled package"}</p>
          {redeemInfo && !open && (
            <p className="mt-0.5 flex items-center gap-2 text-xs text-gray-600">
              <span className={`shrink-0 rounded-md px-2 py-0.5 font-medium ${PHASE_STYLE[redeemInfo.phase].cls}`}>
                {PHASE_STYLE[redeemInfo.phase].label}
              </span>
              <span className="truncate">{redeemInfo.text}</span>
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {badges}
          <span className="hidden sm:inline text-xs text-gray-500">
            {ticketTypeCount} ticket type{ticketTypeCount === 1 ? "" : "s"}
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-medium ${
              published ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"
            }`}
          >
            {published ? "Published" : "Unpublished"}
          </span>
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-gray-500 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          />
        </div>
      </button>
      {notice && <div className="px-6 pb-4">{notice}</div>}
      {keepMounted ? (
        <div className={`${body} ${open ? "" : "hidden"}`}>{children}</div>
      ) : (
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="package-body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              className="overflow-hidden"
            >
              <div className={body}>{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
};

export default PackageCardShell;
