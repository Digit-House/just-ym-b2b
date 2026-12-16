import React, { useState, useRef } from "react";
import { stopDictation, useDictation } from "@/lib/voice/dictation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { MapPin, Clock, Info, MapPinIcon, Tag, Locate } from "lucide-react";
import { TicketFormValues, ticketSchema } from "@/types/schema/ticketSchema";
import {
  ProductInfoT,
  ProductOptionT,
  TicketTypeT,
  UpdateProductPayloadT,
} from "@/types/product.type";
import BasicInfoTab from "./BasicInfoTab";
import LocationTab from "./LocationTab";
import DetailsTab from "./DetailsTab";
import MediaTab from "./MediaTab";
import OperatingHoursTab from "./OperatingHoursTab";
import OptionsTab from "./OptionsTab";
import { getSignedUrlAndImageDataUpload } from "@/util";
import { ImageUploadRef } from "@/components/ImageUpload";
import RelatedTicketTab from "./RelatedTicketTab";
import AttentionBadge from "@/components/ticket-fields/AttentionBadge";
import { OwnerReviewProvider, OwnerChangeReview, OwnerFieldBox, OwnerUpdatesPanel, DiffToggle, ownerAttention, useLocked, useOwnerReview } from "@/components/OwnerReviewContext";
import AuditLogList from "@/components/AuditLogList";
import ImageChangeCards from "@/components/change-review/ImageChangeCards";
import SupplierUpdatesPanel, {
  Resolution,
  fieldKey,
  Staged,
  useProductContent,
  useSupplierUpdates,
} from "@/pages/content/_components/SupplierUpdatesPanel";

type Mode = "edit";

const isBlank = (v: any) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);
const sameValue = (a: any, b: any): boolean => {
  if (isBlank(a) || isBlank(b)) return isBlank(a) && isBlank(b);
  if (typeof a !== "object" || typeof b !== "object") return a === b;
  // The Media tab adds `position` (the list index) on load; a reorder still shows as different items.
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  keys.delete("position");
  return [...keys].every((k) => sameValue(a[k], b[k]));
};
/** Only the fields that differ from the loaded values: a save never writes back (or blanks) text the owner did not touch. */
const changedOnly = (values: Record<string, any>, loaded: any) =>
  Object.fromEntries(Object.entries(values).filter(([k, v]) => !sameValue(v, loaded?.[k])));

type Props = {
  mode: Mode;
  initialValues?: ProductInfoT;
  loading?: boolean;
  onCancel: () => void;
  /** Resolves true when the edits were saved but the page stays open. */
  onSubmit: (payload: UpdateProductPayloadT) => void | Promise<true | void>;
  /** Supplier-update choices staged in the Supplier updates tab; saved by the parent with the form. */
  staged?: Staged;
  onStage?: (id: string, r: Resolution | null) => void;
  /** Filled by the form: tells the parent whether it holds unsaved edits. */
  hasEdits?: React.RefObject<() => boolean>;
};

const TicketEditForm: React.FC<Props> = ({
  mode,
  initialValues,
  loading,
  onCancel,
  onSubmit,
  staged,
  onStage,
  hasEdits,
}) => {
  const isEdit = mode === "edit";
  const locked = useLocked(); // saved-version page: read-only, no actions

  const transformApiDataToForm = (apiData: any) => {
    if (!apiData || !apiData.productOptions) return apiData;
    const transformedProductOptions: ProductOptionT[] =
      apiData.productOptions.map((option: ProductOptionT) => {
        return {
          id: option.id,
          name: option.name,
          description: option.description,
          description_mm: option.description_mm ?? "",
          isPublished: option.isPublished,
          ticketValidity: option.ticketValidity,
          visitDate: option.visitDate,
          thaiNationalOnly: option.thaiNationalOnly ?? false,
          redeemStart: option.redeemStart,
          redeemEnd: option.redeemEnd,
          definedDuration: option.definedDuration,
          inclusions: option?.inclusions || [],
          inclusions_mm: option?.inclusions_mm || [],
          ticketTypes: option.ticketType
            ? option.ticketType.map((ticket: TicketTypeT) => ({
                ticketTypeId: ticket.id,
                name: ticket.name,
                quantity: ticket.quantity,
                dhNetPrice: ticket.dhNetPrice,
                nettPrice: ticket.nettPrice,
                dhRecommendedSellingPrice: ticket.dhRecommendedSellingPrice,
                dhMinimumSellingPrice: ticket.dhMinimumSellingPrice,
                minimumSellingPrice: ticket.minimumSellingPrice,
                dhSellingPrice: ticket.dhSellingPrice,
                recommendedSellingPrice: ticket.recommendedSellingPrice,
                originalPrice: ticket.originalPrice,
                supplierOriginalPrice: ticket.supplierOriginalPrice ?? null,
                customOriginalPrice: ticket.customOriginalPrice ?? null,
                createdAt: ticket.createdAt,
                updatedAt: ticket.updatedAt,
              }))
            : [],
        };
      });

    return {
      ...apiData,
      productOptions: transformedProductOptions,
    };
  };

  const form = useForm<TicketFormValues>({
    //@ts-ignore
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      id: initialValues?.id ?? null,
      name: initialValues?.name ?? null,
      description: initialValues?.description ?? null,
      category_relation_id: initialValues?.category_relation?.id ?? null,
      category: initialValues?.category ?? null,
      description_mm: initialValues?.description_mm ?? null,
      whatToExpect: initialValues?.whatToExpect ?? null,
      whatToExpect_mm: initialValues?.whatToExpect_mm ?? null,
      addressLine: initialValues?.addressLine ?? null,
      location: initialValues?.location ?? null,
      postalCode: initialValues?.postalCode ?? null,
      countryId: initialValues?.countryId ?? null,
      city_relation_id: initialValues?.city_relation_id ?? null,
      city: initialValues?.city ?? null,
      latitude: initialValues?.latitude ?? null,
      longitude: initialValues?.longitude ?? null,
      keywords: initialValues?.keywords ?? null,
      image: initialValues?.image ?? null,
      media: initialValues?.media || [],
      exclusions: initialValues?.exclusions ?? null,
      notEligibleForVoucher: initialValues?.notEligibleForVoucher ?? false,
      exclusions_mm: initialValues?.exclusions_mm ?? null,
      originalPrice: (initialValues as any)?.originalPrice ?? null,
      timezoneOffset: (initialValues as any)?.timezoneOffset ?? null,
      highlights: (initialValues as any)?.highlights ?? null,
      highlights_mm: (initialValues as any)?.highlights_mm ?? null,
      howToUseList: (initialValues as any)?.howToUseList ?? null,
      howToUseList_mm: (initialValues as any)?.howToUseList_mm ?? null,
      inclusions: (initialValues as any)?.inclusions ?? null,
      inclusions_mm: (initialValues as any)?.inclusions_mm ?? null,
      isBestSeller: (initialValues as any)?.isBestSeller ?? false,
      isCancellable: (initialValues as any)?.isCancellable ?? false,
      isGTRecommend: (initialValues as any)?.isGTRecommend ?? false,
      isRecommended: (initialValues as any)?.isRecommended ?? false,
      isInstantConfirmation:
        (initialValues as any)?.isInstantConfirmation ?? null,
      requiresManualConfirmation:
        (initialValues as any)?.requiresManualConfirmation ?? false,
      isOpenDated: (initialValues as any)?.isOpenDated ?? false,
      isPublished: (initialValues as any)?.isPublished ?? false,
      termsAndConditions: (initialValues as any)?.termsAndConditions ?? null,
      termsAndConditions_mm:
        (initialValues as any)?.termsAndConditions_mm ?? null,
      thingsToNote: initialValues?.thingsToNote ?? null,
      thingsToNote_mm: (initialValues as any)?.thingsToNote_mm ?? null,
      operatingHours: initialValues?.operatingHours ?? {
        custom: null,
        isToursActivities: null,
        fixedDays: [],
      },
      relatedProducts: initialValues?.relatedProducts ?? [],
      productOptions: transformApiDataToForm(initialValues as any)
        ?.productOptions,
    },
  });

  const {
    control,
    handleSubmit,
    formState: { errors, dirtyFields },
    watch,
    setValue,
    getValues,
    trigger,
  } = form;
  if (hasEdits) hasEdits.current = () => Object.keys(changedOnly(getValues(), form.formState.defaultValues)).length > 0;

  const [currentTab, setCurrentTab] = useState(() => (new URLSearchParams(window.location.search).get("tab") === "history" ? "history" : "basic-info"));

  const mediaItemRefs = useRef<Map<number, ImageUploadRef>>(new Map());
  const mainImageRef = useRef<ImageUploadRef>(null);

  const setMediaItemRef = (index: number) => (ref: ImageUploadRef | null) => {
    if (ref) {
      mediaItemRefs.current.set(index, ref);
    } else {
      mediaItemRefs.current.delete(index);
    }
  };

  // Icon mapping for tabs
  const tabIcons = {
    "basic-info": <Info className="h-4 w-4" />,
    details: <MapPinIcon className="h-4 w-4" />,
    location: <Locate className="h-4 w-4" />,
    media: <MapPin className="h-4 w-4" />,
    "operating-hours": <Clock className="h-4 w-4" />,
    options: <Tag className="h-4 w-4" />,
  };

  // Function to get fields specific to current tab for validation
  const getTabFields = (tabId: string): (keyof TicketFormValues)[] => {
    switch (tabId) {
      case "basic-info":
        return [
          "name",
          "addressLine",
          "location",
          "postalCode",
          "timezoneOffset",
          "originalPrice",
          "keywords",
          "image",
          "isBestSeller",
          "isCancellable",
          "isGTRecommend",
          "isInstantConfirmation",
          "notEligibleForVoucher",
          "isOpenDated",
        ];
      case "details":
        return [
          "description",
          "whatToExpect",
          "termsAndConditions",
          "exclusions",
          "exclusions_mm",
          "highlights",
          "highlights_mm",
          "howToUseList",
          "howToUseList_mm",
          "inclusions",
          "inclusions_mm",
          "thingsToNote",
        ];
      case "location":
        return ["latitude", "longitude"];
      case "media":
        return ["image"];
      case "operating-hours":
        return ["operatingHours"];
      case "options":
        return ["productOptions"];
      default:
        return [];
    }
  };

  // Tab navigation with validation
  const nextTab = async () => {
    const tabs = [
      "basic-info",
      "details",
      "location",
      "media",
      "operating-hours",
      "options",
    ];
    const currentIndex = tabs.indexOf(currentTab);

    // Validate current tab before moving to next
    const currentTabFields = getTabFields(currentTab);
    if (currentTabFields.length > 0) {
      const isValid = await trigger(currentTabFields);

      if (!isValid) {
        return; // Stay on current tab if validation fails
      }
    }

    if (currentIndex < tabs.length - 1) {
      setCurrentTab(tabs[currentIndex + 1]);
    }
  };

  const prevTab = () => {
    const tabs = [
      "basic-info",
      "details",
      "location",
      "media",
      "operating-hours",
      "options",
      "relatedTickets",
    ];
    const currentIndex = tabs.indexOf(currentTab);
    if (currentIndex > 0) {
      setCurrentTab(tabs[currentIndex - 1]);
    }
  };

  const hasTabErrors = (tabId: string): boolean => {
    switch (tabId) {
      case "basic-info":
        return !!(
          errors.name ||
          errors.addressLine ||
          errors.location ||
          errors.postalCode ||
          errors.timezoneOffset ||
          errors.originalPrice ||
          errors.keywords ||
          errors.image ||
          errors.isBestSeller ||
          errors.isCancellable ||
          errors.isRecommended ||
          errors.isGTRecommend ||
          errors.isInstantConfirmation ||
          errors.isOpenDated
        );
      case "details":
        return !!(
          errors.description ||
          errors.whatToExpect ||
          errors.termsAndConditions ||
          errors.exclusions ||
          errors.exclusions_mm ||
          errors.highlights ||
          errors.highlights_mm ||
          errors.howToUseList ||
          errors.howToUseList_mm ||
          errors.inclusions ||
          errors.inclusions_mm ||
          errors.thingsToNote
        );
      case "location":
        return !!(errors.latitude || errors.longitude);
      case "media":
        return !!errors.image;
      case "operating-hours":
        // Check if operatingHours has validation issues
        return !!errors.operatingHours;
      case "options":
        // Check if productOptions has validation issues
        return !!errors.productOptions;
      default:
        return false;
    }
  };

  const submitHandler = async (values: TicketFormValues) => {
    // Validate all fields before final submission
    const isValid = await trigger();

    if (!isValid) {
      // Optionally switch to the first tab with errors
      const tabs = [
        "basic-info",
        "details",
        "location",
        "media",
        "operating-hours",
        "options",
      ];
      for (const tab of tabs) {
        if (hasTabErrors(tab)) {
          setCurrentTab(tab);
          break;
        }
      }
      return;
    }

    let processedImage = values.image;
    if (
      processedImage &&
      (processedImage.startsWith("blob:") || processedImage.startsWith("data:"))
    ) {
      // Get the file from the main image ref
      if (mainImageRef.current) {
        const fileToUpload = mainImageRef.current.getFileToUpload();
        if (fileToUpload) {
          try {
            const result = await getSignedUrlAndImageDataUpload(
              fileToUpload,
              "PRODUCT_MEDIA"
            );
            if (result.status === 200 && result.url) {
              // Update the image with the new URL
              processedImage = result.url;
            }
          } catch (error) {
            console.error("Error uploading main image:", error);
          }
        }
      }
    }

    // Process media uploads if media exists
    let processedMedia = values.media || [];

    // Process each media item to upload to S3 if needed
    if (processedMedia && Array.isArray(processedMedia)) {
      for (let i = 0; i < processedMedia.length; i++) {
        const mediaItem = processedMedia[i];

        // Check if this media item has a local file that needs to be uploaded
        if (
          mediaItem?.path &&
          (mediaItem.path.startsWith("blob:") ||
            mediaItem.path.startsWith("data:"))
        ) {
          // Get the file from the ref if available
          const mediaRef = mediaItemRefs.current.get(i);
          if (mediaRef) {
            const fileToUpload = mediaRef.getFileToUpload();
            if (fileToUpload) {
              try {
                const result = await getSignedUrlAndImageDataUpload(
                  fileToUpload,
                  "PRODUCT_MEDIA"
                );
                if (result.status === 200 && result.url) {
                  // Update the media item with the new URL
                  processedMedia[i] = { ...mediaItem, path: result.url };
                }
              } catch (error) {
                console.error(`Error uploading media item ${i}:`, error);
              }
            }
          }
        }
      }
    }

    const { category: _, city: __, ...restOfValues } = values;
    const processedRelatedProducts =
      values.relatedProducts?.map((d) => {
        // If it's already in the simplified format
        if (d.productId && d.linkBack !== undefined) {
          return {
            productId: d.productId,
            linkBack: d.linkBack,
          };
        }
        // If it's a full product object
        return {
          productId: d.id || d.productId,
          linkBack: d.linkBack || false,
        };
      }) || [];

    const loaded = form.formState.defaultValues;
    const payload = {
      ...changedOnly({ ...restOfValues, image: processedImage, media: processedMedia }, loaded),
      id: values.id,
      relatedProducts: processedRelatedProducts,
      productOptions: values.productOptions.map((d) => {
        const { ticketValidity: _, definedDuration: __, ...restOfValues } = d;
        return {
          ...changedOnly(restOfValues, loaded?.productOptions?.find((o) => o?.id === d.id)),
          id: d.id,
          ticketTypes: d.ticketTypes.map((t) => {
            return {
              ticketTypeId: t.ticketTypeId,
              dhSellingPrice: t.dhSellingPrice || 0,
              dhRecommendedSellingPrice: t.dhRecommendedSellingPrice || 0,
              dhNetPrice: t.dhNetPrice || 0,
              dhMinimumSellingPrice: t.dhMinimumSellingPrice || 0,
              customOriginalPrice: t.customOriginalPrice ?? null,
            };
          }),
        };
      }),
    };
    const sent = getValues(); // snapshot before the await: text typed during the save stays unsaved
    //@ts-ignore
    const saved = await onSubmit(payload);
    if (saved) form.reset(sent, { keepValues: true });
  };

  // Save while the microphone is on: the last words land first; the handler of the newest render submits them.
  const [writing, setWriting] = useState(false);
  const writingNow = useRef(false); // state is too late for a second click in the same tick
  const latestSubmit = useRef(submitHandler);
  latestSubmit.current = submitHandler;
  const onFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (writingNow.current) return;
    if (useDictation.getState().phase === "idle") return handleSubmit(submitHandler)();
    writingNow.current = true;
    setWriting(true);
    try {
      await stopDictation();
      await new Promise((r) => setTimeout(r));
      await handleSubmit((v) => latestSubmit.current(v))();
    } finally {
      writingNow.current = false;
      setWriting(false);
    }
  };

  // Owner-only tabs: they never submit the form, and they only fetch once opened.
  const pendingUpdates = useSupplierUpdates(initialValues?.id ?? "");
  const isExtraTab = currentTab === "history" || currentTab === "supplier-updates";
  const extraTabClass = (id: string) =>
    `flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 ${
      currentTab === id
        ? "bg-indigo-100 text-indigo-700 border border-indigo-200"
        : "text-gray-600 hover:bg-gray-50 border border-transparent"
    }`;

  const productContent = useProductContent(initialValues?.id ?? "");
  const outer = useOwnerReview();
  const items = outer?.locked
    ? outer.items
    : ownerAttention({
        productId: initialValues?.id ?? "",
        updates: pendingUpdates.data ?? [],
        staged: staged ?? {},
        dirtyFields,
        options: watch("productOptions"),
        defaultOptions: form.formState.defaultValues?.productOptions as any[] | undefined,
        content: productContent.data,
      });
  const updatesTabItems = items.filter((i) => i.kind === "supplier" || i.staged);

  const TabButton = ({ id, label }: { id: string; label: string }) => (
    <button
      type="button"
      onClick={() => setCurrentTab(id)}
      className={`flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-lg transition-colors relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 ${
        currentTab === id
          ? "bg-indigo-100 text-indigo-700 border border-indigo-200"
          : "text-gray-600 hover:bg-gray-50 border border-transparent"
      }`}
    >
      {tabIcons[id as keyof typeof tabIcons]}
      {label}
      <AttentionBadge items={items.filter((i) => i.tab === id)} />
      {hasTabErrors(id) && (
        <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 flex items-center justify-center">
          <span className="text-xs text-white">!</span>
        </span>
      )}
    </button>
  );

  return (
    <OwnerReviewProvider productId={initialValues?.id ?? ""} setTab={setCurrentTab} items={items} staged={staged} onStage={onStage}>
    <form
      onSubmit={locked ? (e) => e.preventDefault() : onFormSubmit}
      className="space-y-6"
    >
      {/* Validation Summary - Shows validation errors at the top */}
      {Object.keys(errors).length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h4 className="text-red-800 font-medium flex items-center gap-2">
            <span className="font-bold">⚠️ Validation Errors:</span>
          </h4>
          <ul className="mt-2 space-y-1 text-red-700 text-sm">
            {Object.entries(errors).map(
              ([key, error]) =>
                error?.message && (
                  <li key={key} className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>
                      {key}: {error.message.toString()}
                    </span>
                  </li>
                )
            )}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-end gap-4">
        {initialValues?.id && <DiffToggle />}
        {!locked && (
          <Button
            type="submit"
            loading={loading || writing}
            className="flex items-center gap-2"
          >
            {isEdit ? <>Save Changes{Object.keys(staged ?? {}).length > 0 && ` (${Object.keys(staged ?? {}).length} supplier choice${Object.keys(staged ?? {}).length === 1 ? "" : "s"})`}</> : <>Create Ticket</>}
          </Button>
        )}
      </div>

      {/* Custom Tabs Navigation - Modern style with error indicators */}
      <div className="flex flex-wrap gap-3 border-b pb-4">
        <TabButton id="basic-info" label="Basic Info" />
        <TabButton id="details" label="Details" />
        <TabButton id="location" label="Location" />
        <TabButton id="media" label="Media" />
        <TabButton id="operating-hours" label="Operating Hours" />
        <TabButton id="options" label="Pricing & Packages" />
        <TabButton id="relatedTickets" label="Related Tickets" />
        {initialValues?.id && !locked && (
          <>
            <button type="button" onClick={() => setCurrentTab("history")} className={extraTabClass("history")}>
              History
            </button>
            <button
              type="button"
              onClick={() => setCurrentTab("supplier-updates")}
              className={extraTabClass("supplier-updates")}
            >
              Supplier updates
              <AttentionBadge items={updatesTabItems} />
            </button>
          </>
        )}
      </div>

      <OwnerChangeReview values={watch()} active={!isExtraTab}>
      <fieldset disabled={locked} className="min-w-0">
      <div className="p-6 border rounded-xl min-h-125 bg-white shadow-sm relative">
        {/* Error indicator for current tab */}
        {hasTabErrors(currentTab) && (
          <div className="absolute top-4 right-4 bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm flex items-center">
            <span className="mr-1">⚠️</span> Errors
          </div>
        )}

        <div
          style={{ display: currentTab === "basic-info" ? "block" : "none" }}
        >
          <BasicInfoTab
            control={control}
            errors={errors}
            watch={watch}
            setValue={setValue}
            mode={mode}
            initialValues={initialValues as ProductInfoT}
            imageRef={mainImageRef}
          />
        </div>

        <div style={{ display: currentTab === "details" ? "block" : "none" }}>
          <DetailsTab
            control={control}
            errors={errors}
            watch={watch}
            setValue={setValue}
            mode={mode}
            initialValues={initialValues as ProductInfoT}
          />
        </div>

        <div style={{ display: currentTab === "location" ? "block" : "none" }}>
          <LocationTab
            control={control}
            errors={errors}
            setValue={setValue}
            mode={mode}
            initialValues={initialValues as ProductInfoT}
          />
        </div>

        <div style={{ display: currentTab === "media" ? "block" : "none" }}>
          <OwnerFieldBox entityId={initialValues?.id ?? ""} fields={["media", "image"]}>
            <ImageChangeCards ids={["image", "media"].map((f) => fieldKey("Product", initialValues?.id ?? "", f))} />
            <MediaTab
              errors={errors}
              watch={watch}
              setValue={setValue}
              initialValues={initialValues as ProductInfoT}
              setMediaItemRef={setMediaItemRef}
            />
          </OwnerFieldBox>
        </div>

        <div
          style={{
            display: currentTab === "operating-hours" ? "block" : "none",
          }}
        >
          <OperatingHoursTab
            control={control}
            errors={errors}
            watch={watch}
            setValue={setValue}
            mode={mode}
            initialValues={initialValues as ProductInfoT}
          />
        </div>

        <div style={{ display: currentTab === "options" ? "block" : "none" }}>
          <OptionsTab
            control={control}
            errors={errors}
            watch={watch}
            getValues={getValues}
            setValue={setValue}
            trigger={trigger}
            mode={mode}
            initialValues={initialValues as ProductInfoT}
          />
        </div>

        <div
          style={{
            display: currentTab === "relatedTickets" ? "block" : "none",
          }}
        >
          <RelatedTicketTab
            control={control}
            errors={errors}
            getValues={getValues}
            trigger={trigger}
            watch={watch}
            setValue={setValue}
            mode={mode}
            initialValues={initialValues as ProductInfoT}
          />
        </div>

        {initialValues?.id && currentTab === "history" && (
          <AuditLogList filter={{ productId: initialValues.id }} />
        )}
        {initialValues?.id && currentTab === "supplier-updates" && (
          <OwnerUpdatesPanel productId={initialValues.id} staged={staged} onStage={onStage} />
        )}
      </div>
      </fieldset>
      </OwnerChangeReview>

      <div
        className="flex justify-between pt-4 border-t border-gray-200"
        style={{ display: isExtraTab || locked ? "none" : undefined }}
      >
        <Button
          type="button"
          variant="outline"
          onClick={prevTab}
          disabled={currentTab === "basic-info"}
          className="flex items-center gap-2 text-gray-700"
        >
          ← Previous
        </Button>

        {currentTab !== "options" ? (
          <Button
            type="button"
            onClick={nextTab}
            className="flex items-center gap-2"
          >
            Next →
          </Button>
        ) : (
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex items-center gap-2"
            >
              Cancel
            </Button>
          </div>
        )}
      </div>
    </form>
    </OwnerReviewProvider>
  );
};

export default TicketEditForm;
