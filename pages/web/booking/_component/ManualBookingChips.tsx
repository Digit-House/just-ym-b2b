import { cn } from "@/lib/utils";

type ManualFlags = {
  isManualHeld?: boolean | null;
  requiresManualConfirm?: boolean | null;
  isTicketConfirmed?: boolean | null;
  eTicketUrl?: string | null;
  status?: string | null; // transaction status
  supplierStatus?: string | null;
  holdReason?: string | null; // OWNER-only, "LOW_CREDIT" while held, "REFUNDING" while a refund runs
};

const chip =
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold";
const AMBER = "bg-amber-50 text-amber-700 border-amber-200";

// OWNER-only: callers gate on user?.type === "OWNER".
// Step chips only make sense while the booking is live: paid and not released/failed at the supplier.
export const isManualLive = (b: ManualFlags) =>
  b.status === "PAID" &&
  b.supplierStatus !== "RELEASED" &&
  b.supplierStatus !== "FAILED";

export const manualStep = (b: ManualFlags) => {
  if (!isManualLive(b)) return null;
  if (b.isTicketConfirmed) return "Confirmed";
  if (!b.requiresManualConfirm && !b.isManualHeld) return null;
  if (b.isManualHeld && !b.eTicketUrl) return "Needs ticket upload";
  if (b.eTicketUrl) return "Ready to confirm";
  return "Waiting for supplier ticket";
};

const RED = "bg-red-50 text-red-700 border-red-200";

export const HeldLowCreditChip = () => (
  <span
    className={cn(chip, RED)}
    title="Paid, but not confirmed by the supplier: low credit, or no confirmation in time."
  >
    On hold
  </span>
);

export const HeldRefundRunningChip = () => (
  <span className={cn(chip, AMBER)} title="A refund was started and has no clear answer yet.">
    Refund running
  </span>
);

export const ManualBookingChips = ({ booking }: { booking: ManualFlags }) => {
  const step = manualStep(booking);
  return (
    <>
      {booking.holdReason === "LOW_CREDIT" && booking.status === "PAID" && <HeldLowCreditChip />}
      {booking.holdReason === "REFUNDING" && booking.status === "PAID" && <HeldRefundRunningChip />}
      {booking.isManualHeld && (
        <span
          className={cn(chip, AMBER)}
          title="Booked outside the supplier system. Upload the ticket."
        >
          Manual booking
        </span>
      )}
      {step && (
        <span
          className={cn(
            chip,
            step === "Confirmed"
              ? "bg-blue-50 text-blue-700 border-blue-200"
              : AMBER,
          )}
        >
          {step}
        </span>
      )}
    </>
  );
};
