import { useParams } from "react-router-dom";
import { usePreview } from "./usePreview";
import PageContainer from "@/components/PageContainer";
import BackBtn from "@/components/BackBtn";
import { format } from "date-fns";
import { parseDay } from "@/lib/ticketDate";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatPrice,
  formatRefundAmount,
  getStatusStyles,
  paymentStatusLabel,
} from "@/lib/bookingFormat";
import { getErrMsg, preFixImg } from "@/util/initData";
import {
  Download,
  Mail,
  User,
  CreditCard,
  FileText,
  Info,
  RefreshCw,
  Upload,
  X,
} from "lucide-react"; // Added Info and RefreshCw
import ResendModel from "./_component/ResendModal";
import {
  ManualBookingChips,
  isManualLive,
} from "@/pages/web/booking/_component/ManualBookingChips";
import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUser } from "@/provider/UserProvider";
import { Button } from "@/components/ui/button";
import {
  confirmBooking,
  refreshBooking,
  uploadBookingVoucher,
} from "@/graphql/booking";
import { toast } from "sonner";
import { notifyManualConfirmChanged } from "@/hooks/useManualConfirmCount";
import SupplierStatusBadge from "@/pages/web/booking/_component/SupplierStatusBadge";
import BookingFailedApology from "@/pages/web/booking/_component/BookingFailedApology";
import MascotLoader from "@/components/MascotLoader";
import ButtonSpinner from "@/components/ButtonSpinner";
import HeldBookingActions from "@/pages/web/booking/_component/HeldBookingActions";
import TicketLockPanel from "@/pages/web/booking/_component/TicketLockPanel";
import PdfPageEditor from "./_components/PdfPageEditor";
import {
  MAX_VOUCHER_BYTES,
  PageRef,
  PdfSource,
  buildMerged,
  countPages,
  imageFileToPdf,
  isImageType,
  isPdfType,
  pagesOf,
  fetchTicketBytes,
  isHttpUrl,
} from "./_components/pdfHelpers";
import SavedTicketDialog from "./_components/SavedTicketDialog";

const REFUND_SOURCE_LABEL: Record<string, string> = {
  OWNER_BUTTON: "Refund button",
  STRIPE_WEBHOOK: "Stripe dashboard",
  MMQR_WEBHOOK: "AYA refund",
  MMQR_MANUAL: "AYA Merchant Portal (recorded by hand)",
};

const NOT_UPLOADED_MSG = "Upload the ticket before you confirm this booking.";

const Preview = () => {
  const { id } = useParams();
  const {
    bookingDetail,
    setBookingDetail,
    total,
    loading,
    resendLoading,
    setResendLoading,
    confirmLoading,
    setConfirmLoading,
    refetchBookingDetail,
  } = usePreview(id);
  const { user } = useUser();

  const downloadTicket = (ticketUrl: string) => {
    const link = document.createElement("a");
    link.href = ticketUrl;
    link.target = "_blank";
    link.click();
  };

  const isOwner = user?.type === "OWNER";
  const [refreshLoading, setRefreshLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // The working document lives here, not in the dialog, so closing the dialog keeps it.
  const [sources, setSources] = useState<PdfSource[]>([]);
  const [pages, setPages] = useState<PageRef[]>([]);
  const [mergedRaw, setMerged] = useState<{
    bytes: Uint8Array;
    url: string;
    sources: PdfSource[];
    pages: PageRef[];
  } | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | undefined>(undefined);
  // Selection follows the page key through reorder and delete; a removed page falls back to the first.
  const selKey = pages.some((p) => p.key === selectedKey) ? selectedKey : pages[0]?.key;
  const selPage = Math.max(1, pages.findIndex((p) => p.key === selKey) + 1);
  const [docId, setDocId] = useState<string | undefined>(undefined);
  // Only a merge built from the current pages and booking may be previewed or saved.
  const merged =
    mergedRaw && mergedRaw.sources === sources && mergedRaw.pages === pages && docId === id
      ? mergedRaw
      : null;

  // <Preview/> is reused across booking ids: never carry a document to another booking.
  useEffect(() => {
    setPreviewOpen(false);
    setSources([]);
    setPages([]);
    setDocId(undefined);
  }, [id]);
  const [addLoading, setAddLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Rebuild the final PDF whenever the page list changes; blob URL revoked on change/unmount.
  useEffect(() => {
    setMerged(null);
    if (!pages.length) return;
    let dead = false;
    let url: string | null = null;
    buildMerged(sources, pages)
      .then((bytes) => {
        if (dead) return;
        url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
        setMerged({ bytes, url, sources, pages });
      })
      .catch((err) => !dead && toast.error(getErrMsg(err, "message")));
    return () => {
      dead = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [sources, pages]);

  const handleRefresh = async () => {
    if (!isOwner || !id) {
      window.location.reload();
      return;
    }
    setRefreshLoading(true);
    try {
      const res = await refreshBooking(id);
      const out = (res.data as any)?.refreshBooking;
      if (out?.isTicketReady && !out.eTicketUrl) {
        toast.error(
          "Voucher still held: the logo edit needs a developer fix. See the Discord alert.",
        );
        setRefreshLoading(false);
        return;
      }
      window.location.reload();
    } catch (err) {
      toast.error(getErrMsg(err, "message"));
      setRefreshLoading(false);
    }
  };

  // Picking only reads files locally; nothing is uploaded until Save. A bad file is reported by name and the rest are kept.
  const addFiles = async (files: File[]) => {
    setAddLoading(true);
    const newSources: PdfSource[] = [];
    const newPages: PageRef[] = [];
    for (const file of files) {
      try {
        let bytes: Uint8Array;
        if (isPdfType(file.type)) bytes = new Uint8Array(await file.arrayBuffer());
        else if (isImageType(file.type)) bytes = await imageFileToPdf(file);
        else throw new Error("not a PDF or image (JPEG, PNG, WebP)");
        const count = await countPages(bytes);
        const src = { id: crypto.randomUUID(), name: file.name, bytes };
        newSources.push(src);
        newPages.push(...pagesOf(src, count));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "unreadable";
        toast.error(`${file.name}: ${/encrypt/i.test(msg) ? "password-protected PDFs are not supported" : msg}`);
      }
    }
    if (newPages.length) {
      setDocId(id);
      setSources((p) => [...p, ...newSources]);
      setPages((p) => [...p, ...newPages]);
      setPreviewOpen(true);
    }
    setAddLoading(false);
  };

  // Needs CORS on the ticket host; on any failure leave state untouched.
  const handleEditSaved = async () => {
    if (!bookingDetail?.eTicketUrl) return;
    setEditLoading(true);
    try {
      const bytes = await fetchTicketBytes(id ?? "", bookingDetail.eTicketUrl);
      await addFiles([new File([bytes as BlobPart], "current-ticket.pdf", { type: "application/pdf" })]);
    } catch {
      toast.error("Could not load the saved ticket for editing. Download it, then add it with Replace.");
    } finally {
      setEditLoading(false);
    }
  };

  const handlePickVoucher = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length) void addFiles(files);
  };

  const clearDoc = () => {
    setPreviewOpen(false);
    setSources([]);
    setPages([]);
  };

  const discardDoc = () => {
    if (window.confirm("Discard the ticket you are building? All pages will be removed."))
      clearDoc();
  };

  const mergedTooBig = !!merged && merged.bytes.length > MAX_VOUCHER_BYTES;
  // The file is overwritten in storage before the backend can refuse, so a held, unpaid booking must not save.
  const heldUnpaid = !!bookingDetail?.isManualHeld && bookingDetail.status !== "PAID";
  const saveDisabled = uploadLoading || addLoading || !merged || mergedTooBig || heldUnpaid;
  const saveTitle = heldUnpaid ? "The booking is not paid." : undefined;

  const handleSaveVoucher = async () => {
    if (!merged || mergedTooBig || !id || uploadLoading || heldUnpaid) return;
    setUploadLoading(true);
    try {
      const res = await uploadBookingVoucher(
        id,
        new File([merged.bytes as BlobPart], "voucher.pdf", { type: "application/pdf" }),
        isHttpUrl(bookingDetail?.eTicketUrl) ? bookingDetail.eTicketUrl : undefined,
      );
      const out = (res.data as any)?.uploadBookingVoucher;
      toast.success("Voucher uploaded");
      notifyManualConfirmChanged();
      if (bookingDetail && out) {
        if (isHttpUrl(out.eTicketUrl)) {
          setBookingDetail({ ...bookingDetail, eTicketUrl: out.eTicketUrl });
        } else if (!isHttpUrl(bookingDetail.eTicketUrl)) {
          // older backend returned a relative URL and there is no absolute one to keep
          await refetchBookingDetail(id);
        }
      }
      clearDoc();
    } catch (err) {
      toast.error(getErrMsg(err as any, "message"));
    } finally {
      setUploadLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!id) return;
    setConfirmLoading(true);
    try {
      const res = await confirmBooking(id);
      if (res.data) {
        setConfirmLoading(false);
        notifyManualConfirmChanged();
        window.location.reload();
        toast.success("Booking Confirmed Successfully");
      }
    } catch (err) {
      toast.error(
        getErrMsg(err as any, "code") === "TICKET_NOT_UPLOADED" ||
          String(getErrMsg(err as any, "message")).includes(
            "TICKET_NOT_UPLOADED",
          )
          ? NOT_UPLOADED_MSG
          : getErrMsg(err as any, "message"),
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  // Helper component for text with Info Icon and Tooltip
  const InfoText = ({
    text,
    maxLength = 20,
  }: {
    text: string;
    maxLength?: number;
  }) => {
    const shouldTruncate = text.length > maxLength;

    return (
      <div className="flex items-center gap-1.5 group relative max-w-full">
        <span className="truncate" title={shouldTruncate ? text : undefined}>
          {shouldTruncate ? text.substring(0, maxLength) + "..." : text}
        </span>

        {shouldTruncate && (
          <>
            <Info
              size={14}
              className="text-indigo-400 cursor-help shrink-0 hover:text-indigo-600 transition-colors"
            />
            {/* Tooltip */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-gray-900 text-white text-xs rounded shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none">
              <p className="break-words leading-relaxed">{text}</p>
              {/* Tooltip Arrow */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-gray-900"></div>
            </div>
          </>
        )}
      </div>
    );
  };

  if (loading || !bookingDetail) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <MascotLoader label="Loading booking..." />
      </div>
    );
  }

  return (
    <PageContainer>
      {/* Header with Back and Refresh Buttons */}
      <div className="flex items-center justify-between mb-6">
        <BackBtn route="/bookings" title="Back to My Bookings" />
        <Button
          variant="outline"
          size="icon"
          onClick={handleRefresh}
          disabled={refreshLoading}
          title="Refresh Page"
          className="rounded-full hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200"
        >
          <RefreshCw
            size={18}
            className={refreshLoading ? "animate-spin" : ""}
          />
        </Button>
      </div>

      <div className="flex flex-col gap-6">
        {/* HEADER SECTION */}
        <div className="border-b border-[#E2E8F0] pb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Left: Status & Time */}
            <div className="space-y-2">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-2xl font-bold text-[#0F172B]">
                  {bookingDetail.transactionRefNumber}
                </h2>
                {bookingDetail.status && (
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium ${getStatusStyles(bookingDetail.status)}`}
                  >
                    {paymentStatusLabel(bookingDetail.status)}
                  </span>
                )}
                {isOwner &&
                  (bookingDetail.isManualHeld && isManualLive(bookingDetail) ? (
                    <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-amber-50 text-amber-700 border-amber-200">
                      Supplier: book manually
                    </span>
                  ) : (
                    <SupplierStatusBadge
                      status={bookingDetail.supplierStatus}
                      prefix="Supplier status:"
                    />
                  ))}
                {isOwner && <ManualBookingChips booking={bookingDetail} />}
                <BookingFailedApology
                  transactionId={bookingDetail.id}
                  isFailed={
                    bookingDetail.status === "FAILED" ||
                    bookingDetail.supplierStatus === "FAILED"
                  }
                  sentAt={bookingDetail.bookingFailedApologySentAt}
                  voucherCode={bookingDetail.bookingFailedApologyVoucherCode}
                  onSent={(sentAt, voucherCode) =>
                    setBookingDetail({
                      ...bookingDetail,
                      bookingFailedApologySentAt: sentAt,
                      bookingFailedApologyVoucherCode: voucherCode,
                    })
                  }
                />
                {!isOwner && bookingDetail.isTicketConfirmed && (
                  <div className="bg-blue-100 border border-blue-200 px-3 py-1 rounded-[4px]">
                    <p className="text-blue-700 text-sm font-medium">
                      Ticket Confirmed
                    </p>
                  </div>
                )}
              </div>
              {isOwner && (
                <TicketLockPanel key={bookingDetail.id} bookingId={bookingDetail.id} kind="TICKET" />
              )}
              {isOwner && (bookingDetail.holdReason === "LOW_CREDIT" || bookingDetail.holdReason === "REFUNDING") && bookingDetail.status === "PAID" && (
                <div className="grid gap-2 rounded-md border border-amber-300 bg-amber-50 p-3">
                  {bookingDetail.holdReason === "LOW_CREDIT" && (
                    <p className="text-sm text-amber-800">
                      On hold. Paid, but not confirmed by the supplier: low credit, or no confirmation in time. Check the credit, then Resume, or Refund the customer.
                    </p>
                  )}
                  <HeldBookingActions
                    transactionId={bookingDetail.id}
                    reference={bookingDetail.transactionRefNumber}
                    amount={bookingDetail.transactedAmount}
                    currencyCode={bookingDetail.currencyCode}
                    holdReason={bookingDetail.holdReason}
                    paymentMethod={bookingDetail.paymentMethod}
                    onDone={() => id && void refetchBookingDetail(id)}
                  />
                </div>
              )}
              {isOwner && bookingDetail.isManualHeld && (
                <p className="text-sm text-amber-700">
                  Book this ticket with the supplier, upload the PDF, then
                  confirm.
                </p>
              )}
              <div className="flex items-center gap-4 text-sm text-[#45556C]">
                <span>
                  <span className="font-semibold">Transacted:</span>{" "}
                  {format(
                    new Date(bookingDetail.transactedTime),
                    "dd MMM yyyy hh:mm a",
                  )}
                </span>
                {bookingDetail.paidTime && (
                  <span>
                    <span className="font-semibold">Paid:</span>{" "}
                    {format(
                      new Date(bookingDetail.paidTime),
                      "dd MMM yyyy hh:mm a",
                    )}
                  </span>
                )}
              </div>
            </div>

            {/* Right: Total & IDs */}
            <div className="text-right">
              <p className="text-sm text-[#45556C] mb-1">Total Amount</p>
              <p className="text-3xl font-bold text-[#F54900]">
                {formatPrice(
                  total || bookingDetail.transactedAmount,
                  bookingDetail.currencyCode,
                )}
              </p>
              {isOwner && !!Number(bookingDetail.globaltixTransactionId) && (
                <div className="text-xs text-gray-400 mt-1">
                  Supplier ID: {bookingDetail.globaltixTransactionId}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* REFUND */}
        {bookingDetail.status === "REFUNDED" && (
          <div className="border border-violet-200 rounded-[10px] overflow-hidden">
            <div className="bg-violet-50 border-b border-violet-200 py-3 px-6">
              <p className="text-violet-900 text-lg font-medium">Refund</p>
            </div>
            <dl className="grid gap-3 p-6 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-[#45556C]">Refunded amount</dt>
                <dd>
                  {bookingDetail.refundedAmount != null
                    ? formatRefundAmount(bookingDetail.refundedAmount, bookingDetail.refundedCurrency ?? bookingDetail.currencyCode)
                    : "-"}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#45556C]">Refunded at</dt>
                <dd>{bookingDetail.refundedAt ? format(new Date(bookingDetail.refundedAt), "dd MMM yyyy hh:mm a") : "-"}</dd>
              </div>
              {isOwner && (
                <>
                  <div>
                    <dt className="font-semibold text-[#45556C]">Source</dt>
                    <dd>{bookingDetail.refundSource ? REFUND_SOURCE_LABEL[bookingDetail.refundSource] ?? bookingDetail.refundSource : "-"}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#45556C]">Refunded by</dt>
                    <dd>{bookingDetail.refundedBy || "-"}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="font-semibold text-[#45556C]">Reason (staff only)</dt>
                    <dd className="whitespace-pre-wrap break-words">{bookingDetail.refundReason || "-"}</dd>
                  </div>
                </>
              )}
            </dl>
          </div>
        )}

        {/* TRANSACTION INFORMATION */}
        <div className="border border-gray-300 rounded-[10px] overflow-hidden">
          <div className="bg-slate-100 border-b border-slate-200 py-3 px-6 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-slate-600" />
            <p className="text-[#0F172B] text-lg font-medium">
              Transaction Details
            </p>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <InfoRow label="Transacted By" value={bookingDetail.transactedBy} />
            <InfoRow
              label="Payment Method"
              value={bookingDetail.paymentMethod}
            />
            {bookingDetail.paymentMethod === "AYAPAY" && (
              <InfoRow
                label="Payment Amount"
                value={formatPrice(
                  bookingDetail.paymentDetail?.amount,
                  "MMK", // AYA Pay always charges in MMK
                )}
              />
            )}
            <InfoRow label="Group Name" value={bookingDetail.groupName} />
            <InfoRow
              label="Members In Group"
              value={bookingDetail.membersInGroup?.toString()}
            />

            <div className="md:col-span-2 lg:col-span-3 space-y-1">
              <p className="text-xs text-[#64748B] uppercase font-semibold">
                Remarks
              </p>
              <p className="text-sm text-[#0F172B] bg-slate-50 p-2 rounded border border-slate-100">
                {bookingDetail.remarks || "-"}
              </p>
            </div>
          </div>
        </div>

        {/* CUSTOMER INFORMATION */}
        <div className="border border-gray-300 rounded-[10px] overflow-hidden">
          <div className="bg-indigo-100 border-b border-indigo-200 py-3 px-6 flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-700" />
            <p className="text-[#0F172B] text-lg font-medium">
              Customer Information
            </p>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Guest/Contact Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-[#45556C] uppercase tracking-wide">
                Guest / Contact
              </h3>
              <InfoRow label="Guest Name" value={bookingDetail.guestName} />
              <InfoRow label="Guest Email" value={bookingDetail.guestEmail} />
              <InfoRow
                label="Guest Phone"
                value={
                  `${bookingDetail.mobilePrefix || ""} ${
                    bookingDetail.guestPhone || ""
                  }`.trim() || "-"
                }
              />
              <InfoRow
                label="Alternate Email"
                value={bookingDetail.alternateEmail}
              />
            </div>

            {/* Other Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-[#45556C] uppercase tracking-wide">
                Identification
              </h3>
              <InfoRow
                label="Customer Name"
                value={bookingDetail.customerName}
              />
              <InfoRow
                label="Passport Number"
                value={bookingDetail.passportNumber}
              />
            </div>
          </div>
        </div>

        {/* PRODUCT / BOOKING DETAILS */}
        <div className="w-full border border-gray-300 rounded-[10px] overflow-hidden">
          <div className="bg-indigo-100 border-b border-indigo-200 py-3 px-6 flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-700" />
            <p className="text-[#0F172B] text-lg font-medium">
              Product Tickets
            </p>
          </div>
          <div className="overflow-x-auto">
            <Table className="min-w-[1000px]">
              <TableHeader>
                <TableRow className="bg-indigo-100 hover:bg-indigo-100">
                  <TableHead className="w-[80px]">QR</TableHead>
                  <TableHead className="w-[120px]">Code</TableHead>
                  <TableHead className="max-w-[250px]">Product Name</TableHead>
                  <TableHead>Ticket Type</TableHead>
                  <TableHead>Visit Date & Time</TableHead>
                  <TableHead>Issued Date</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead>From Reseller</TableHead>
                  <TableHead>Rate (THB)</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead className="text-right">Total (THB)</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {bookingDetail.bookingTickets.map((data, i) => (
                  <TableRow key={i}>
                    {/* QR Code */}
                    <TableCell>
                      <div className="relative w-10 h-10">
                        {data.qrCode ? (
                          <img
                            alt="base 64 image"
                            src={`data:image/png;base64,${data.qrCode}`}
                            width={40}
                            height={40}
                            className="rounded"
                          />
                        ) : (
                          <img
                            alt="ticket image"
                            src={preFixImg(data.image)}
                            className="object-cover object-center w-10 h-10 rounded-xl"
                          />
                        )}
                      </div>
                    </TableCell>

                    {/* Code */}
                    <TableCell>
                      <span className="text-sm text-[#155DFC] font-medium">
                        {data.code}
                      </span>
                    </TableCell>

                    {/* Product Info - Updated with Info Icon */}
                    <TableCell className="max-w-[250px]">
                      <div className="flex flex-col gap-1">
                        <InfoText text={data.productName} maxLength={20} />
                        <div className="text-xs text-[#64748B] pl-1">
                          <InfoText
                            text={data.productOptionName}
                            maxLength={25}
                          />
                        </div>
                      </div>
                    </TableCell>

                    {/* Ticket Type */}
                    <TableCell>
                      <p className="text-sm text-[#314158]">
                        {data.ticketTypeName}
                      </p>
                    </TableCell>

                    {/* Visit Date & Time */}
                    <TableCell>
                      <div className="flex flex-col">
                        <p className="text-sm text-[#314158]">
                          {format(parseDay(data.visitDate), "dd MMM yyyy")}
                        </p>
                        {data.eventTime && (
                          <p className="text-xs text-gray-500">
                            {format(data.eventTime, "hh:mm a")}
                          </p>
                        )}
                      </div>
                    </TableCell>

                    {/* Issued Date */}
                    <TableCell>
                      <p className="text-sm text-[#314158]">
                        {data.issuedDate
                          ? format(data.issuedDate, "dd MMM yyyy")
                          : "-"}
                      </p>
                    </TableCell>

                    {/* Format */}
                    <TableCell>
                      <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                        {data.ticketFormat}
                      </span>
                    </TableCell>

                    {/* From Reseller */}
                    <TableCell>
                      {data.fromResellerId ? (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                          Yes
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </TableCell>

                    {/* Rate */}
                    <TableCell>
                      <p className="text-sm text-[#314158]">
                        {data.price.toFixed(2)}
                      </p>
                    </TableCell>

                    {/* Qty */}
                    <TableCell>
                      <p className="text-sm font-medium text-[#0F172B]">
                        {data.quantity}
                      </p>
                    </TableCell>

                    {/* Sub Total */}
                    <TableCell className="text-right">
                      <p className="text-sm text-[#F54900] font-bold">
                        {(data.price * data.quantity).toFixed(2)}
                      </p>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* FOOTER ACTIONS */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4">
          <div className="text-sm text-gray-500">
            {isOwner && bookingDetail.viewTicketUrl && (
              <a
                href={bookingDetail.viewTicketUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:underline text-indigo-600"
              >
                View Ticket URL
              </a>
            )}
          </div>

          <div className="flex items-center gap-4">
            {(!bookingDetail.requiresManualConfirm ||
              bookingDetail.isTicketConfirmed) && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setResendLoading(true)}
                  disabled={resendLoading}
                  className="flex items-center gap-2"
                >
                  {resendLoading ? (
                    <ButtonSpinner />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                  {resendLoading ? "Loading..." : "Resend Email"}
                </Button>
                <Button
                  disabled={resendLoading}
                  onClick={() => downloadTicket(bookingDetail.eTicketUrl)}
                  className="flex items-center gap-2 bg-indigo-700 hover:bg-indigo-800"
                >
                  <Download className="w-4 h-4" />
                  Download E-Ticket
                </Button>
              </>
            )}

            {isOwner && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handlePickVoucher}
                />
                {pages.length ? (
                  <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={() => setPreviewOpen(true)} className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Review ticket ({pages.length} {pages.length === 1 ? "page" : "pages"})
                    </Button>
                    <Button variant="outline" disabled={uploadLoading} onClick={discardDoc}>
                      Discard
                    </Button>
                    <Button disabled={saveDisabled} title={saveTitle} onClick={handleSaveVoucher} className="flex items-center gap-2">
                      {uploadLoading && <ButtonSpinner />}
                      {uploadLoading ? "Saving..." : "Save"}
                    </Button>
                  </div>
                ) : (
                  bookingDetail.eTicketUrl ? (
                    <div className="flex items-center gap-2">
                      <Button variant="outline" onClick={() => setViewOpen(true)} className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        View ticket
                      </Button>
                      {!heldUnpaid && (
                        <>
                          <Button variant="outline" disabled={addLoading || editLoading} onClick={handleEditSaved}>
                            {editLoading && <ButtonSpinner />}
                            Edit pages
                          </Button>
                          <Button
                            variant="outline"
                            disabled={addLoading || editLoading}
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-2"
                          >
                            <Upload className="w-4 h-4" />
                            Replace
                          </Button>
                        </>
                      )}
                    </div>
                  ) : heldUnpaid ? null : (
                    <Button
                      variant="outline"
                      disabled={addLoading}
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2"
                    >
                      {addLoading ? <ButtonSpinner /> : <Upload className="w-4 h-4" />}
                      Choose voucher PDF or images
                    </Button>
                  )
                )}
                {bookingDetail.eTicketUrl && (
                  <SavedTicketDialog
                    open={viewOpen}
                    onOpenChange={setViewOpen}
                    url={bookingDetail.eTicketUrl}
                    bookingId={id}
                  />
                )}
                <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                  <DialogContent
                    className="inset-0 m-auto flex h-[94vh] w-[96vw] max-w-[96vw] translate-x-0 translate-y-0 flex-col sm:max-w-[min(96vw,1400px)]"
                    // a dragged page card is portalled outside the dialog: dropping it must not count as an outside click
                    onInteractOutside={(e) => {
                      if ((e.target as HTMLElement | null)?.closest?.("[data-rfd-draggable-id],[data-rfd-drag-handle-draggable-id]")) e.preventDefault();
                    }}
                  >
                    <DialogHeader>
                      <DialogTitle className="truncate pr-6">Review ticket ({pages.length} pages)</DialogTitle>
                    </DialogHeader>
                    <PdfPageEditor
                      sources={sources}
                      pages={pages}
                      onChange={setPages}
                      onAddFiles={(f) => void addFiles(f)}
                      mergedSize={merged ? merged.bytes.length : null}
                      maxBytes={MAX_VOUCHER_BYTES}
                      busy={uploadLoading || addLoading}
                      selectedKey={selKey}
                      onSelect={setSelectedKey}
                    >
                    {merged ? (
                      <iframe
                        key={`${merged.url}|${selPage}`}
                        src={`${merged.url}#page=${selPage}&navpanes=0&view=FitH`}
                        title="Voucher preview"
                        // the PDF viewer keeps keyboard focus, which blocks Escape: hand focus back to the dialog once it loads
                        onLoad={(e) => e.currentTarget.closest<HTMLElement>('[data-slot="dialog-content"]')?.focus()}
                        className="min-h-0 w-full flex-1 rounded border"
                      />
                    ) : (
                      <div className="flex flex-1 items-center justify-center"><ButtonSpinner /></div>
                    )}
                    </PdfPageEditor>
                    <DialogFooter className="relative z-10">
                      <Button type="button" variant="outline" onClick={() => setPreviewOpen(false)}>
                        Close
                      </Button>
                      <Button disabled={saveDisabled} title={saveTitle} onClick={handleSaveVoucher}>
                        {uploadLoading && <ButtonSpinner />}
                        {uploadLoading ? "Saving..." : "Save"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </>
            )}

            {isOwner &&
              bookingDetail.requiresManualConfirm &&
              !bookingDetail.isTicketConfirmed && (
                <Button
                  disabled={confirmLoading || !bookingDetail.eTicketUrl}
                  title={
                    !bookingDetail.eTicketUrl ? NOT_UPLOADED_MSG : undefined
                  }
                  onClick={handleConfirm}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {confirmLoading && <ButtonSpinner />}
                  {confirmLoading ? "Loading..." : "Confirm Booking"}
                </Button>
              )}
          </div>
        </div>
      </div>
      <ResendModel
        open={resendLoading}
        onClose={() => setResendLoading(false)}
        email={bookingDetail.guestEmail || ""}
        id={bookingDetail.id}
      />
    </PageContainer>
  );
};

// Helper component for consistent row rendering
const InfoRow = ({
  label,
  value,
}: {
  label: string;
  value: string | number | undefined | null;
}) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-100 pb-2 last:border-0">
    <p className="text-sm text-[#64748B] min-w-[140px]">{label}</p>
    <p className="text-sm font-medium text-[#0F172B] text-right break-all">
      {value !== undefined && value !== null && value !== "" ? value : "-"}
    </p>
  </div>
);

export default Preview;
