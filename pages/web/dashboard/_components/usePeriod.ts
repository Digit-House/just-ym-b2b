import { useSearchParams } from "react-router-dom";
import { bangkokToday, parsePeriod, type PresetT } from "@/lib/period";

/** The dashboard period lives in the address, so a link or reload shows the same days. */
export const usePeriod = () => {
  const [params, setParams] = useSearchParams();
  const today = bangkokToday();
  return {
    today,
    period: parsePeriod(params, today),
    setPreset: (preset: PresetT) => setParams({ period: preset }, { replace: true }),
    setRange: (from: string, to: string) => setParams({ from, to }, { replace: true }),
  };
};

export type PeriodState = ReturnType<typeof usePeriod>;
