import {
  getProductInfo,
  getProductOptions,
  getTicketTypeEventAvailable,
} from "@/graphql/product";
import {
  AVAILABILITY_ENUM,
  ProductInfoT,
  ProductOptionT,
  SelectedProductOptionT,
} from "@/types/product.type";
import { format } from "date-fns";
import { useState, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { TICKET_TYPE_EVENT_AVAILABLE_DATA_TYPE } from "@/graphql/type-query/product";
import { venueToday } from "@/lib/ticketDate";

export const useTicketDetail = (id?: string) => {
  const [product, setProduct] = useState<ProductInfoT | null>(null);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState(0);
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});
  const [activeTab, setActiveTab] = useState("highlights");
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  // The date picker picks the first bookable day once it knows the calendar;
  // until it has picked for this ticket, no options are fetched.
  const [picked, setPicked] = useState<{ id?: string; date: Date } | null>(null);
  const datePicked = !!picked && picked.id === id;
  const pickedDate = datePicked ? picked.date : venueToday(product?.timezoneOffset);
  const setPickedDate = (date: Date) => setPicked({ id, date });
  const [loading, setLoading] = useState(false);
  const [optionLoading, setOptionLoading] = useState(false);
  const [productOptions, setProductOptions] = useState<ProductOptionT[]>([]);
  const [soldOut, setSoldOut] = useState(false);
  const latestOptions = useRef(0);
  const [selectedProductOption, setSelectedProductOption] =
    useState<SelectedProductOptionT | null>(null);
  const [eventLoading, setEventLoading] = useState(false);
  const { setEventList } = useCartStore();

  useEffect(() => {
    if (!id) return;
    setSelectedProductOption(null);
    fetchProduct(id);
  }, [id]);

  const pickedTime = datePicked ? pickedDate.getTime() : null;
  useEffect(() => {
    if (!id || pickedTime === null) return;
    fetchProductOptions(id);
  }, [id, pickedTime]);

  useEffect(() => {
    if (!selectedProductOption) return;
    if (selectedProductOption.isCapacity) {
      fetchEventAvailable();
    } else {
      setEventList([]);
    }
  }, [selectedProductOption]);

  function toISODateLocal(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  const fetchProduct = async (productId: string) => {
    try {
      setLoading(true);
      const res: any = await getProductInfo(productId);
      setProduct(res);

      // reset quantities based on first package
      const initialQs: Record<string, number> = {};
      res.productOptions[0]?.ticketType?.forEach((tt) => {
        initialQs[tt.id] = 0;
      });
      setQuantities(initialQs);
    } catch (err: any) {
      toast.error(err?.message || "Failed to load product");
    } finally {
      setLoading(false);
    }
  };

  const fetchProductOptions = async (productId: string) => {
    // Only the newest pick's answer may land; an older one can arrive later.
    const request = ++latestOptions.current;
    setOptionLoading(true);
    setSelectedProductOption(null);
    setSoldOut(false);
    try {
      const res = await getProductOptions(
        productId,
        toISODateLocal(pickedDate)
      );
      if (request !== latestOptions.current) return;
      const result = res.productOptions.filter((item: any) =>
        [AVAILABILITY_ENUM.AVAILABLE, null].includes(item.availability)
      );
      setProductOptions(result);
      setSoldOut(result.length === 0);
    } catch (err: any) {
      if (request !== latestOptions.current) return;
      toast.error(err?.message || "Failed to load product");
    } finally {
      if (request === latestOptions.current) setOptionLoading(false);
    }
  };

  const fetchEventAvailable = async () => {
    if (!selectedProductOption) return;
    try {
      setEventLoading(true);
      setEventList([]);
      // const data: TICKET_TYPE_EVENT_AVAILABLE_DATA_TYPE = {
      //   dateFrom: pickedDate.toISOString(),
      //   dateTo: pickedDate.toISOString(),
      //   //@ts-ignore
      //   globalTixTicketTypeID:
      //     selectedProductOption.ticketType[0].globaltixId || 0,
      // };
      const data: TICKET_TYPE_EVENT_AVAILABLE_DATA_TYPE = {
        dateFrom: format(pickedDate, "yyyy-MM-dd"),
        dateTo: format(pickedDate, "yyyy-MM-dd"),
        //@ts-ignore
        globalTixTicketTypeID:
          selectedProductOption.ticketType[0].globaltixId || 0,
      };
      const res = await getTicketTypeEventAvailable(data);
      setEventList(res);
    } catch (err) {
      toast.error(err?.message || "Failed to event available");
    } finally {
      setEventLoading(false);
    }
  };

  // ===== Derived Values =====
  const currentOption = useMemo(
    () => product?.productOptions[selectedOptionIndex] || null,
    [product, selectedOptionIndex]
  );

  const updateQuantity = (ticketId: string, delta: number) => {
    setQuantities((prev) => ({
      ...prev,
      [ticketId]: Math.max(0, (prev[ticketId] || 0) + delta),
    }));
  };

  const mediaList = useMemo(() => {
    if (!product) return [];
    return product.media?.length > 0
      ? product.media
      : [{ path: product.image }];
  }, [product]);

  const nextMedia = () =>
    setCurrentMediaIndex((prev) => (prev + 1) % mediaList.length);
  const prevMedia = () =>
    setCurrentMediaIndex(
      (prev) => (prev - 1 + mediaList.length) % mediaList.length
    );

  return {
    loading,
    product,
    currentOption,
    quantities,
    selectedOptionIndex,
    setSelectedOptionIndex,
    updateQuantity,
    activeTab,
    setActiveTab,
    currentMediaIndex,
    setCurrentMediaIndex,
    mediaList,
    nextMedia,
    prevMedia,
    pickedDate,
    setPickedDate,
    optionLoading: optionLoading || !datePicked,
    setOptionLoading,
    productOptions,
    soldOut,
    setProductOptions,
    selectedProductOption,
    setSelectedProductOption,
    eventLoading,
  };
};
