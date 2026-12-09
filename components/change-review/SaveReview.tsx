import { useMemo } from "react";
import ChangeReview from "./ChangeReview";
import { OWNER_TABS } from "./h1Items";
import { OTHER_CATEGORY, saveItems } from "./saveItems";
import type { AuditSaveT } from "@/types/contentEditor.type";

/** One audit save as the shared review: Before / After, read-only, "X of N viewed" kept per ticket and save (H3, H4). */
const SaveReview = ({ save }: { save: AuditSaveT }) => {
  const items = useMemo(() => saveItems(save), [save]);
  return (
    <ChangeReview
      key={save.saveId}
      items={items}
      categoryOrder={[...Object.values(OWNER_TABS), OTHER_CATEGORY]}
      labels={{ before: "Before", after: "After" }}
      storageKey={`changeReview:save:${save.productId ?? "-"}:${save.saveId}`}
    />
  );
};

export default SaveReview;
