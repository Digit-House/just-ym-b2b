export enum AVAILABILITY_ENUM {
  AVAILABLE = "AVAILABLE",
  UNAVAILABLE = "NOT_AVAILABLE",
}

export enum CART_ICON_ENUM {
  USER = "USER",
  TIME = "TIME",
  GUEST = "GUEST",
}



export type FindAllProductsT = {
  data: ProductT[];
  total: number;
};

export type FilterProductListT = {
  category: string;
  categoryIds: string[];
  cityId: string;
  countryId: string;
  limit: number;
  orderBy: {
    field: string;
    dir: string;
  };
  page: number;
  published: "ALL" | "PUBLISHED" | "UNPUBLISHED";
  isRecommended?: boolean | null;
};

export type ProductPositionT = {
  position: number;
  productId: string;
};

export type ProductT = {
  category: string;
  city: string;
  description: string;
  globaltixId:number;
  dhSellingPrice: number;
  id: string;
  image: string;
  isPublished: boolean;
  isPinned?: boolean | null; // OWNER-only
  isManualFulfilment?: boolean | null; // OWNER-only
  isCancellable: boolean;
  isRecommended: boolean;
  media: [];
  name: string;
  originalPrice: number;
  price: number;
  nettPrice?: number | null; // OWNER-only; null for others
};

export interface ProductInfoResponse {
  data: {
    getProductInfo: ProductInfoT;
  };
}

export interface ProductOptionResponse {
  data: {
    user_product: {
      productOptions: ProductOptionT[];
    };
  };
}

export interface AddToCartResponse {
  data: {
    myCart: ADD_TO_CART_DATA_TYPE;
  };
}

export interface TicketTypeEventAvailableResponse {
  data: {
    checkEventAvailability: EVENT_AVAILABLE_DATA_TYPE[];
  };
}

export interface UpdateProductPayloadT {
  id: string;
  image: string;
  addressLine: string;
  category_relation_id: string;
  description: string;
  description_mm: string;
  exclusions: string[];
  exclusions_mm: string[];
  highlights: string[];
  highlights_mm: string[];
  howToUseList: string[];
  howToUseList_mm: string[];
  inclusions: string[];
  inclusions_mm: string[];
  isBestSeller: boolean;
  isCancellable: boolean;
  isGTRecommend: boolean;
  isInstantConfirmation: boolean;
  isOpenDated: boolean;
  isPublished: boolean;
  keywords: string;
  latitude: number;
  location: string;
  longitude: number;
  media: MediaFileT[];
  name: string;
  operatingHours: OperatingHoursT;
  originalPrice: number;
  postalCode: string;
  productOptions: ProductOptionT[];
  termsAndConditions: string;
  termsAndConditions_mm: string;
  thingsToNote: string[];
  thingsToNote_mm: string[];
  timezoneOffset: number;
  whatToExpect: string;
  whatToExpect_mm: string;
  relatedProducts: ProductRelatedT[];
  // blockedDate: BlockedDateT[];
}

export interface ProductRelatedT {
  linkBack: boolean;
  productId: string;
}

export interface ProductInfoT {
  isPinned?: boolean | null; // OWNER-only
  isManualFulfilment?: boolean | null; // OWNER-only
  id: string;
  name: string;
  category_relation: {
    id: string;
    name: string;
  };
  category: string;
  description: string;
  description_mm: string;
  whatToExpect: string;
  whatToExpect_mm: string;
  addressLine: string;
  location: string;
  postalCode: string;
  notEligibleForVoucher: boolean;
  city: string;
  cityId: number;
  city_relation_id: string;
  countryId: string;
  latitude: number;
  longitude: number;
  keywords: string;
  image: string;
  exclusions: string[];
  exclusions_mm: string[];
  highlights: string[];
  highlights_mm: string[];
  howToUseList: string[];
  howToUseList_mm: string[];
  inclusions: string[];
  requiresManualConfirmation: boolean;
  inclusions_mm: string[];
  thingsToNote: string[];
  thingsToNote_mm: string[];
  isBestSeller: boolean;
  isCancellable: boolean;
  isGTRecommend: boolean;
  isPublished: boolean;
  isInstantConfirmation: boolean;
  isOpenDated: boolean;
  originalPrice: number;
  timezoneOffset: number;
  createdAt: string;
  updatedAt: string;
  blockedDate: BlockedDateT[];
  relatedProducts: ProductRelatedT[];
  media: MediaFileT[];
  operatingHours: OperatingHoursT;
  termsAndConditions: string;
  termsAndConditions_mm: string;
  productOptions: ProductOptionT[];
}

export interface ProductRelatedT {
  id: string;
  image: string;
  isCancellable: boolean;
  isPublished: boolean;
  linkBack: boolean;
  name: string;
  originalPrice: number;
  price: number;
  requiresManualConfirmation: boolean;
  category: string;
  city: string;
  dhSellingPrice: number;
}

export interface RelatedProductItemT {
  productId: string;
  linkBack: boolean;
}

export interface RelatedProductFormValues {
  productId: string;
  linkBack: boolean;
  name: string;
  image: string;
  description: string;
  originalPrice: number;
}

export interface BlockedDateT {
  date: string;
  title: string;
}

export type TicketDayStatus = "CLOSED" | "SOLD_OUT";

export interface TicketCalendarT {
  firstOpenDate: string | null;
  isComplete: boolean; // false: some days are unknown; they are left out and stay clickable
  unavailableDays: { date: string; status: TicketDayStatus }[];
}

export interface MediaFileT {
  extension: "jpeg" | "png" | null;
  isPublished: boolean | null;
  position: number | null;
  name: string | null;
  path: string | null;
  size: number | null;
  type: string | null;
}

export interface OperatingHoursT {
  custom: string | null;
  isToursActivities: boolean | null;
  fixedDays: FixedDayT[];
}

export interface FixedDayT {
  day: string;
  startHour: string;
  endHour: string;
}

export interface ProductOptionT {
  id: string;
  name: string;
  description: string;
  description_mm?: string | null;
  isPublished: boolean;
  ticketValidity: string;
  thaiNationalOnly: boolean;
  redeemStart: string;
  redeemEnd: string;
  definedDuration: number;
  ticketType: TicketTypeT[];
  advanceBooking: AdvanceBookingT | null;
  isCapacity: boolean;
  questions: ProductOptionQuestionT[];
  visitDate: VisitDateT;
  inclusions: string[];
  inclusions_mm: string[];

  // createdAt: Date;
  // currency: string;
  // definedDuration: string;
  // demandType: string;
  // description: string;

  // isDynamicPricing: boolean;
  // isTagged: boolean;
  // keywords: string;
  // name: string;
  // primaryTicket: string;
  // productId: string;
  // publishStart: Date;

  // redeemEnd: Date;
  // redeemStart: Date;
  // ticketFormat: string;
  // ticketValidity: string;
  // timeSlot: string[];
  // tourInformation: string[];
  // type: string;
  // updatedAt: Date;
  // publishEnd: Date;
  // advanceBooking: AdvanceBookingT | null;
  // availability: AVAILABILITY_ENUM | null;
}

export interface TicketTypeT {
  id: string;
  name: string;
  dhNetPrice: number;
  dhRecommendedSellingPrice: number;
  dhMinimumSellingPrice: number;
  recommendedSellingPrice: number;
  minimumSellingPrice: number;
  dhSellingPrice: number;
  nettPrice: number;
  quantity: number;
  originalPrice: number;
  customOriginalPrice?: number | null;
  supplierOriginalPrice?: number | null;
  maxPurchaseQty: number;
  minPurchaseQty: number;
  createdAt: string;
  ageTo: number;
  ageFrom: number;
  updatedAt: string;
  globaltixId: string;
  sku?: string | null;
  issuanceLimit?: number | null;

  // sku: string;
  // globaltixId: number;
  // issuanceLimit: number | null;
  // maxPurchaseQty: number | null;
  // minPurchaseQty: number | null;
  // useBin: boolean;
  // applyToAllQna: boolean;
  // ageFrom: number | null;
  // ageTo: number | null;
  // similarTicketId: number | null;
}

export interface AdvanceBookingT {
  day: number;
  dayMinute: number;
  hour: number;
  minute: number;
  required: boolean;
}

export interface ProductOptionQuestionT {
  cartItemId: string;
  createdAt: Date;
  globaltixId: string;
  id: string;
  isAnswerLater: boolean;
  optionCode: string;
  optional: boolean;
  optionList: OptionT[];
  options: string[];
  question: string;
  questionCode: string;
  type: string;
  updatedAt: Date;
}

export interface VisitDateT {
  isOpenDated: boolean;
  // request: boolean;
  // required: boolean;
}

export interface OptionT {
  key: string;
  value: string;
}

export interface EventAvailableDataT {
  available: number;
  enableEmp: boolean;
  id: number;
  isAdHoc: boolean;
  isInactive: boolean;
  seriesId: number;
  seriesName: string;
  time: string;
  total: number;
  unlimited: number;
  used: number;
}

export interface SelectedProductOptionT {
  id: string;
  ticketType: TicketTypeT[];
  totalPrice: number;
  name: string;
  questions: ProductOptionQuestionT[];
  visitDate: VisitDateT;
  isCapacity: boolean;
}

export type QusetionT = {
  answer: string;
  id: string;
};

export interface AnswerT {
  cartItemId: string | null;
  eventId: string | null;
  eventTime: string | null;
  quantity: number;
  questionList: QusetionT[];
  ticketTypeId: string;
  visitDate: string;
}

export interface GuestInfoT {
  ticket: TicketTypeT;
  guestIndex: number;
  ticketIndex: number;
  isFilled: boolean;
}

export interface EVENT_AVAILABLE_DATA_TYPE {
  available: number;
  enableEmp: boolean;
  id: number;
  isAdHoc: boolean;
  isInactive: boolean;
  seriesId: number;
  seriesName: string;
  time: string;
  total: number;
  unlimited: number;
  used: number;
}

export type ADD_TO_CART_USER_TYPE = {
  name: string;
  email: string;
  phone: string;
  sameAsLeader: boolean;
  leaderName: string;
  leaderEmail: string;
  leaderPhone: string;
};

export type ADD_TO_CART_ITEM_DATA_TYPE = {
  currency: string;
  eventId: number;
  eventTime: string;
  globaltixTicketTypeId: number;
  id: string;
  image: string;
  price: number;
  productId: string;
  productName: string;
  productOptionId: string;
  productOptionName: string;
  quantity: number;
  questionIds: string[];
  ticketTypeId: string;
  ticketTypeName: string;
  visitDate: string;
};

export type ADD_TO_CART_DATA_TYPE = {
  id: string;
  items: ADD_TO_CART_ITEM_DATA_TYPE[];
};
