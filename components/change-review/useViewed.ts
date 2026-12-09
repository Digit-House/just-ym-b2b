import { useCallback, useEffect, useState } from "react";
import type { ReviewItem } from "./types";

/** A viewed mark is valid for one version of the card's values (N3: never sent to the server). */
const token = (it: ReviewItem) => (it.version ? `${it.id}@${it.version}` : it.id);

const load = (key?: string): Set<string> => {
  if (!key) return new Set();
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
};

/** Viewed cards, kept in localStorage under `storageKey` (this device only). Without a key it lives in memory. */
export const useViewed = (storageKey: string | undefined, items: ReviewItem[]) => {
  const [set, setSet] = useState(() => load(storageKey));
  useEffect(() => setSet(load(storageKey)), [storageKey]);

  const write = useCallback(
    (next: Set<string>) => {
      // drop marks of cards that no longer exist or changed, so the key does not grow
      const live = new Set(items.map(token));
      const kept = new Set([...next].filter((t) => live.has(t)));
      setSet(kept);
      if (storageKey)
        try {
          localStorage.setItem(storageKey, JSON.stringify([...kept]));
        } catch {
          /* storage full or blocked: the mark stays for this page view */
        }
    },
    [items, storageKey]
  );

  const has = useCallback((it: ReviewItem) => set.has(token(it)), [set]);
  const mark = useCallback((it: ReviewItem, on = true) => {
    const next = new Set(set);
    if (on) next.add(token(it));
    else next.delete(token(it));
    write(next);
  }, [set, write]);
  return { has, mark };
};
