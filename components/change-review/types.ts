import type { ReactNode } from "react";

export type ReviewKind = "text" | "longtext" | "list" | "image" | "package" | "price";

/** One change card. `before`/`after` are raw field values (see DiffView for the shapes). */
export type ReviewItem = {
  id: string;
  /** Folder in the sidebar tree (a form tab name). */
  category: string;
  /** Human field name. */
  label: string;
  before: unknown;
  after: unknown;
  kind: ReviewKind;
  /** Raw field name, used for date formatting and price detection. */
  field?: string;
  currency?: string;
  /** Small chip next to the title, e.g. the package name. */
  sub?: string;
  /** Changes whenever the values change, so a viewed mark does not survive a new change. */
  version?: string;
  /** Where the card lives, for the host's onNavigate (e.g. tab id and package id). */
  nav?: Record<string, string | undefined>;
  /** Resolved card shown as one line (done hosts only). */
  folded?: boolean;
  foldedText?: string;
  onUndo?: () => void;
};

export type ReviewLabels = { before: string; after: string };

/** What a host gets to place beside a card's buttons. */
export type ReviewControl = { advance: (id: string) => void };

export type ActionsSlot = (item: ReviewItem, ctl: ReviewControl) => ReactNode;
