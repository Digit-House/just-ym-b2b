import React from "react";
import { Control, Controller, FieldErrors } from "react-hook-form";
import { TicketFormValues } from "@/types/schema/ticketSchema";
import { ReviewField } from "@/components/OwnerReviewContext";
import TextInput from "@/components/ticket-fields/TextInput";
import { ProductInfoT, UpdateProductPayloadT } from "@/types/product.type";
import InputField from "@/components/InputField";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCategories } from "@/hooks/useCategories";
import { useCountries } from "@/hooks/useCountries";
import ImageUpload from "@/components/ImageUpload";
import { useLocked } from "@/components/OwnerReviewContext";
import { useRemovedBySupplier } from "@/hooks/useSupplierAttentionItems";
import { LockKeyhole } from "lucide-react";
import { preFixImg } from "@/util/initData";

const LockedImage = ({ src }: { src?: string | null }) => {
  const [failed, setFailed] = React.useState(false);
  const url = src?.trim();
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium text-gray-700">Ticket Image</p>
      {url && !failed ? (
        <img src={preFixImg(url)} alt="Ticket" onError={() => setFailed(true)} className="h-40 rounded-md border object-contain" />
      ) : (
        <p className="text-sm text-gray-600">No image</p>
      )}
    </div>
  );
};

type BasicInfoTabProps = {
  control: Control<TicketFormValues>;
  errors: FieldErrors<TicketFormValues>;
  watch: any;
  setValue: any;
  mode: "create" | "edit";
  initialValues?: UpdateProductPayloadT | ProductInfoT;
  imageRef?: React.Ref<any>;
};

const BasicInfoTab = React.forwardRef<HTMLDivElement, BasicInfoTabProps>(
  ({ control, errors, watch, imageRef, initialValues }, ref) => {
    const locked = useLocked();
    const removed = useRemovedBySupplier(initialValues && "id" in initialValues ? initialValues.id : undefined);
    // Fetch categories, countries and cities
    const { data: categoriesResponse } = useCategories({
      limit: 50,
      page: 1,
      orderBy: { dir: "asc" },
    });
    const categories = categoriesResponse || [];

    const { data: countriesResponse } = useCountries({
      limit: 50,
      page: 1,
      orderBy: { dir: "asc" },
      isPublished: true,
      search: undefined,
    });
    const countries = countriesResponse?.data || [];

    return (
      <div className="space-y-6">
        <div className="border-b pb-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5 text-indigo-600"
            >
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
            Basic Information
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Enter the fundamental details about the ticket
          </p>
        </div>

        {/* saved-version page: read-only thumbnail, or one "No image" line when empty or the file is missing */}
        {locked ? (
          <LockedImage src={watch("image")} />
        ) : (
        <div className={`space-y-3 w-full h-[300px]`}>
          <Controller
            name="image"
            control={control}
            render={({ field }) => (
              <ImageUpload
                ref={imageRef}
                value={field.value}
                onChange={(value, file) => {
                  field.onChange(value);
                }}
                label="Ticket Image"
                folderType="PRODUCT_MEDIA"
                isRequired={!watch("image")} // Always required
                enableCrop={true}
                presetCropSetting="TICKET_IMAGE"
                cropLibrary="react-easy-crop"
              />
            )}
          />
        </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div
            className={`space-y-3 ${
              errors.name
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <ReviewField names={["name"]} label="Ticket name" current={watch("name")}>
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <TextInput
                  voiceLang="en"
                  label="Ticket Name"
                  {...field}
                  errMsg={errors.name?.message}
                  placeholder="Enter ticket name"
                />
              )}
            />
            </ReviewField>
          </div>

          <div
            className={`space-y-3 ${
              errors.addressLine
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <ReviewField names={["addressLine"]} label="Address" current={watch("addressLine")}>
            <Controller
              name="addressLine"
              control={control}
              render={({ field }) => (
                <TextInput
                  voiceLang="en"
                  label="Address Line"
                  {...field}
                  errMsg={errors.addressLine?.message}
                  placeholder="Enter address"
                />
              )}
            />
            </ReviewField>
          </div>

          <div
            className={`space-y-3 ${
              errors.location
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <ReviewField names={["location"]} label="Location" current={watch("location")}>
            <Controller
              name="location"
              control={control}
              render={({ field }) => (
                <TextInput
                  voiceLang="en"
                  label="Location"
                  {...field}
                  errMsg={errors.location?.message}
                  placeholder="Enter location"
                />
              )}
            />
            </ReviewField>
          </div>

          <div
            className={`space-y-3 ${
              errors.location
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <Controller
              name="category"
              control={control}
              disabled={true}
              render={({ field }) => (
                <InputField
                  label="Original Category"
                  {...field}
                  errMsg={errors.category_relation_id?.message}
                  placeholder="Enter Category"
                />
              )}
            />
          </div>

          <div
            className={`space-y-3 ${
              errors.category_relation_id
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <Label>
              Category <span className="text-red-600">*</span>
            </Label>
            <Controller
              name="category_relation_id"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value || ""}
                  onValueChange={(selectedId) => {
                    const selectedCategory = categories.find(
                      (cat) => cat.id === selectedId
                    );
                    if (selectedCategory) {
                      field.onChange(selectedCategory.id);
                    } else {
                      field.onChange(null);
                    }
                  }}
                >
                  <SelectTrigger
                    className={`w-full !h-auto ${
                      errors.category_relation_id ? "border-red-500" : ""
                    }`}
                  >
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.category_relation_id && (
              <p className="text-red-500 text-sm mt-1">
                {errors.category_relation_id.message?.toString()}
              </p>
            )}
          </div>

          <div
            className={`space-y-3 ${
              errors.countryId
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <Label>
              Country <LockKeyhole size={12} className="mb-[1px]" />
            </Label>
            <Controller
              name="countryId"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value?.toString() ?? ""}
                  disabled={true}
                  onValueChange={(value) =>
                    field.onChange(value === "" ? null : Number(value))
                  }
                >
                  <SelectTrigger
                    className={`w-full !h-auto ${
                      errors.countryId ? "border-red-500" : ""
                    }`}
                  >
                    <SelectValue placeholder="Select a country" />
                  </SelectTrigger>
                  <SelectContent>
                    {countries.map((country) => (
                      <SelectItem
                        key={country.id}
                        value={country.id.toString()}
                      >
                        {country.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.countryId && (
              <p className="text-red-500 text-sm mt-1">
                {errors.countryId.message?.toString()}
              </p>
            )}
          </div>

          <div
            className={`space-y-3 ${
              errors.city
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <Controller
              name="city"
              control={control}
              render={({ field }) => (
                <InputField
                  label="City"
                  {...field}
                  errMsg={errors.city?.message}
                  disabled={true}
                  isRequired={true}
                />
              )}
            />
          </div>

          <div
            className={`space-y-3 ${
              errors.postalCode
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <ReviewField names={["postalCode"]} label="Postal code" current={watch("postalCode")}>
            <Controller
              name="postalCode"
              control={control}
              render={({ field }) => (
                <TextInput
                  label="Postal Code"
                  {...field}
                  errMsg={errors.postalCode?.message}
                  placeholder="Enter postal code"
                />
              )}
            />
            </ReviewField>
          </div>

          <div
            className={`space-y-3 ${
              errors.timezoneOffset
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <Controller
              name="timezoneOffset"
              control={control}
              render={({ field }) => (
                <InputField
                  label="Timezone Offset"
                  type="number"
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) =>
                    field.onChange(
                      e.target.value === "" ? null : Number(e.target.value)
                    )
                  }
                  errMsg={errors.timezoneOffset?.message}
                  placeholder="Enter timezone offset"
                />
              )}
            />
          </div>

          <div
            className={`space-y-3 ${
              errors.originalPrice
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <Controller
              name="originalPrice"
              control={control}
              render={({ field }) => (
                <InputField
                  label="Original Price"
                  type="number"
                  {...field}
                  value={field.value ?? ""}
                  disabled={true}
                  errMsg={errors.originalPrice?.message}
                  placeholder="Enter original price"
                />
              )}
            />
          </div>

          <div
            className={`space-y-3 ${
              errors.keywords
                ? "border border-red-300 rounded-lg p-3 bg-red-50"
                : ""
            }`}
          >
            <ReviewField names={["keywords"]} label="Keywords" current={watch("keywords")}>
            <Controller
              name="keywords"
              control={control}
              render={({ field }) => (
                <TextInput
                  voiceLang="en"
                  label="Keywords"
                  {...field}
                  errMsg={errors.keywords?.message}
                  placeholder="Enter keywords separated by commas"
                />
              )}
            />
            </ReviewField>
          </div>
        </div>

        <div className="border-t pt-6">
          <h4 className="text-lg font-medium mb-4 flex items-center gap-2">
            Features & Attributes
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div
              className={`flex items-center space-x-3 p-3 rounded-lg ${
                errors.isBestSeller
                  ? "bg-red-50 border border-red-300"
                  : "bg-gray-50"
              }`}
            >
              <Controller
                name="isBestSeller"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="isBestSeller"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <div>
                <Label htmlFor="isBestSeller" className="font-medium">
                  Best Seller
                </Label>
                <p className="text-xs text-gray-500">
                  Mark as best selling ticket
                </p>
              </div>
            </div>

            <div
              className={`flex items-center space-x-3 p-3 rounded-lg ${
                errors.isCancellable
                  ? "bg-red-50 border border-red-300"
                  : "bg-gray-50"
              }`}
            >
              <Controller
                name="isCancellable"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="isCancellable"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <div>
                <Label htmlFor="isCancellable" className="font-medium">
                  Cancellable
                </Label>
                <p className="text-xs text-gray-500">Allow cancellations</p>
              </div>
            </div>

            <div
              className={`flex items-center space-x-3 p-3 rounded-lg ${
                errors.isRecommended
                  ? "bg-red-50 border border-red-300"
                  : "bg-gray-50"
              }`}
            >
              <Controller
                name="isRecommended"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="isRecommended"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <div>
                <Label htmlFor="isRecommended" className="font-medium">
                  Recommended
                </Label>
                <p className="text-xs text-gray-500">Allow Recommended</p>
              </div>
            </div>

            {/* <div
              className={`flex items-center space-x-3 p-3 rounded-lg ${
                errors.isGTRecommend
                  ? "bg-red-50 border border-red-300"
                  : "bg-gray-50"
              }`}
            >
              <Controller
                name="isGTRecommend"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="isGTRecommend"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <div>
                <Label htmlFor="isGTRecommend" className="font-medium">
                  GT Recommend
                </Label>
                <p className="text-xs text-gray-500">
                  GlobalTix recommendation
                </p>
              </div>
            </div> */}

            <div
              className={`flex items-center  space-x-3 p-3 rounded-lg ${
                errors.isInstantConfirmation
                  ? "bg-red-50 border border-red-300"
                  : "bg-gray-50"
              }`}
            >
              <Controller
                name="isInstantConfirmation"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="isInstantConfirmation"
                    disabled={true}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <div>
                <Label htmlFor="isInstantConfirmation" className="font-medium">
                  Instant Confirmation
                </Label>
                <p className="text-xs text-gray-500">
                  Provide instant booking confirmation
                </p>
              </div>
            </div>

            <div
              className={`flex items-center space-x-3 p-3 rounded-lg ${
                errors.requiresManualConfirmation
                  ? "bg-red-50 border border-red-300"
                  : "bg-gray-50"
              }`}
            >
              <Controller
                name="requiresManualConfirmation"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="requiresManualConfirmation"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <div>
                <Label
                  htmlFor="requiresManualConfirmation"
                  className="font-medium"
                >
                  Requires Manual Confirmation
                </Label>
                <p className="text-xs text-gray-500">
                  Provide manual booking confirmation
                </p>
              </div>
            </div>

            <div
              className={`flex items-center space-x-3 p-3 rounded-lg ${
                errors.isOpenDated
                  ? "bg-red-50 border border-red-300"
                  : "bg-gray-50"
              }`}
            >
              <Controller
                name="isOpenDated"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="isOpenDated"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <div>
                <Label htmlFor="isOpenDated" className="font-medium">
                  Open Dated
                </Label>
                <p className="text-xs text-gray-500">Allow flexible dates</p>
              </div>
            </div>

            <div
              className={`flex items-center space-x-3 p-3 rounded-lg ${
                errors.isPublished || removed
                  ? "bg-red-50 border border-red-300"
                  : "bg-gray-50"
              }`}
            >
              <Controller
                name="isPublished"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="isPublished"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={removed && !field.value}
                    aria-describedby="isPublished-hint"
                  />
                )}
              />
              <div>
                <Label htmlFor="isPublished" className="font-medium">
                  Published
                </Label>
                <p id="isPublished-hint" className={`text-xs ${removed ? "font-medium text-red-700" : "text-gray-500"}`}>
                  {removed ? "Removed by the supplier. It cannot be published." : "Make ticket available to customers"}
                </p>
              </div>
            </div>

            <div
              className={`flex items-center space-x-3 p-3 rounded-lg ${
                errors.notEligibleForVoucher
                  ? "bg-red-50 border border-red-300"
                  : "bg-gray-50"
              }`}
            >
              <Controller
                name="notEligibleForVoucher"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="notEligibleForVoucher"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <div>
                <Label htmlFor="notEligibleForVoucher" className="font-medium">
                  Not Eligible for Voucher
                </Label>
                <p className="text-xs text-gray-500">
                  Not Eligible for Voucher
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

export default BasicInfoTab;
