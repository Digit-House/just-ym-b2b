import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, RefreshCw, Ticket, Trash2 } from "lucide-react";
import PageContainer from "@/components/PageContainer";
import EmptyState from "@/components/EmptyState";
import MascotLoader from "@/components/MascotLoader";
import ImageUpload from "@/components/ImageUpload";
import InputField from "@/components/InputField";
import TextInput from "@/components/ticket-fields/TextInput";
import AttentionBadge, { AttentionItem, UnsavedChip, supplierItems } from "@/components/ticket-fields/AttentionBadge";
import { fieldLabel } from "@/util/contentLabels";
import PackageCardShell from "@/components/ticket-fields/PackageCardShell";
import PackagesHeader from "@/components/ticket-fields/PackagesHeader";
import BackBtn from "@/components/BackBtn";
import ReviewStatusBadge from "@/components/ReviewStatusBadge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { updateProductContent } from "@/graphql/contentEditor";
import {
  errorCode,
  refreshProductContent,
  setAlwaysReviewFields,
  submitContentForReview,
} from "@/graphql/contentEditorReview";
import { getSignedUrlAndImageDataUpload } from "@/util";
import { getErrMsg } from "@/util/initData";
import { invalidateTicketData } from "@/util/invalidateTicketData";
import { sameRichText } from "@/lib/richText";
import { stopDictation, useDictation } from "@/lib/voice/dictation";
import { redeemInfo, redeemOrder } from "@/lib/redeemWindow";
import { ContentMediaT, ContentOptionT, ProductContentT, ReviewMetaT, SupplierUpdateT } from "@/types/contentEditor.type";
import AddRelated from "@/pages/admin/tickets/_components/AddRelated";
import { searchRelatedProducts } from "@/graphql/contentEditorReview";
import ChangeReview from "@/components/change-review/ChangeReview";
import ImageChangeCards from "@/components/change-review/ImageChangeCards";
import { EDITOR_TABS, NO_VALUE, h1Items } from "@/components/change-review/h1Items";
import { BASIC_FIELDS, DETAIL_FIELDS, LOCATION_FIELDS, OPTION_FIELDS, fieldNames } from "./_components/ContentFields";
import SupplierUpdatesPanel, {
  Resolution,
  Staged,
  SupplierBadge,
  SupplierFieldDialog,
  fieldKey,
  flashField,
  flashUpdate,
  optionIdOfUpdate,
  handleConflict,
  isConflict,
  stagedList,
  useProductContent,
  useSupplierUpdates,
} from "./_components/SupplierUpdatesPanel";
import {
  BASIC_GROUPS,
  Bind,
  DETAIL_GROUPS,
  FieldCtx,
  FieldFrame,
  FieldGroup,
  FieldSpec,
  InfoCard,
  LOCATION_GROUPS,
  OPTION_GROUPS,
  ReadOnlyField,
  SectionCard,
  renderSpecs,
  sectionOfField,
} from "./_components/ContentFields";

type Edits = Record<string, any>;
const DIFF_KEY = "contentDiffView";
type TabId = "basic" | "details" | "location" | "media" | "related" | "options" | "updates";

/** Edit keys of rich text fields (option descriptions). */
const RICH_KEY = /^o:[^:]+:description(_mm)?$/;
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const cleanMedia = (m: ContentMediaT[] | undefined) => (m ?? []).filter((x) => x.path);
const activeFirst = <T extends { deletedAt?: string | null }>(xs: T[]) => [
  ...xs.filter((x) => !x.deletedAt),
  ...xs.filter((x) => x.deletedAt),
];

// Active options in redeem order, deleted ones last; the index is the position in activeFirst (Package N label).
const optionsInOrder = (xs: ContentOptionT[]) => {
  const list = activeFirst(xs);
  const n = list.filter((x) => !x.deletedAt).length;
  const idx = [...redeemOrder(list.slice(0, n)), ...Array.from({ length: list.length - n }, (_, j) => n + j)];
  return idx.map((i) => [list[i], i] as const);
};

const DeletedBadge = ({ at }: { at: string }) => (
  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
    Deleted {new Date(at).toLocaleDateString()}
  </span>
);

/** Server value behind an edit key: p:<field>, o:<optionId>:<field>, t:<optionId>:<ticketTypeId>. */
const serverValue = (data: ProductContentT, key: string) => {
  const [kind, a, b] = key.split(":");
  if (kind === "p") return data[a];
  const option = data.productOptions.find((o) => o.id === a);
  if (kind === "o") return option?.[b];
  const tt = option?.ticketTypes.find((t) => t.id === b);
  return kind === "c" ? tt?.customOriginalPrice : tt?.name;
};
/** c: keys hold the typed text; empty means "use the supplier price" (null). */
const norm = (key: string, v: any) => {
  if (key === "p:media") return cleanMedia(v);
  if (key === "p:relatedProducts")
    return (v ?? []).map((x: any) => ({ productId: x.productId || x.id, linkBack: x.linkBack || false }));
  if (key.startsWith("c:")) return v === "" || v == null ? null : Number(v);
  return v;
};
/** Mirrors the server: a custom original price must be a number above 0. */
const priceError = (v: number | null) => (v !== null && !(Number.isFinite(v) && v > 0) ? "Enter a price above 0, or leave empty to use the supplier price." : "");

const ContentTicketEdit = () => {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, isLoading, isError, refetch } = useProductContent(id);
  const updates = useSupplierUpdates(id);
  const [tab, setTab] = useState<TabId>("basic");
  const [openOpts, setOpenOpts] = useState<Set<string>>(new Set());
  const [edits, setEdits] = useState<Edits>({});
  const [staged, setStaged] = useState<Staged>({});
  const [dialogIds, setDialogIds] = useState<string[] | null>(null);
  const stagedCount = Object.keys(staged).length;
  const [uploading, setUploading] = useState(0);
  const [diff, setDiff] = useState(() => localStorage.getItem(DIFF_KEY) === "1");
  const toggleDiff = (on: boolean) => {
    setDiff(on);
    localStorage.setItem(DIFF_KEY, on ? "1" : "0");
  };

  const changed = data
    ? Object.keys(edits).filter((k) =>
        RICH_KEY.test(k)
          ? !sameRichText(edits[k], serverValue(data, k))
          : !same(norm(k, edits[k]), norm(k, serverValue(data, k))),
      )
    : [];
  const dirty = changed.length > 0 || stagedCount > 0;
  const badPrice = changed.some((k) => k.startsWith("c:") && priceError(norm(k, edits[k])));

  // Unsaved-changes warning for tab close and for in-app links (the app has no data router for useBlocker).
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href]");
      if (a && a.getAttribute("href")?.startsWith("/") && !window.confirm("You have unsaved changes. Leave this page?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const save = useMutation({
    mutationFn: (_sent: Edits) => {
      const input: Record<string, any> = { id };
      const opts: Record<string, any> = {};
      for (const k of changed) {
        const [kind, a, b] = k.split(":");
        const v = norm(k, edits[k]);
        if (kind === "p") input[a] = v;
        else if (kind === "o") (opts[a] ??= { id: a })[b] = v;
        else {
          const tts: any[] = ((opts[a] ??= { id: a }).ticketTypes ??= []);
          const tt = tts.find((x) => x.id === b) ?? tts[tts.push({ id: b }) - 1];
          tt[kind === "c" ? "customOriginalPrice" : "name"] = v;
        }
      }
      if (Object.keys(opts).length) input.productOptions = Object.values(opts);
      if (stagedCount) input.resolutions = stagedList(staged);
      return updateProductContent(input);
    },
    onSuccess: async (_d, sent) => {
      toast.success("Ticket content saved");
      // Keep what was typed while the save was running.
      setEdits((e) => Object.fromEntries(Object.entries(e).filter(([k, v]) => v !== sent[k])));
      setStaged({});
      await invalidateTicketData(qc, id);
    },
    onError: (err) => {
      if (isConflict(err)) void handleConflict(qc, id, setStaged);
      else toast.error(getErrMsg(err as any, "message"));
    },
  });

  // Save while the microphone is on: the last words land first, then the page has the newest edits.
  const [writing, setWriting] = useState(false);
  const voiceOn = useDictation((s) => s.phase !== "idle");
  const latest = useRef({ edits, dirty, badPrice, uploading });
  latest.current = { edits, dirty, badPrice, uploading };
  const writingNow = useRef(false); // state is too late for a second click in the same tick
  const onSave = async () => {
    if (writingNow.current) return;
    if (useDictation.getState().phase !== "idle") {
      writingNow.current = true;
      setWriting(true);
      try {
        await stopDictation();
        // The insert re-rendered the page; one tick lets the mutation pick up that render's options.
        await new Promise((r) => setTimeout(r));
      } finally {
        writingNow.current = false;
        setWriting(false);
      }
      const l = latest.current;
      if (!l.dirty || l.uploading > 0 || l.badPrice) return;
      return save.mutate(l.edits);
    }
    save.mutate(edits);
  };

  const reloadAll = () => invalidateTicketData(qc, id);

  const refresh = useMutation({
    mutationFn: () => refreshProductContent(id),
    onSuccess: () => {
      toast.success("Refreshed from supplier");
      reloadAll();
    },
    onError: (err) => {
      if (errorCode(err) === "REFRESH_RATE_LIMITED")
        toast.error("Refreshed less than a minute ago. Try again in a minute.");
      else toast.error(getErrMsg(err as any, "message"));
      reloadAll();
    },
  });

  const submit = useMutation({
    mutationFn: () => submitContentForReview(id),
    onSuccess: () => {
      toast.success("Submitted for review");
      reloadAll();
    },
    onError: (err) => toast.error(getErrMsg(err as any, "message")),
  });

  const always = useMutation({
    mutationFn: (v: { entityName: string; entityId: string; fields: string[] }) =>
      setAlwaysReviewFields(v.entityName, v.entityId, v.fields),
    onSuccess: () => invalidateTicketData(qc, id),
    onError: (err) => toast.error(getErrMsg(err as any, "message")),
  });

  if (isLoading) return <MascotLoader label="Loading ticket..." className="min-h-[60vh]" />;
  if (isError || !data)
    return (
      <EmptyState className="min-h-[60vh]" title="Error loading ticket" description="We couldn't load this ticket.">
        <Button onClick={() => refetch()}>Retry</Button>
      </EmptyState>
    );

  const mk = (key: string, sv: unknown, prune = true): Bind => ({
    value: key in edits ? edits[key] : sv,
    onChange: (v) =>
      setEdits((e) => {
        const n = { ...e };
        if (prune && same(v, sv)) delete n[key];
        else n[key] = v;
        return n;
      }),
  });
  const bindProduct = (f: string) => mk(`p:${f}`, data[f]);

  const uploadImage = async (file: File) => {
    setUploading((n) => n + 1);
    try {
      const res: any = await getSignedUrlAndImageDataUpload(file, "PRODUCT_MEDIA");
      if (res?.status === 200 && res.url) return res.url as string;
      toast.error(res?.message ? `Image upload failed: ${res.message}` : "Image upload failed");
    } finally {
      setUploading((n) => n - 1);
    }
    return null;
  };

  const tabOf = (k: string): TabId => {
    const [kind, f] = k.split(":");
    if (kind !== "p") return "options";
    const s = sectionOfField(f);
    return s === "hours" ? "basic" : s; // this page has no hours tab
  };
  const tabOfUpdate = (su: SupplierUpdateT): TabId => (su.entityName === "Product" ? tabOf(`p:${su.field}`) : "options");
  const allUpdates = updates.data ?? [];
  const changedItems = changed.map((k): AttentionItem => {
    const [kind, a, b] = k.split(":");
    const base = { kind: "unsaved" as const, tab: tabOf(k), optionId: kind === "p" ? null : a };
    if (kind === "p") return { ...base, entityName: "Product", entityId: data.id, field: a, label: fieldLabel(a) };
    if (kind === "o") return { ...base, entityName: "ProductOption", entityId: a, field: b, label: fieldLabel(b) };
    const field = kind === "c" ? "customOriginalPrice" : "name";
    return { ...base, entityName: "TicketType", entityId: b, field, label: fieldLabel(field) };
  });
  // A staged choice counts as unsaved, not as pending supplier change.
  const items: AttentionItem[] = [
    ...supplierItems(allUpdates, staged, tabOfUpdate, (su) => optionIdOfUpdate(su, data)),
    ...changedItems,
  ];
  const itemsOf = (t: TabId) => (t === "updates" ? items.filter((i) => i.kind === "supplier" || i.staged) : items.filter((i) => i.tab === t));
  const onStage = (sid: string, res: Resolution | null) =>
    setStaged((prev) => {
      const n = { ...prev };
      if (res) n[sid] = res;
      else delete n[sid];
      return n;
    });
  const goToField = (su: SupplierUpdateT) => {
    setTab(tabOfUpdate(su));
    const optionId = su.entityName === "ProductOption" ? su.entityId : su.locationIds?.optionId;
    if (su.entityName !== "Product" && optionId) setOpenOpts((prev) => new Set(prev).add(optionId));
    flashField(su);
  };
  /** Field badge for controls without a FieldFrame (cover, gallery). */
  const productBadge = (field: string) => {
    const us = allUpdates.filter((u) => u.entityName === "Product" && u.field === field && !staged[u.id]);
    const dirtyField = items.some((i) => i.kind === "unsaved" && i.entityName === "Product" && i.field === field);
    return us.length || dirtyField ? (
      <div className="flex items-center justify-end gap-2">
        {us.length > 0 && <SupplierBadge count={us.length} onClick={() => setDialogIds(us.map((u) => u.id))} />}
        {dirtyField && <UnsavedChip />}
      </div>
    ) : null;
  };
  const ctxFor = (entityName: string, entityId: string, meta: ReviewMetaT): FieldCtx => ({
    meta: { ...meta, editedFields: meta.editedFields ?? [], alwaysReviewFields: meta.alwaysReviewFields ?? [] },
    diff,
    entityName,
    entityId,
    updates: allUpdates.filter((u) => u.entityId === entityId && !staged[u.id]),
    // a price edit marks the ticket-type row, which has no price field of its own
    dirty: items
      .filter((i) => i.kind === "unsaved" && i.entityName === entityName && i.entityId === entityId)
      .map((i) => (i.field === "customOriginalPrice" ? "name" : i.field)),
    busy: always.isPending,
    onShowPending: (su) => {
      setTab("updates");
      if (su) flashUpdate(su);
    },
    onOpenUpdates: (us) => setDialogIds(us.map((u) => u.id)),
    onToggleAlways: (names, on) => {
      const cur = meta.alwaysReviewFields ?? [];
      const fields = on ? Array.from(new Set([...cur, ...names])) : cur.filter((f) => !names.includes(f));
      always.mutate({ entityName, entityId, fields });
    },
  });
  const productCtx = ctxFor("Product", data.id, data);

  // Compare with supplier (H1): one card per edited field that still differs; only fields that have a card here.
  const productFields = new Set(fieldNames([...BASIC_FIELDS, ...DETAIL_FIELDS, ...LOCATION_FIELDS]));
  const optionFields = new Set(fieldNames(OPTION_FIELDS));
  const reviewOn = diff && tab !== "updates";
  const reviewItems = reviewOn
    ? h1Items({
        content: data,
        tabNames: EDITOR_TABS,
        hidePrices: true,
        tabOf: (en, f) => (en === "Product" ? tabOf(`p:${f}`) : "options"),
        include: (en, f) => (en === "Product" ? productFields.has(f) || f === "image" || f === "media" : en === "ProductOption" && optionFields.has(f)),
        current: (en, eid, f) => {
          const key = en === "Product" ? `p:${f}` : `o:${eid}:${f}`;
          if (key in edits) return edits[key];
          if (en === "Product") return data[f];
          return en === "ProductOption" ? data.productOptions.find((o) => o.id === eid)?.[f] : NO_VALUE;
        },
      })
    : [];

  const renderGroups = (groups: FieldGroup[], bind: (f: string) => Bind, ctx: FieldCtx) => (
    <>
      {groups.map((g) => (
        <SectionCard key={g.title} title={g.title}>
          {renderSpecs(g.specs, bind, ctx)}
        </SectionCard>
      ))}
    </>
  );

  const mediaBind = mk("p:media", data.media, false);
  const media: ContentMediaT[] = mediaBind.value;
  const setMedia = (items: ContentMediaT[]) => mediaBind.onChange(items);
  const fileMeta = (file: File, path: string): ContentMediaT => {
    const dot = file.name.lastIndexOf(".");
    const ext = (dot > -1 ? file.name.slice(dot + 1) : file.type.split("/")[1] ?? "jpg").toLowerCase();
    return {
      name: dot > -1 ? file.name.slice(0, dot) : file.name,
      extension: ext === "jpeg" || ext === "png" ? ext : "jpg",
      size: file.size,
      type: file.type,
      path,
    };
  };

  const cover = bindProduct("image");
  const related = bindProduct("relatedProducts");
  const TabBtn = ({ t, label }: { t: TabId; label: string }) => (
    <button
      type="button"
      onClick={() => setTab(t)}
      className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
        tab === t ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
      }`}
    >
      {label}
      <AttentionBadge items={itemsOf(t)} />
    </button>
  );

  const renderOption = (o: ContentOptionT, optionNo: number) => {
    const deleted = !!o.deletedAt;
    const bind = (f: string) => mk(`o:${o.id}:${f}`, o[f]);
    const types = activeFirst(o.ticketTypes);
    const isOpen = openOpts.has(o.id);
    return (
      <PackageCardShell
        key={o.id}
        keepMounted
        index={optionNo}
        name={o.name}
        published={o.isPublished}
        ticketTypeCount={types.length}
        redeemInfo={redeemInfo(o, data.timezoneOffset)}
        open={isOpen}
        onToggle={() =>
          setOpenOpts((prev) => {
            const n = new Set(prev);
            if (!n.delete(o.id)) n.add(o.id);
            return n;
          })
        }
        badges={
          <>
            {deleted && <DeletedBadge at={o.deletedAt!} />}
            <AttentionBadge items={items.filter((i) => i.optionId === o.id)} />
          </>
        }
      >
        {deleted && <p className="text-sm text-gray-500">This option was removed by the supplier and is read-only.</p>}
        {!deleted && (
          <>
            {renderGroups(OPTION_GROUPS, bind, ctxFor("ProductOption", o.id, o))}
          </>
        )}
        <InfoCard
          title="Ticket info (read-only)"
          rows={[
            ["Ticket validity", o.ticketValidity],
            ["Published", o.isPublished],
            ["Cancellable", o.isCancellable],
          ]}
        />
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Ticket className="h-4 w-4 text-indigo-600" />
            <h5 className="font-medium">Ticket types ({types.length})</h5>
          </div>
          {types.map((t) => {
            const pb = mk(`c:${o.id}:${t.id}`, t.customOriginalPrice ?? "", false);
            const gone = deleted || !!t.deletedAt;
            const perr = priceError(norm(`c:${o.id}:${t.id}`, pb.value));
            const tctx = ctxFor("TicketType", t.id, t);
            const keys = ["name", ...tctx.updates.map((u) => u.field)].map((f) => fieldKey("TicketType", t.id, f));
            const unsaved = items.some((i) => i.kind === "unsaved" && i.entityName === "TicketType" && i.entityId === t.id);
            return (
              <div
                key={t.id}
                data-field-key={Array.from(new Set(keys)).join(" ")}
                className={`space-y-3 rounded-lg border border-l-4 p-4 ${
                  gone ? "border-gray-200 border-l-gray-400 bg-gray-50 opacity-75" : "border-indigo-100 border-l-indigo-500 bg-indigo-50/40"
                }`}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-100 text-indigo-600">
                      <Ticket className="h-4 w-4" />
                    </span>
                    <h6 className="text-base font-semibold text-gray-900">{t.name}</h6>
                  </div>
                  {(t.ageFrom != null || t.ageTo != null) && (
                    <span className="text-xs text-gray-500">Age {t.ageFrom ?? "-"} to {t.ageTo ?? "-"}</span>
                  )}
                  {t.deletedAt && <DeletedBadge at={t.deletedAt} />}
                  <div className="ml-auto flex items-center gap-2">
                    {tctx.updates.length > 0 && (
                      <SupplierBadge count={tctx.updates.length} onClick={() => tctx.onOpenUpdates(tctx.updates)} />
                    )}
                    {unsaved && <UnsavedChip />}
                  </div>
                </div>
                <div className="grid grid-cols-1 items-start gap-x-4 gap-y-3 sm:grid-cols-2">
                  <InputField
                    label="Supplier original price"
                    className="[&_label]:whitespace-nowrap"
                    type="number"
                    disabled
                    value={t.supplierOriginalPrice ?? ""}
                    placeholder="Not set"
                  />
                  <div>
                    <InputField
                      label="Custom original price"
                      className="[&_label]:whitespace-nowrap"
                      type="number"
                      min="0"
                      step="any"
                      placeholder={t.supplierOriginalPrice == null ? "Empty = use supplier price" : `Supplier: ${t.supplierOriginalPrice}`}
                      title="Empty = use the supplier price"
                      disabled={gone}
                      value={pb.value ?? ""}
                      onChange={(e) => pb.onChange(e.target.value)}
                    />
                    {perr && <p className="mt-1 text-xs text-red-600">{perr}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </PackageCardShell>
    );
  };

  const sentBack = data.contentReviewStatus === "SENT_BACK";

  return (
    <PageContainer>
      <BackBtn route="/content-tickets" title="Back to Tickets" popHistory />

      <div className="mb-4 space-y-4 rounded-xl border bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-xl font-semibold text-gray-900">{data.name}</h1>
          <ReviewStatusBadge status={data.contentReviewStatus} />
          {sentBack && data.contentReviewSentBackAt && (
            <span className="text-sm text-amber-700">
              by owner, {new Date(data.contentReviewSentBackAt).toLocaleDateString()}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
            <Switch checked={diff} onCheckedChange={toggleDiff} aria-label="Diff view" />
            Diff view
          </label>
          <Button type="button" variant="outline" disabled={refresh.isPending} onClick={() => refresh.mutate()}>
            <RefreshCw size={16} className={refresh.isPending ? "animate-spin" : ""} />
            {refresh.isPending ? "Refreshing from supplier..." : "Refresh from supplier"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={data.contentReviewStatus === "READY_FOR_REVIEW" || dirty || submit.isPending}
            loading={submit.isPending}
            title={dirty ? "Save your changes first" : undefined}
            onClick={() => submit.mutate()}
          >
            {data.contentReviewStatus === "READY_FOR_REVIEW" ? "Waiting for owner review" : "Submit for review"}
          </Button>
          <Button
            type="button"
            disabled={(!dirty && !voiceOn) || uploading > 0 || save.isPending || writing || badPrice}
            loading={save.isPending || writing}
            onClick={onSave}
          >
            {uploading > 0 ? "Uploading image..." : `Save changes${dirty ? ` (${changed.length + stagedCount})` : ""}`}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pb-4">
        <TabBtn t="basic" label="Basic" />
        <TabBtn t="details" label="Details" />
        <TabBtn t="location" label="Location" />
        <TabBtn t="media" label="Media" />
        <TabBtn t="options" label="Options" />
        <TabBtn t="related" label="Related tickets" />
        <TabBtn t="updates" label="Supplier updates" />
      </div>

      <ChangeReview
        enabled={reviewOn}
        items={reviewItems}
        labels={{ before: "Supplier original", after: "Current" }}
        storageKey={`changeReview:editor-form:${id}`}
        categoryOrder={Object.values(EDITOR_TABS)}
        onNavigate={(it) => {
          if (it.nav?.tab) setTab(it.nav.tab as TabId);
          const optionId = it.nav?.optionId;
          if (optionId) setOpenOpts((prev) => new Set(prev).add(optionId));
        }}
      >
      <div className="min-h-96 space-y-4">
        {tab === "basic" && (
          <>
            {renderGroups(BASIC_GROUPS, bindProduct, productCtx)}
            <InfoCard
              title="Ticket info (read-only)"
              rows={[
                ["Slug", data.slug],
                ["Category", data.category],
                ["City", data.city],
                ["Country", data.country],
                ["Published", data.isPublished],
                ["Recommended", data.isRecommended],
                ["Best seller", data.isBestSeller],
                ["Cancellable", data.isCancellable],
                ["Manual confirmation", data.requiresManualConfirmation],
              ]}
            />
          </>
        )}
        {tab === "details" && renderGroups(DETAIL_GROUPS, bindProduct, productCtx)}
        {tab === "location" && renderGroups(LOCATION_GROUPS, bindProduct, productCtx)}
        {tab === "media" && (
          <>
            <ImageChangeCards ids={[fieldKey("Product", data.id, "image"), fieldKey("Product", data.id, "media")]} />
            <SectionCard title="Cover image">
              <div data-field-key={fieldKey("Product", data.id, "image")} className="space-y-2">
                {productBadge("image")}
              <ImageUpload
                value={cover.value}
                label=""
                folderType="PRODUCT_MEDIA"
                disableRemove
                enableCrop
                presetCropSetting="TICKET_IMAGE"
                cropLibrary="react-easy-crop"
                onChange={async (_v, file) => {
                  if (!file) return;
                  const path = await uploadImage(file);
                  if (path) cover.onChange(path);
                }}
              />
              </div>
            </SectionCard>
            <SectionCard title="Gallery">
              <div className="space-y-3" data-field-key={fieldKey("Product", data.id, "media")}>
              {productBadge("media")}
              <div className="grid gap-4 md:grid-cols-2">
                {media.map((m, i) => (
                  <div key={`${i}-${m.path}`} className="space-y-2 rounded-lg border p-3">
                    <ImageUpload
                      value={m.path}
                      label=""
                      folderType="PRODUCT_MEDIA"
                      disableRemove
                      enableCrop
                      presetCropSetting="TICKET_IMAGE"
                      cropLibrary="react-easy-crop"
                      onChange={async (_v, file) => {
                        if (!file) return;
                        const path = await uploadImage(file);
                        if (path) setMedia(media.map((x, j) => (j === i ? fileMeta(file, path) : x)));
                      }}
                    />
                    <Button type="button" variant="outline" onClick={() => setMedia(media.filter((_, j) => j !== i))}>
                      <Trash2 size={16} /> Remove
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMedia([...media, { name: "", path: "", size: 0, type: "", extension: "jpg" }])}
              >
                <Plus size={16} /> Add image
              </Button>
              </div>
            </SectionCard>
          </>
        )}
        {tab === "related" && (
          <SectionCard title="Related tickets">
            <AddRelated
              currentRelatedProducts={related.value ?? []}
              currentTicketId={id}
              onRelatedProductsChange={related.onChange}
              searchProducts={searchRelatedProducts}
            />
          </SectionCard>
        )}
        {tab === "options" && (
          <div className="space-y-6">
            {data.productOptions.length === 0 && <p className="text-sm text-gray-500">This ticket has no options.</p>}
            <PackagesHeader
              count={data.productOptions.length}
              onExpandAll={() => setOpenOpts(new Set(data.productOptions.map((o) => o.id)))}
              onCollapseAll={() => setOpenOpts(new Set())}
            />
            {optionsInOrder(data.productOptions).map(([o, i]) => renderOption(o, i))}
          </div>
        )}
        {tab === "updates" && (
          <SupplierUpdatesPanel
            productId={id}
            staged={staged}
            onStage={onStage}
            onGoToField={goToField}
            hidePrices
            categoryOf={(su) => EDITOR_TABS[tabOfUpdate(su)] ?? "Options"}
            categoryOrder={Object.values(EDITOR_TABS)}
          />
        )}
      </div>
      </ChangeReview>
      {dialogIds && (
        <SupplierFieldDialog
          productId={id}
          updates={allUpdates.filter((u) => dialogIds.includes(u.id))}
          staged={staged}
          onStage={onStage}
          onClose={() => setDialogIds(null)}
          onGoToField={goToField}
        />
      )}
    </PageContainer>
  );
};

export default ContentTicketEdit;
