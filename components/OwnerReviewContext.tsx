import { ReactNode, createContext, useContext, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AttentionItem, UnsavedChip, supplierItems } from "@/components/ticket-fields/AttentionBadge";
import { fieldLabel } from "@/util/contentLabels";
import { Switch } from "@/components/ui/switch";
import { FieldFrame, Section, sectionOfField } from "@/pages/content/_components/ContentFields";
import SupplierUpdatesPanel, {
  Resolution,
  Staged,
  SupplierBadge,
  SupplierFieldDialog,
  fieldKey,
  optionIdOfUpdate,
  flashField,
  flashUpdate,
  useProductContent,
  useSupplierUpdates,
} from "@/pages/content/_components/SupplierUpdatesPanel";
import ChangeReview from "@/components/change-review/ChangeReview";
import { NO_VALUE, OWNER_TABS, h1Items } from "@/components/change-review/h1Items";
import { setAlwaysReviewFields } from "@/graphql/contentEditorReview";
import { ProductContentT, SupplierUpdateT } from "@/types/contentEditor.type";
import { getErrMsg } from "@/util/initData";
import { invalidateTicketData } from "@/util/invalidateTicketData";

const DIFF_KEY = "contentDiffView"; // same key as the editor form: one toggle per browser (D10)

/** Owner form tab id of the section that owns an update; option and ticket type updates belong to Pricing & Packages. */
const OWNER_TAB: Record<Section, string> = {
  basic: "basic-info",
  details: "details",
  location: "location",
  media: "media",
  hours: "operating-hours",
  related: "relatedTickets",
};
const ownerTabOfField = (entityName: string, field: string) =>
  entityName === "Product" ? OWNER_TAB[sectionOfField(field)] : "options";
export const ownerTabOf = (su: SupplierUpdateT) => ownerTabOfField(su.entityName, su.field);

const changed = (a: unknown, b: unknown) => JSON.stringify(a ?? null) !== JSON.stringify(b ?? null);

const isDirty = (v: any): boolean =>
  v === true || (Array.isArray(v) ? v.some(isDirty) : !!v && typeof v === "object" && Object.values(v).some(isDirty));

/**
 * Everything that needs attention on the owner form: pending supplier updates (a staged choice counts as
 * unsaved, not pending) and fields changed in the form, read from react-hook-form dirtyFields (vs initialValues).
 */
export const ownerAttention = ({ productId, updates, staged, dirtyFields, options, defaultOptions, content }: {
  productId: string;
  updates: SupplierUpdateT[];
  staged: Staged;
  dirtyFields: any;
  options: any[] | undefined;
  /** Packages as loaded (form default values): unsaved package and ticket type edits are a diff against these. */
  defaultOptions: any[] | undefined;
  content?: ProductContentT;
}): AttentionItem[] => {
  const out = supplierItems(updates, staged, ownerTabOf, (su) => optionIdOfUpdate(su, content));
  const add = (entityName: string, entityId: string, field: string, optionId?: string | null) =>
    out.push({
      kind: "unsaved",
      tab: ownerTabOfField(entityName, field),
      optionId,
      entityName,
      entityId,
      field,
      label: fieldLabel(field),
    });
  Object.entries(dirtyFields ?? {}).forEach(([k, v]) => k !== "productOptions" && isDirty(v) && add("Product", productId, k));
  // Packages are diffed against their loaded values, not read from dirtyFields: setValue on the whole
  // productOptions array makes react-hook-form store dirtyFields.productOptions as `true`, not a per-index array.
  (Array.isArray(options) ? options : []).forEach((o, i) => {
    if (!o?.id) return;
    const d = defaultOptions?.find((x) => x?.id === o.id) ?? defaultOptions?.[i];
    Object.keys(o).forEach((k) => {
      if (k !== "ticketTypes") return changed(o[k], d?.[k]) && add("ProductOption", o.id, k, o.id);
      (Array.isArray(o.ticketTypes) ? o.ticketTypes : []).forEach((t: any, j: number) => {
        if (!t?.ticketTypeId) return;
        const dt = d?.ticketTypes?.find((x: any) => x?.ticketTypeId === t.ticketTypeId) ?? d?.ticketTypes?.[j];
        Object.keys(t).forEach((tk) => changed(t[tk], dt?.[tk]) && add("TicketType", t.ticketTypeId, tk, o.id));
      });
    });
  });
  return out;
};

type Value = {
  content?: ProductContentT;
  updates: SupplierUpdateT[];
  staged: Staged;
  /** Everything that needs attention (supplier and unsaved), built by the form. */
  items: AttentionItem[];
  /** Package to open (set by Go to field); `n` makes a repeat request a new value. */
  focus: { optionId: string; n: number } | null;
  openUpdates: (updates: SupplierUpdateT[]) => void;
  goTo: (su: SupplierUpdateT) => void;
  setTab: (id: string) => void;
  /** Open this package card. */
  focusOption: (optionId: string) => void;
  diff: boolean;
  setDiff: (on: boolean) => void;
  always: { isPending: boolean; mutate: (v: { entityName: string; entityId: string; fields: string[] }) => void };
  onShowPending: (su?: SupplierUpdateT) => void;
  /** Saved-version page: read-only, Before/After. */
  locked?: boolean;
};
const Ctx = createContext<Value | null>(null);

/** True on the saved-version page: no editing, no actions. */
export const useLocked = () => !!useContext(Ctx)?.locked;

export const useOwnerReview = () => useContext(Ctx);

const useValue = (productId: string) => {
  const qc = useQueryClient();
  const content = useProductContent(productId);
  const updates = useSupplierUpdates(productId);
  const [diff, setDiffState] = useState(() => localStorage.getItem(DIFF_KEY) === "1");
  const setDiff = (on: boolean) => {
    setDiffState(on);
    localStorage.setItem(DIFF_KEY, on ? "1" : "0");
  };
  const always = useMutation({
    mutationFn: (v: { entityName: string; entityId: string; fields: string[] }) =>
      setAlwaysReviewFields(v.entityName, v.entityId, v.fields),
    onSuccess: () => invalidateTicketData(qc, productId),
    onError: (err) => toast.error(getErrMsg(err as any, "message")),
  });
  return { content: content.data, updates: updates.data ?? [], diff, setDiff, always };
};

/** Gives the owner ticket form the diff-view toggle and the per-field "Always review" switch (D10, D13). */
const LiveProvider = ({ productId, setTab, staged = {}, onStage = () => {}, items, children }: ProviderProps) => {
  const base = useValue(productId);
  const [dialogIds, setDialogIds] = useState<string[] | null>(null);
  const [focus, setFocus] = useState<Value["focus"]>(null);
  const goTo = (su: SupplierUpdateT) => {
    setTab(ownerTabOf(su));
    const optionId = su.entityName === "ProductOption" ? su.entityId : su.locationIds?.optionId;
    if (su.entityName !== "Product" && optionId) setFocus({ optionId, n: Date.now() });
    flashField(su);
  };
  const value: Value = {
    ...base,
    staged,
    items,
    focus,
    goTo,
    setTab,
    focusOption: (optionId) => setFocus({ optionId, n: Date.now() }),
    openUpdates: (us) => setDialogIds(us.map((u) => u.id)),
    onShowPending: (su) => {
      setTab("supplier-updates");
      if (su) flashUpdate(su);
    },
  };
  return (
    <Ctx.Provider value={value}>
      {children}
      {dialogIds && (
        <SupplierFieldDialog
          productId={productId}
          updates={base.updates.filter((u) => dialogIds.includes(u.id))}
          staged={staged}
          onStage={onStage}
          onClose={() => setDialogIds(null)}
          onGoToField={goTo}
        />
      )}
    </Ctx.Provider>
  );
};

type ProviderProps = {
  productId: string;
  setTab: (id: string) => void;
  items: AttentionItem[];
  /** Supplier-update choices staged by the page; the field dialog edits them. */
  staged?: Staged;
  onStage?: (id: string, r: Resolution | null) => void;
  children: ReactNode;
};

export const OwnerReviewProvider = (props: ProviderProps) =>
  useContext(Ctx) ? <>{props.children}</> : <LiveProvider {...props} />;

export const DiffToggle = () => {
  const v = useContext(Ctx);
  if (!v || v.locked) return null;
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
      <Switch checked={v.diff} onCheckedChange={v.setDiff} aria-label="Diff view" />
      Diff view
    </label>
  );
};

/**
 * Compare-with-supplier on the owner form (H1): when the diff view is on, wraps the form tabs with the progress bar and
 * changes sidebar. `values` are the live form values; `active` is false on the History and Supplier updates tabs.
 */
export const OwnerChangeReview = ({ values, active, children }: { values: any; active: boolean; children: ReactNode }) => {
  const v = useContext(Ctx);
  const productId = v?.content?.id;
  const items = useMemo(
    () =>
      v?.content && v.diff && !v.locked && active
        ? h1Items({
            content: v.content,
            tabNames: OWNER_TABS,
            tabOf: ownerTabOfField,
            current: (entity, id, f) => {
              const o = entity === "Product" ? values : (values?.productOptions ?? []).find((x: any) => x?.id === id);
              const t =
                entity === "TicketType"
                  ? (values?.productOptions ?? []).flatMap((x: any) => x?.ticketTypes ?? []).find((x: any) => x?.ticketTypeId === id)
                  : o;
              return t && f in t ? t[f] : NO_VALUE;
            },
          })
        : [],
    [v?.content, v?.diff, v?.locked, active, values]
  );
  if (!v || !productId || !v.diff || v.locked || !active) return <>{children}</>;
  return (
    <ChangeReview
      items={items}
      labels={{ before: "Supplier original", after: "Current" }}
      storageKey={`changeReview:owner-form:${productId}`}
      categoryOrder={Object.values(OWNER_TABS)}
      onNavigate={(it) => {
        if (it.nav?.tab) v.setTab(it.nav.tab);
        if (it.nav?.optionId) v.focusOption(it.nav.optionId);
      }}
    >
      {children}
    </ChangeReview>
  );
};

type Entity = "Product" | "ProductOption" | "TicketType";

/**
 * Wraps one form control: adds "Always review" and, in diff view, the supplier baseline on the left.
 * `current` is the live form value. Renders the bare control until the review data has loaded.
 */
export const ReviewField = ({
  entity = "Product",
  entityId,
  names,
  label,
  current,
  children,
}: {
  entity?: Entity;
  entityId?: string;
  names: string[];
  label: string;
  current: unknown;
  children: ReactNode;
}) => {
  const v = useContext(Ctx);
  const c = v?.content;
  if (!v || !c) return <>{children}</>;
  let meta: any;
  if (entity === "Product") meta = c;
  else if (entity === "ProductOption") meta = c.productOptions.find((o) => o.id === entityId);
  else meta = c.productOptions.flatMap((o) => o.ticketTypes).find((t) => t.id === entityId);
  if (!meta) return <>{children}</>;
  const id = entity === "Product" ? c.id : entityId!;
  const have = meta.alwaysReviewFields ?? [];
  return (
    <FieldFrame
      boxed
      names={names}
      label={label}
      current={current}
      ctx={{
        meta: { ...meta, editedFields: meta.editedFields ?? [], alwaysReviewFields: have },
        diff: v.diff,
        entityName: entity,
        entityId: id,
        updates: v.updates.filter((u) => u.entityId === id && !v.staged[u.id]),
        dirty: (() => {
          const mine = v.items.filter((i) => i.kind === "unsaved" && i.entityName === entity && i.entityId === id);
          return mine.map((i) => i.field);
        })(),
        onOpenUpdates: v.openUpdates,
        busy: v.always.isPending,
        locked: v.locked,
        onShowPending: v.onShowPending,
        onToggleAlways: (ns, on) =>
          v.always.mutate({
            entityName: entity,
            entityId: id,
            fields: on ? Array.from(new Set([...have, ...ns])) : have.filter((f: string) => !ns.includes(f)),
          }),
      }}
    >
      {children}
    </FieldFrame>
  );
};

/** Anchor and badge for a control that has no ReviewField (owner media tab). */
export const OwnerFieldBox = ({ entityId, fields, children }: { entityId: string; fields: string[]; children: ReactNode }) => {
  const v = useContext(Ctx);
  const us = (v?.updates ?? []).filter((u) => u.entityName === "Product" && fields.includes(u.field) && !v!.staged[u.id]);
  const unsaved = (v?.items ?? []).some((i) => i.kind === "unsaved" && i.entityName === "Product" && fields.includes(i.field));
  return (
    <div data-field-key={fields.map((f) => fieldKey("Product", entityId, f)).join(" ")} className="space-y-3">
      {(us.length > 0 || unsaved) && (
        <div className="flex items-center justify-end gap-2">
          {us.length > 0 && <SupplierBadge count={us.length} onClick={() => v!.openUpdates(us)} />}
          {unsaved && <UnsavedChip />}
        </div>
      )}
      {children}
    </div>
  );
};

/** Ticket type card: header (title left, supplier badge and unsaved chip right) and the scroll anchor for every field of the type. */
export const OwnerTicketTypeBox = ({
  ticketTypeId,
  title,
  className,
  children,
}: {
  ticketTypeId?: string;
  title: ReactNode;
  className?: string;
  children: ReactNode;
}) => {
  const v = useContext(Ctx);
  const mine = (u: { entityName: string; entityId: string }) => u.entityName === "TicketType" && u.entityId === ticketTypeId;
  const us = ticketTypeId ? (v?.updates ?? []).filter((u) => mine(u) && !v!.staged[u.id]) : [];
  const unsaved = !!ticketTypeId && (v?.items ?? []).some((i) => i.kind === "unsaved" && mine(i));
  // every update of this type, staged too, so "Go to field" from the Supplier updates tab always finds the card
  const fields = Array.from(new Set(["name", ...(v?.updates ?? []).filter(mine).map((u) => u.field)]));
  return (
    <div data-field-key={ticketTypeId ? fields.map((f) => fieldKey("TicketType", ticketTypeId, f)).join(" ") : undefined} className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        {title}
        {(us.length > 0 || unsaved) && (
          <div className="ml-auto flex items-center justify-end gap-2">
            {us.length > 0 && <SupplierBadge count={us.length} onClick={() => v!.openUpdates(us)} />}
            {unsaved && <UnsavedChip />}
          </div>
        )}
      </div>
      {children}
    </div>
  );
};

/** The Supplier updates tab, wired so each row can go to its field. */
export const OwnerUpdatesPanel = ({ productId, staged, onStage }: { productId: string; staged?: Staged; onStage?: (id: string, r: Resolution | null) => void }) => (
  <SupplierUpdatesPanel
    productId={productId}
    staged={staged}
    onStage={onStage}
    onGoToField={useContext(Ctx)?.goTo}
    categoryOf={(su) => OWNER_TABS[ownerTabOf(su)] ?? ownerTabOf(su)}
    categoryOrder={Object.values(OWNER_TABS)}
  />
);
