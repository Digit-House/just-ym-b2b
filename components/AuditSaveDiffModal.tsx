import { useEffect } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ModalWrapper from "@/components/ModalWrapper";
import SaveReview from "@/components/change-review/SaveReview";
import { AuditSaveT } from "@/types/contentEditor.type";

const btn =
  "inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-40";

/** One save in the shared change review, read-only (no mutation is imported here). Prev save / Next save walk the loaded list, newest first. */
const AuditSaveDiffModal = ({
  saves,
  index,
  onIndex,
  onClose,
}: {
  saves: AuditSaveT[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const save = saves[index];
  if (!save) return null;
  return (
    <ModalWrapper
      width="xl"
      closeOnBackdrop
      onClose={onClose}
      title={`${save.productName ?? "Save"} · ${format(new Date(save.createdAt), "PPp")}`}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={btn} disabled={index >= saves.length - 1} onClick={() => onIndex(index + 1)}>
            <ChevronLeft size={14} /> Prev save
          </button>
          <button type="button" className={btn} disabled={index <= 0} onClick={() => onIndex(index - 1)}>
            Next save <ChevronRight size={14} />
          </button>
          <span className="text-sm text-gray-600">
            Save {index + 1} of {saves.length}
          </span>
          {save.productId && (
            <Link to={`/admin-tickets/edit/${save.productId}/save/${save.saveId}`} state={{ save }} className="ml-auto text-sm text-indigo-600 underline">
              Open as page
            </Link>
          )}
        </div>
        <SaveReview save={save} />
      </div>
    </ModalWrapper>
  );
};

export default AuditSaveDiffModal;
