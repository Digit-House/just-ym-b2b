import { createContext, useContext } from "react";
import type { ReviewItem, ReviewLabels } from "./types";

export type ReviewState = {
  labels: ReviewLabels;
  /** "viewed" hosts tick cards off; "done" hosts derive it from their own state. */
  unit: "viewed" | "done";
  isDone: (it: ReviewItem) => boolean;
  /** Tick or untick the Viewed box of a card (viewed hosts only). */
  setViewed: (it: ReviewItem, on: boolean) => void;
  find: (id: string) => ReviewItem | undefined;
  currentId: string | null;
  /** Make this card current, then move to the next change that is not done or viewed. */
  advance: (id: string) => void;
};

export const ReviewCtx = createContext<ReviewState | null>(null);
/** The surrounding change review, if any. Cards work without one (no progress, no Viewed box). */
export const useChangeReview = () => useContext(ReviewCtx);
