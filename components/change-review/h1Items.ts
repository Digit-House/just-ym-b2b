import { fieldLabel } from "@/util/contentLabels";
import { fieldKey } from "@/pages/content/_components/SupplierUpdatesPanel";
import type { ProductContentT } from "@/types/contentEditor.type";
import { hash, isEditorHidden, kindOf, same } from "./helpers";
import type { ReviewItem } from "./types";

/** Returned by `current` when the form has no value for the field: the field is skipped, not treated as empty. */
export const NO_VALUE = Symbol("no value");

/** Form tab names in form order, by tab id. */
export const OWNER_TABS: Record<string, string> = {
  "basic-info": "Basic Info",
  details: "Details",
  location: "Location",
  media: "Media",
  "operating-hours": "Operating Hours",
  options: "Pricing & Packages",
  relatedTickets: "Related Tickets",
};
export const EDITOR_TABS: Record<string, string> = {
  basic: "Basic",
  details: "Details",
  location: "Location",
  media: "Media",
  options: "Options",
  related: "Related tickets",
};

/**
 * Compare-with-supplier cards (H1): every field the supplier baseline says was edited and whose current form value
 * still differs. `current` reads the live form value; `tabOf` gives the form tab id that holds the field.
 */
export const h1Items = ({ content, current, tabOf, tabNames, hidePrices, include }: {
  content: ProductContentT;
  current: (entityName: string, entityId: string, field: string) => unknown;
  tabOf: (entityName: string, field: string) => string;
  tabNames: Record<string, string>;
  /** Editor: sell, nett and markup fields never get a card (N2). */
  hidePrices?: boolean;
  /** Fields that have a card in this form. */
  include?: (entityName: string, field: string) => boolean;
}): ReviewItem[] => {
  const out: ReviewItem[] = [];
  const add = (entityName: string, entityId: string, meta: ProductContentT | undefined, sub?: string, optionId?: string) =>
    (meta?.editedFields ?? []).forEach((field) => {
      if ((hidePrices && isEditorHidden(field)) || (include && !include(entityName, field))) return;
      const after = current(entityName, entityId, field);
      if (after === NO_VALUE) return;
      const before = meta?.supplierBaseline?.[field];
      if (same(before, after)) return;
      const tab = tabOf(entityName, field);
      out.push({
        id: fieldKey(entityName, entityId, field),
        category: tabNames[tab] ?? tab,
        label: fieldLabel(field),
        field,
        sub,
        before,
        after,
        kind: kindOf(field, before, after),
        version: hash([before, after]),
        nav: { tab, optionId },
      });
    });
  add("Product", content.id, content);
  content.productOptions.forEach((o) => {
    add("ProductOption", o.id, o as any, o.name, o.id);
    o.ticketTypes.forEach((t) => add("TicketType", t.id, t as any, `${t.name} (${o.name})`, o.id));
  });
  return out;
};
