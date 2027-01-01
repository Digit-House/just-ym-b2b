import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import ButtonSpinner from "@/components/ButtonSpinner";
import { getTicketAccessLogs } from "@/graphql/ticketLock";
import { logAction, logDevice, logPerson } from "@/lib/ticketLog";

const VIEWS = [
  { label: "Opened", value: "DOWNLOAD" },
  { label: "Blocked", value: "DENIED" },
  { label: "Emails", value: "EMAIL_SENT" },
  { label: "Everything", value: "" },
];

const EMPTY: Record<string, string> = {
  DOWNLOAD: "Nobody has opened this ticket through its link yet.",
  DENIED: "No blocked attempts.",
  EMAIL_SENT: "No ticket email recorded.",
  "": "Nothing recorded for this booking yet.",
};

/** Who opened, or was refused, this booking's ticket or voucher (OWNER only; the API checks it too). */
const TicketLogDialog = ({ bookingId }: { bookingId: string }) => {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("DOWNLOAD");
  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["ticket-log", bookingId, view],
    queryFn: ({ pageParam }) => getTicketAccessLogs(bookingId, view || undefined, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, _all, page) => (page * last.pageSize < last.total ? page + 1 : undefined),
    enabled: open,
    staleTime: 0,
  });
  const rows = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          Ticket log
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ticket log</DialogTitle>
          <DialogDescription>Who opened this booking's ticket, newest first.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          {VIEWS.map((v) => (
            <Button
              key={v.value}
              type="button"
              size="sm"
              variant={view === v.value ? "default" : "outline"}
              aria-pressed={view === v.value}
              onClick={() => setView(v.value)}
            >
              {v.label}
            </Button>
          ))}
        </div>
        <div className="max-h-[55vh] overflow-y-auto" aria-live="polite">
          {isPending ? (
            <p className="py-6 text-center text-sm text-gray-500">Loading...</p>
          ) : isError ? (
            <p className="py-6 text-center text-sm text-gray-500">
              Could not load the log.{" "}
              <button type="button" className="underline" onClick={() => void refetch()}>
                Retry
              </button>
            </p>
          ) : !rows.length ? (
            <p className="py-6 text-center text-sm text-gray-500">{EMPTY[view]}</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {rows.map((r) => (
                <li key={r.id} className="grid gap-0.5 py-2.5 text-sm sm:grid-cols-[1fr_auto] sm:gap-x-4">
                  <span className="font-medium text-gray-900">{logAction(r)}</span>
                  <time className="text-gray-500 sm:text-right" dateTime={r.createdAt}>
                    {new Date(r.createdAt).toLocaleString()}
                  </time>
                  <span className="break-all text-gray-600">{logPerson(r)}</span>
                  <span className="break-all text-gray-500 sm:text-right">
                    {[logDevice(r.userAgent), r.ip].filter((x) => x && x !== "—").join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {hasNextPage && (
            <div className="flex justify-center py-3">
              <Button type="button" size="sm" variant="outline" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
                {isFetchingNextPage && <ButtonSpinner />}
                Load more
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TicketLogDialog;
