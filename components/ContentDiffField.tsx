import { ReactNode } from "react";
import ChangeCard from "@/components/change-review/ChangeCard";
import { kindOf, same } from "@/components/change-review/helpers";

/**
 * Diff body of one content field (D10). When the field was edited and differs from the supplier baseline it is a
 * shared change card: Supplier original beside Current, Current being `children`, the editable control. Otherwise
 * "Same as supplier" beside Current. Never saves the baseline (N11).
 * `disabled` disables every input (fieldset) and hides the actions.
 */
const ContentDiffField = ({
  field,
  label,
  edited,
  baseline,
  current,
  pending,
  onShowPending,
  disabled,
  locked,
  changeId,
  stack,
  children,
}: {
  field: string;
  label?: string;
  edited: boolean;
  baseline: unknown;
  current: unknown;
  pending?: boolean;
  onShowPending?: () => void;
  disabled?: boolean;
  /** Saved-version page: columns read Before / After. */
  locked?: boolean;
  /** Anchor of the card in the changes sidebar. */
  changeId?: string;
  /** Wide control (English and Myanmar lists): Before above Current, both full width. */
  stack?: boolean;
  children: ReactNode;
}) => {
  const control = (
    <fieldset data-diff-current disabled={disabled} className="min-w-0 flex-1">
      {children}
    </fieldset>
  );
  const changed = edited && !same(baseline, current);
  // One ChangeCard in every state, so the control keeps its place in the tree and keeps focus while the value crosses the baseline.
  return (
    <div className="space-y-3">
      <ChangeCard
        embedded
        item={{
          id: changeId ?? field,
          category: "",
          label: label ?? field,
          field,
          before: baseline,
          after: current,
          kind: kindOf(field, baseline, current),
        }}
        labels={locked ? { before: "Before", after: "After" } : { before: "Supplier original", after: "Current" }}
        unchanged={!changed}
        stack={stack}
        afterNode={<div>{control}</div>}
      />
      {pending && (
        <p className="text-xs text-amber-700">
          Supplier has a newer value.{" "}
          {onShowPending && !disabled && (
            <button type="button" onClick={onShowPending} className="font-medium underline">
              Review it in Supplier updates
            </button>
          )}
        </p>
      )}
    </div>
  );
};

export default ContentDiffField;
