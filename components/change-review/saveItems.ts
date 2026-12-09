import { fieldLabel } from "@/util/contentLabels";
import { isPriceField } from "@/util/contentLabels";
import { BASIC_FIELDS, fieldNames, sectionOfField } from "@/pages/content/_components/ContentFields";
import type { AuditSaveT } from "@/types/contentEditor.type";
import { OWNER_TABS } from "./h1Items";
import { hash, kindOf, same } from "./helpers";
import type { ReviewItem } from "./types";

export const OTHER_CATEGORY = "Other";
const PRICING = OWNER_TABS.options;
const SECTION_TAB = { basic: "basic-info", details: "details", location: "location", media: "media", hours: "operating-hours", related: "relatedTickets" } as const;
const BASIC = new Set([...fieldNames(BASIC_FIELDS), "category", "category_relation_id"]);
const LOCATION = new Set(["countryId", "city", "city_relation_id", "timezoneOffset"]);

/** Owner form tab (folder) of a changed field; packages, ticket types and every price or currency belong to Pricing & Packages. */
export const saveCategory = (entityName: string, field: string): string => {
  if (entityName === "ProductOption" || entityName === "TicketType") return PRICING;
  if (entityName !== "Product") return OTHER_CATEGORY;
  if (field === "currency" || isPriceField(field) || field === "originalPrice") return PRICING;
  const s = sectionOfField(field);
  if (s !== "basic") return OWNER_TABS[SECTION_TAB[s]];
  if (LOCATION.has(field)) return OWNER_TABS.location;
  return BASIC.has(field) ? OWNER_TABS["basic-info"] : OTHER_CATEGORY; // status, publish and other owner-only fields
};

/** One card per field a save changed (H3, H4), in the folder of its form tab. */
export const saveItems = (save: AuditSaveT): ReviewItem[] =>
  save.changes.flatMap((c) => {
    const o = (c.oldValues ?? {}) as Record<string, unknown>;
    const n = (c.newValues ?? {}) as Record<string, unknown>;
    const currency = (n.currency ?? o.currency) as string | undefined;
    const where = c.entityLabel && c.entityName !== "Product" ? c.entityLabel : undefined;
    return [...new Set([...Object.keys(o), ...Object.keys(n)])]
      .filter((f) => !same(o[f], n[f]))
      .map((f): ReviewItem => ({
        id: `${save.saveId}:${c.id}:${f}`,
        category: saveCategory(c.entityName, f),
        label: fieldLabel(f),
        sub: where,
        field: f,
        currency,
        before: o[f],
        after: n[f],
        kind: kindOf(f, o[f], n[f]),
        version: hash([o[f], n[f]]),
      }));
  });
