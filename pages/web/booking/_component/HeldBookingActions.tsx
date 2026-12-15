import { useState } from "react";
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
import { refundHeldBooking, resumeHeldBooking } from "@/graphql/booking";
import { notifyLowCreditHoldChanged } from "@/hooks/useLowCreditHoldCount";
import { formatPrice, formatRefundAmount } from "@/lib/bookingFormat";
import { useUser } from "@/provider/UserProvider";
import { getErrMsg } from "@/util/initData";

type Props = {
  transactionId: string;
  reference: string;
  amount: number | string;
  currencyCode?: string | null;
  /** Runs after a successful Resume or Refund (and when the booking turned out to be no longer held). */
  onDone: () => void;
};

type Action = "resume" | "refund";

const REASON_MAX = 500;

/** Resume / Refund buttons for a booking held for low supplier credit (OWNER only; callers gate). */
const HeldBookingActions = ({ transactionId, reference, amount, currencyCode, onDone }: Props) => {
  const { user } = useUser();
  const [action, setAction] = useState<Action | null>(null);
  const [code, setCode] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [manualStep, setManualStep] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const askCode = !!user?.twoFactorEnabled || needCode;
  const total = formatPrice(amount, currencyCode);

  const open = (a: Action) => {
    setAction(a);
    setCode("");
    setNeedCode(false);
    setManualStep(false);
    setReason("");
    setError(null);
  };
  const close = () => {
    if (!busy) setAction(null);
  };
  const finish = (msg: string) => {
    toast.success(msg);
    setAction(null);
    notifyLowCreditHoldChanged();
    onDone();
  };

  // Closes the dialog and refreshes the list/detail without claiming success.
  const refreshOnly = () => {
    setAction(null);
    notifyLowCreditHoldChanged();
    onDone();
  };

  const run = async () => {
    if (busy || !action || (askCode && !/^\d{6}$/.test(code))) return;
    setBusy(true);
    setError(null);
    try {
      if (action === "resume") {
        // holdReason null also covers "already resumed": that is success too.
        await resumeHeldBooking(transactionId, askCode ? code : undefined);
        finish(`Booking ${reference} resumed`);
      } else {
        const res = await refundHeldBooking(transactionId, askCode ? code : undefined, manualStep, reason.trim() || undefined);
        if (res.status === "REFUNDED") {
          finish(`Booking ${reference} refunded: ${formatRefundAmount(res.refundedAmount ?? amount, res.refundedCurrency ?? currencyCode)}`);
        } else if (res.status === "REFUND_IN_PROGRESS") {
          toast.info("This refund is still running. Check again in a minute.");
          refreshOnly();
        } else if (!manualStep) {
          // The step-up code was spent on this call (2FA is one-time); the confirm call needs a new one.
          setCode("");
          setManualStep(true);
        }
        else setError(res.message || "The payment is not refunded yet. Refund it in the AYA Merchant Portal first.");
      }
    } catch (err) {
      const c = String(getErrMsg(err as any, "code") ?? "");
      const m = String(getErrMsg(err as any, "message") ?? "");
      const is = (k: string) => c.includes(k) || m.includes(k);
      if (is("TWO_FACTOR_REQUIRED")) {
        setNeedCode(true);
        setError("Enter your 6-digit authenticator code.");
      } else if (is("TWO_FACTOR_INVALID")) {
        setCode("");
        setError("That code is not valid. Try the next code.");
      } else if (is("NOT_HELD") || is("ALREADY_REFUNDED")) {
        // The booking changed under us: close and refresh so the list shows the truth.
        toast.error(is("ALREADY_REFUNDED") ? "This booking is already refunded." : "This booking is no longer on hold.");
        refreshOnly();
      } else if (is("REFUND_IN_PROGRESS")) {
        toast.info("This refund is still running. Check again in a minute.");
        refreshOnly();
      } else if (is("REASON_TOO_LONG")) {
        setError(`The reason is too long. Use at most ${REASON_MAX} characters.`);
      } else {
        setError(is("RESUME_FAILED") ? `The supplier rejected the booking: ${m.replace("RESUME_FAILED", "").replace(/^[\s:-]+/, "") || "no reason given"}` : m);
      }
    } finally {
      setBusy(false);
    }
  };

  const title = action === "resume" ? "Resume this booking?" : manualStep ? "Refund in the AYA Merchant Portal" : "Refund this booking?";

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={busy} onClick={() => open("resume")}>
          Resume
        </Button>
        <Button type="button" size="sm" variant="destructive-outline" disabled={busy} onClick={() => open("refund")}>
          Refund
        </Button>
      </div>
      <Dialog open={!!action} onOpenChange={(o) => !o && close()}>
        <DialogContent showCloseButton={!busy} onInteractOutside={(e) => busy && e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {action === "resume" && `Book ${reference} with the supplier now. Make sure supplier credit has been topped up.`}
              {action === "refund" && !manualStep && `The full amount, ${total}, is returned to the customer and booking ${reference} is cancelled.`}
              {action === "refund" && manualStep && "Refund this payment in the AYA Merchant Portal first. Done?"}
            </DialogDescription>
          </DialogHeader>
          {action === "refund" && !manualStep && (
            <label className="grid gap-1 text-sm font-medium">
              Reason (optional, staff only)
              <Textarea
                value={reason}
                maxLength={REASON_MAX}
                rows={3}
                disabled={busy}
                placeholder="Why is this booking refunded? The customer does not see this."
                onChange={(e) => setReason(e.target.value)}
              />
              <span className="text-xs font-normal text-gray-500" aria-live="polite">
                {reason.length}/{REASON_MAX}
              </span>
            </label>
          )}
          {askCode && (
            <label className="grid gap-1 text-sm font-medium">
              {manualStep ? "Enter a new code from your authenticator app" : "Authenticator code"}
              <Input
                value={code}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="6-digit code"
                disabled={busy}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                onKeyDown={(e) => e.key === "Enter" && void run()}
              />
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
              variant={action === "refund" ? "destructive" : "default"}
              disabled={busy || (askCode && code.length !== 6)}
              onClick={() => void run()}
            >
              {busy && <ButtonSpinner />}
              {action === "resume" ? "Resume booking" : manualStep ? "Done, refund now" : `Refund ${total}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default HeldBookingActions;
