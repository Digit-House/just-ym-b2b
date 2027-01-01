import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ButtonSpinner from "@/components/ButtonSpinner";
import {
  BookingKindT,
  getTicketLockState,
  lockTickets,
  markBookingRefunded,
  TicketLockStateT,
  unlockTickets,
} from "@/graphql/ticketLock";
import { LOCK_REASON_TEXT, lockError, parseAmount } from "@/lib/ticketLock";
import { StepUpCancelled } from "@/lib/stepUp";
import { useStepUp } from "@/provider/StepUpProvider";
import { useUser } from "@/provider/UserProvider";
import TicketLogDialog from "./TicketLogDialog";

type Props = { bookingId: string; kind: BookingKindT };

type Action = "lock" | "refund" | "unlock";

const TEXT_MAX = 500;

const COPY: Record<Action, { title: string; description: string; button: string }> = {
  lock: {
    title: "Lock tickets?",
    description: "The customer's ticket and voucher links stop working.",
    button: "Lock tickets",
  },
  refund: {
    title: "Record refund",
    description: "This only records a refund. Refund the customer in Stripe or AYA first.",
    button: "Record refund",
  },
  unlock: {
    title: "Unlock tickets?",
    description: "The customer's ticket and voucher links work again.",
    button: "Unlock tickets",
  },
};

/** Lock state and actions for one booking (OWNER only). */
const TicketLockPanel = ({ bookingId, kind }: Props) => {
  const { user } = useUser();
  const isOwner = user?.type === "OWNER";
  const queryClient = useQueryClient();
  const runWithStepUp = useStepUp();
  const queryKey = ["ticket-lock", kind, bookingId];
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey,
    queryFn: () => getTicketLockState({ bookingId, kind }),
    enabled: isOwner,
    retry: 1,
    staleTime: 0,
  });

  const [action, setAction] = useState<Action | null>(null);
  const [text, setText] = useState("");
  const [amount, setAmount] = useState("");
  const [forceText, setForceText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isOwner) return null;

  if (!data) {
    if (!isError) return null;
    return (
      <p className="text-sm text-gray-500">
        Could not load the lock state.{" "}
        <button type="button" className="underline" disabled={isFetching} onClick={() => void refetch()}>
          Retry
        </button>
      </p>
    );
  }

  const open = (next: Action) => {
    setAction(next);
    setText("");
    setAmount("");
    setForceText(null);
    setError(null);
  };
  const close = () => {
    if (!busy) setAction(null);
  };

  const parsedAmount = parseAmount(amount);
  const needsText = action === "lock" || action === "refund";
  const invalid = (needsText && !text.trim()) || (action === "refund" && parsedAmount === null);

  const send = (current: Action): Promise<TicketLockStateT> => {
    const target = { bookingId, kind };
    if (current === "lock") return lockTickets(target, text.trim());
    if (current === "refund") {
      return runWithStepUp((code) => markBookingRefunded(target, text.trim(), parsedAmount ?? undefined, code));
    }
    return unlockTickets(target, forceText ? true : undefined);
  };

  const run = async () => {
    if (busy || !action || invalid) return;
    setBusy(true);
    setError(null);
    try {
      queryClient.setQueryData(queryKey, await send(action));
      toast.success(
        action === "lock" ? "Tickets locked" : action === "refund" ? "Refund recorded" : "Tickets unlocked",
      );
      setAction(null);
    } catch (err) {
      if (err instanceof StepUpCancelled) return;
      const failure = lockError(err);
      if (failure.type === "force") setForceText(failure.text);
      else if (failure.type === "stale") {
        toast.error(failure.text);
        setAction(null);
        void refetch();
      } else setError(failure.text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-2 rounded-md border border-gray-200 bg-white p-3">
      {data.isLocked && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
          <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-red-50 text-red-700 border-red-200">
            Tickets locked
          </span>
          {LOCK_REASON_TEXT[data.ticketLockReason ?? ""] ?? data.ticketLockReason}
        </p>
      )}
      {data.refundedAt && (
        <p className="text-sm text-gray-600">
          Refund recorded {new Date(data.refundedAt).toLocaleString()}
          {data.refundedAmount != null && `, amount ${data.refundedAmount.toLocaleString()}`}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {!data.isLocked && (
          <Button type="button" size="sm" variant="destructive-outline" disabled={busy} onClick={() => open("lock")}>
            Lock tickets
          </Button>
        )}
        {!data.refundedAt && (
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => open("refund")}>
            Record refund
          </Button>
        )}
        {data.isLocked && (
          <Button type="button" size="sm" disabled={busy} onClick={() => open("unlock")}>
            Unlock tickets
          </Button>
        )}
        <TicketLogDialog bookingId={bookingId} />
      </div>
      <Dialog open={!!action} onOpenChange={(o) => !o && close()}>
        {action && (
          <DialogContent showCloseButton={!busy} onInteractOutside={(e) => busy && e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>{COPY[action].title}</DialogTitle>
              <DialogDescription>{forceText ?? COPY[action].description}</DialogDescription>
            </DialogHeader>
            {needsText && (
              <label className="grid gap-1 text-sm font-medium">
                {action === "lock" ? "Reason (required, staff only)" : "Note (required, staff only)"}
                <Textarea
                  value={text}
                  maxLength={TEXT_MAX}
                  rows={3}
                  disabled={busy}
                  onChange={(e) => setText(e.target.value)}
                />
                <span className="text-xs font-normal text-gray-500" aria-live="polite">
                  {text.length}/{TEXT_MAX}
                </span>
              </label>
            )}
            {action === "refund" && (
              <label className="grid gap-1 text-sm font-medium">
                Amount (optional)
                <Input
                  value={amount}
                  inputMode="decimal"
                  disabled={busy}
                  aria-invalid={parsedAmount === null}
                  onChange={(e) => setAmount(e.target.value)}
                />
                {parsedAmount === null && (
                  <span className="text-xs font-normal text-red-600">Enter a number, 0 or more.</span>
                )}
              </label>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={busy} onClick={close}>
                Cancel
              </Button>
              <Button
                type="button"
                variant={action === "unlock" && !forceText ? "default" : "destructive"}
                disabled={busy || invalid}
                onClick={() => void run()}
              >
                {busy && <ButtonSpinner />}
                {forceText ? "Unlock anyway" : COPY[action].button}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
};

export default TicketLockPanel;
