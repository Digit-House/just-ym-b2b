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
import { Link } from "react-router-dom";
import { attachSupplierBooking, refundHeldBooking, resumeHeldBooking } from "@/graphql/booking";
import { notifyBookingOpsChanged } from "@/hooks/useOpsGroupCount";
import { opsInfo, type OpsAction } from "@/lib/bookingOpsStatus";
import { formatPrice, formatRefundAmount } from "@/lib/bookingFormat";
import { useUser } from "@/provider/UserProvider";
import { getErrMsg } from "@/util/initData";

type Props = {
  transactionId: string;
  status?: string | null; // opsStatus: decides which buttons show
  /** Opens the file picker on the detail page. Without it, Upload ticket links to that page. */
  onUpload?: () => void;
  reference: string;
  amount: number | string;
  currencyCode?: string | null;
  paymentMethod?: string | null;
  /** Runs after a successful action (and when the booking turned out to be no longer held). */
  onDone: () => void;
};

type Action = Exclude<OpsAction, "upload">;

const REASON_MAX = 500;

/** Buttons for a held booking, chosen by its opsStatus (OWNER only; callers gate). */
const HeldBookingActions = ({ transactionId, status, onUpload, reference, amount, currencyCode, paymentMethod, onDone }: Props) => {
  const { user } = useUser();
  const [action, setAction] = useState<Action | null>(null);
  const [code, setCode] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [manualStep, setManualStep] = useState(false);
  const [reason, setReason] = useState("");
  const [supplierRef, setSupplierRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The list is refreshed on close: refreshing now would reload the booking page and drop this dialog.
  const [stale, setStale] = useState(false);
  // A refund with no clear answer: a card settles by itself, MMQR waits for the owner to check the portal.
  const refunding = status === "REFUND_IN_PROGRESS";
  const confirmOnly = refunding && paymentMethod === "AYAPAY";

  const actions = opsInfo(status)?.actions ?? [];
  // Attaching moves no money and books nothing, so the API asks no code for it.
  const askCode = action !== "attach" && (!!user?.twoFactorEnabled || needCode);
  const refMissing = action === "attach" && !supplierRef.trim();
  const total = formatPrice(amount, currencyCode);

  const open = (a: Action) => {
    setAction(a);
    setCode("");
    setNeedCode(false);
    setManualStep(false);
    setReason("");
    setSupplierRef("");
    setError(null);
    // A running refund only has the manual confirmation step.
    if (confirmOnly) setManualStep(true);
  };
  const close = () => {
    if (busy) return;
    if (stale) return refreshOnly();
    setAction(null);
  };
  const finish = (msg: string) => {
    toast.success(msg);
    setAction(null);
    setStale(false);
    notifyBookingOpsChanged();
    onDone();
  };

  // Closes the dialog and refreshes the list/detail without claiming success.
  const refreshOnly = () => {
    setAction(null);
    setStale(false);
    notifyBookingOpsChanged();
    onDone();
  };

  const run = async () => {
    if (busy || !action || refMissing || (askCode && !/^\d{6}$/.test(code))) return;
    setBusy(true);
    setError(null);
    try {
      if (action === "attach") {
        const res = await attachSupplierBooking(transactionId, supplierRef.trim());
        finish(
          res.opsStatus === "NEEDS_CONFIRMATION"
            ? "Supplier booking matched. Check the ticket, then confirm."
            : "Supplier booking matched. The ticket is fetched automatically in a few minutes.",
        );
      } else if (action === "resume") {
        // holdReason null also covers "already resumed": that is success too.
        await resumeHeldBooking(transactionId, askCode ? code : undefined);
        finish(`Booking ${reference} resumed`);
      } else {
        const res = await refundHeldBooking(transactionId, askCode ? code : undefined, manualStep, reason.trim() || undefined);
        if (res.status === "REFUNDED") {
          finish(`Booking ${reference} refunded: ${formatRefundAmount(res.refundedAmount ?? amount, res.refundedCurrency ?? currencyCode)}`);
        } else if (res.status === "REFUND_IN_PROGRESS") {
          toast.info(res.message || "This refund is still running. Check again in a minute.");
          refreshOnly();
        } else {
          // The step-up code was spent on this call (2FA is one-time); the confirm call needs a new one.
          setCode("");
          setManualStep(true);
          setStale(true);
          setError(res.message || "The payment is not refunded yet. Refund it in the AYA Merchant Portal first.");
        }
      }
    } catch (err) {
      const c = String(getErrMsg(err as any, "code") ?? "");
      const m = String(getErrMsg(err as any, "message") ?? "");
      const is = (k: string) => c.includes(k) || m.includes(k);
      if (is("OWNER_2FA_NOT_ENROLLED")) {
        setError("Turn on two-factor authentication for your account first (Settings, General).");
      } else if (is("STEP_UP_RATE_LIMITED")) {
        setCode("");
        setError("Too many wrong codes. Wait 15 minutes.");
      } else if (is("TWO_FACTOR_REQUIRED") || is("STEP_UP_CODE_REQUIRED")) {
        setNeedCode(true);
        setError("Enter your 6-digit authenticator code.");
      } else if (is("TWO_FACTOR_INVALID") || is("STEP_UP_CODE_INVALID")) {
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

  if (refunding && !confirmOnly) {
    return <p className="text-sm text-amber-800">The refund is running. This updates by itself.</p>;
  }

  const title = action === "attach" ? "Add the supplier booking ref" : action === "resume" ? "Resume this booking?" : confirmOnly ? "Confirm manual refund" : manualStep ? "Refund in the AYA Merchant Portal" : "Refund this booking?";

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {confirmOnly && (
          <Button type="button" size="sm" variant="destructive-outline" disabled={busy} onClick={() => open("refund")}>
            Confirm manual refund
          </Button>
        )}
        {actions.includes("resume") && (
          <Button type="button" size="sm" disabled={busy} onClick={() => open("resume")}>
            Resume
          </Button>
        )}
        {actions.includes("upload") &&
          (onUpload ? (
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onUpload}>
              Upload ticket
            </Button>
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link to={`/cart/preview/${transactionId}`}>Upload ticket</Link>
            </Button>
          ))}
        {actions.includes("attach") && (
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => open("attach")}>
            Add supplier ref
          </Button>
        )}
        {actions.includes("refund") && (
          <Button type="button" size="sm" variant="destructive-outline" disabled={busy} onClick={() => open("refund")}>
            Refund
          </Button>
        )}
      </div>
      <Dialog open={!!action} onOpenChange={(o) => !o && close()}>
        <DialogContent showCloseButton={!busy} onInteractOutside={(e) => busy && e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {action === "resume" &&
                `Book ${reference} with the supplier now.${status === "HELD_LOW_CREDIT" ? " Make sure supplier credit has been topped up." : ""}`}
              {action === "attach" &&
                `Already booked ${reference} in the supplier portal? Enter that booking's reference. We check that its tickets match what the customer paid for, then fetch the ticket. You still press Confirm.`}
              {action === "refund" && !manualStep && `The full amount, ${total}, is returned to the customer and booking ${reference} is cancelled.`}
              {action === "refund" && manualStep &&
                (confirmOnly
                  ? "The payment provider gave no clear answer. Check the payment portal first. Confirm only when the money is refunded there."
                  : "Refund this payment in the AYA Merchant Portal first. Done?")}
            </DialogDescription>
          </DialogHeader>
          {action === "attach" && (
            <label className="grid gap-1 text-sm font-medium">
              Supplier booking ref
              <Input
                value={supplierRef}
                maxLength={40}
                autoComplete="off"
                disabled={busy}
                onChange={(e) => setSupplierRef(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void run()}
              />
            </label>
          )}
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
              disabled={busy || refMissing || (askCode && code.length !== 6)}
              onClick={() => void run()}
            >
              {busy && <ButtonSpinner />}
              {action === "attach" ? "Check and add" : action === "resume" ? "Resume booking" : confirmOnly ? "Confirm manual refund" : manualStep ? "Done, refund now" : `Refund ${total}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default HeldBookingActions;
