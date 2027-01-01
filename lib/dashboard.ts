import { change, count } from "./insights.ts";

const STEP_NAMES: Record<string, string> = {
  VISIT: "Visited",
  VIEW_TICKET: "Viewed a ticket",
  ADD_TO_CART: "Added to cart",
  CHECKOUT: "Checkout",
  PAYMENT: "Payment",
  PAID: "Paid",
};

/** Each step with its bar width and how many were lost since the step before. */
export const stepDrops = (steps: { step: string; visitors: number }[]) => {
  const most = Math.max(...steps.map((s) => s.visitors), 0);
  return steps.map(({ step, visitors }, i) => {
    const before = i > 0 ? steps[i - 1].visitors : visitors;
    const result = change(visitors, before);
    return {
      name: STEP_NAMES[step] ?? step,
      visitors,
      share: most > 0 ? visitors / most : 0,
      lost: result.kind === "down" ? `${count(before - visitors)} left here (${result.percent})` : null,
    };
  });
};

const DEVICE_NAMES: Record<string, string> = {
  phone: "Phone",
  tablet: "Tablet",
  computer: "Computer",
  app: "Mobile app",
};
export const deviceName = (device: string) => DEVICE_NAMES[device] ?? "Unknown";

const LEAD_NAMES: Record<string, string> = {
  SAME_DAY: "Same day",
  DAYS_1_3: "1 to 3 days",
  DAYS_4_7: "4 to 7 days",
  DAYS_8_30: "8 to 30 days",
  DAYS_31_PLUS: "31 days or more",
  NO_DATE: "No visit date",
};
export const leadName = (bucket: string) => LEAD_NAMES[bucket] ?? bucket;

const regions = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code: string) => {
  if (!code) return "Unknown";
  try {
    return regions.of(code) ?? code;
  } catch {
    return code; // not a well-formed region code
  }
};

export const referrerName = (name: string) => (name === "$direct" ? "Typed in or bookmarked" : name);
