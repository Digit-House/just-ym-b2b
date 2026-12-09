import { ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, ListChecks, X } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import ChangeCard from "./ChangeCard";
import { ReviewCtx, ReviewState } from "./context";
import { sidebarText } from "./helpers";
import { useViewed } from "./useViewed";
import type { ActionsSlot, ReviewItem, ReviewLabels } from "./types";

const SIDEBAR_KEY = "changeReviewSidebar"; // one key per device: rail or open, and which folders are unfolded
type SidebarPref = { open: boolean; folders: string[] };

const readPref = (): SidebarPref => {
  try {
    const v = JSON.parse(localStorage.getItem(SIDEBAR_KEY) ?? "null");
    if (v && typeof v.open === "boolean" && Array.isArray(v.folders)) return v;
  } catch {
    /* fall through to the default */
  }
  return { open: false, folders: [] }; // default: collapsed rail, every folder folded
};

const usePref = () => {
  const [pref, set] = useState(readPref);
  const save = (next: SidebarPref) => {
    set(next);
    try {
      localStorage.setItem(SIDEBAR_KEY, JSON.stringify(next));
    } catch {
      /* blocked storage: the choice lasts for this page view */
    }
  };
  return [pref, save] as const;
};

const SELECTOR = (id: string) => `[data-change-id="${id}"], [data-field-key~="${id}"]`;

/** Pages that scroll the window stick the bar 8px under the fixed app header, measured (56px if there is none). */
const headerOffset = () => (document.querySelector("[data-app-header]")?.getBoundingClientRect().bottom || 56) + 8;

/** The scroll container that holds the review (marked data-review-scroll, e.g. the modal body), or null for the window. */
const scrollParent = (el: HTMLElement | null): HTMLElement | null => el?.parentElement?.closest<HTMLElement>("[data-review-scroll]") ?? null;

/** Where the bar sits while stuck: the scroll container (null = window) and the screen y of the bar's bottom edge. */
const stuck = (bar: HTMLElement | null, el: HTMLElement) => {
  const c = scrollParent(el);
  return { c, bottom: (c ? c.getBoundingClientRect().top : 0) + (c ? 0 : headerOffset()) + (bar?.offsetHeight ?? 0) };
};

/** Scroll a card to just under the stuck bar and flash it. Retries while its tab or package is still opening. */
const focusCard = (id: string, bar: HTMLElement | null, lock: { current: number }, tries = 20) => {
  const el = document.querySelector<HTMLElement>(SELECTOR(id));
  if (!el || el.offsetParent === null) {
    if (tries > 0) setTimeout(() => focusCard(id, bar, lock, tries - 1), 50);
    return;
  }
  // scroll to the field wrapper (its title and chips) when the card sits inside one
  // never a wrapper shared with another card (the media tab holds the image and gallery cards in one box)
  const anchor = el.closest<HTMLElement>("[data-review-anchor]");
  const card = document.querySelector<HTMLElement>(`[data-change-id="${id}"]`);
  const target = anchor && anchor.querySelectorAll("[data-change-id]").length === 1 ? anchor : el.querySelectorAll("[data-change-id]").length > 1 ? (card ?? el) : el;
  const { c, bottom } = stuck(bar, el);
  const top = target.getBoundingClientRect().top - bottom - 12;
  (c ?? window).scrollBy({ top, behavior: "smooth" });
  // Once the smooth scroll settles, measure the real gap under the bar (container padding makes the prediction off) and correct it.
  let fixed = false;
  const settle = () => {
    if (fixed) return;
    fixed = true;
    const gap = target.getBoundingClientRect().top - (bar?.getBoundingClientRect().bottom ?? 0) - 12;
    if (Math.abs(gap) > 4) {
      lock.current = Date.now() + 300;
      (c ?? window).scrollBy({ top: gap, behavior: "instant" });
    }
  };
  (c ?? document).addEventListener("scrollend", settle, { once: true });
  setTimeout(settle, 450);
  const ring = ["ring-2", "ring-indigo-400", "ring-offset-2"];
  el.classList.add(...ring);
  setTimeout(() => el.classList.remove(...ring), 1500);
};

type Filter = "open" | "done" | "all";

const Tree = ({
  groups,
  done,
  currentId,
  pref,
  setPref,
  onPick,
}: {
  groups: [string, ReviewItem[]][];
  done: (it: ReviewItem) => boolean;
  currentId: string | null;
  pref: SidebarPref;
  setPref: (p: SidebarPref) => void;
  onPick: (it: ReviewItem) => void;
}) => {
  const [filter, setFilter] = useState<Filter>("all");
  const isOpen = (c: string) => pref.folders.includes(c);
  const toggle = (c: string) =>
    setPref({ ...pref, folders: isOpen(c) ? pref.folders.filter((x) => x !== c) : [...pref.folders, c] });
  const show = (it: ReviewItem) => filter === "all" || (filter === "done") === done(it);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1 text-xs">
        {(["open", "done", "all"] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`rounded-full px-2.5 py-1 font-medium capitalize ${filter === f ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
          >
            {f}
          </button>
        ))}
        <button type="button" onClick={() => setPref({ ...pref, folders: groups.map(([c]) => c) })} className="ml-auto text-indigo-700 underline">
          Expand all
        </button>
        <button type="button" onClick={() => setPref({ ...pref, folders: [] })} className="text-indigo-700 underline">
          Collapse all
        </button>
      </div>
      <ul className="space-y-1">
        {groups.map(([cat, its]) => {
          const left = its.filter((i) => !done(i)).length;
          const lines = its.filter(show);
          if (!lines.length) return null;
          const open = isOpen(cat);
          return (
            <li key={cat}>
              <button
                type="button"
                onClick={() => toggle(cat)}
                aria-expanded={open}
                className="flex w-full items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left text-sm font-semibold text-gray-800 hover:bg-gray-100"
              >
                {open ? <ChevronDown size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
                <span className="min-w-0 flex-1 truncate">{cat}</span>
                {left === 0 ? (
                  <Check size={16} className="text-green-600" aria-label="All done" />
                ) : (
                  <span className="text-xs font-normal text-gray-600">{left} left</span>
                )}
              </button>
              {open && (
                <ul className="ml-3 space-y-0.5 border-l border-gray-200 pl-2">
                  {lines.map((it) => (
                    <li key={it.id}>
                      <button
                        type="button"
                        onClick={() => onPick(it)}
                        aria-current={currentId === it.id || undefined}
                        className={`flex w-full items-start gap-1.5 rounded-md px-1.5 py-1 text-left text-sm hover:bg-gray-100 ${currentId === it.id ? "bg-indigo-50 ring-1 ring-indigo-200" : ""}`}
                      >
                        {done(it) ? <Check size={14} className="mt-0.5 shrink-0 text-green-600" aria-hidden /> : <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-400" aria-hidden />}
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-gray-900">{it.label}</span>
                          <span className="block truncate text-xs text-gray-600">{sidebarText(it)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
};

/**
 * Shared change review: sticky progress bar, changes sidebar (rail by default, bottom sheet on phones),
 * j/k/n keys, and the cards. With `children` the host draws the cards itself (they find this review through
 * context); without, one ChangeCard per item is drawn with the `actions` slot.
 * Done is the host's `isDone`, or else a Viewed mark kept in localStorage under `storageKey` (never sent to the server).
 */
const ChangeReview = ({
  items,
  labels,
  storageKey,
  isDone,
  actions,
  categoryOrder,
  onNavigate,
  children,
  emptyText = "No changes",
  enabled = true,
}: {
  items: ReviewItem[];
  labels: ReviewLabels;
  storageKey?: string;
  isDone?: (it: ReviewItem) => boolean;
  actions?: ActionsSlot;
  categoryOrder?: string[];
  /** Called before scrolling to a card, e.g. to switch to the tab that holds it. */
  onNavigate?: (it: ReviewItem) => void;
  children?: ReactNode;
  emptyText?: string;
  /** False renders the children bare (diff view off, or a tab that is not a form tab). */
  enabled?: boolean;
}) => {
  const unit = isDone ? "done" : "viewed";
  const viewed = useViewed(isDone ? undefined : storageKey, items);
  const done = useCallback((it: ReviewItem) => (isDone ? isDone(it) : viewed.has(it)), [isDone, viewed]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [pref, setPref] = usePref();
  const [sheet, setSheet] = useState(false);

  const groups = useMemo(() => {
    const cats = [...(categoryOrder ?? []), ...items.map((i) => i.category)].filter((c, i, a) => a.indexOf(c) === i);
    return cats.map((c): [string, ReviewItem[]] => [c, items.filter((i) => i.category === c)]).filter(([, l]) => l.length);
  }, [items, categoryOrder]);
  const ordered = useMemo(() => groups.flatMap(([, l]) => l), [groups]);
  const ref = useRef({ ordered, currentId, done, viewed, onNavigate, unit });
  /** Until this time the scroll spy leaves currentId alone: a Next/Prev smooth scroll must not reset it mid-way. */
  const navLock = useRef(0);
  const barRef = useRef<HTMLDivElement>(null);
  const spyRef = useRef<() => void>(() => {});
  const userAt = useRef(0); // last user-initiated scroll input; only that may move the current card
  const [barTop, setBarTop] = useState(64);
  const [spacer, setSpacer] = useState(0);
  const measureBar = useCallback(() => {
    const c = scrollParent(barRef.current);
    setBarTop(c ? 0 : headerOffset());
    setSpacer(Math.round(c ? c.clientHeight : window.innerHeight)); // one screen of room, so even the last short card can scroll right under the bar
  }, []);
  useLayoutEffect(measureBar);
  useEffect(() => {
    const measure = measureBar;
    const header = document.querySelector("[data-app-header]");
    const ro = header && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (header) ro?.observe(header);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  ref.current = { ordered, currentId, done, viewed, onNavigate, unit };

  const total = ordered.length;
  // The first card is current from the start, so the first Next marks it viewed and moves to card 2.
  useEffect(() => {
    if (!ordered.some((x) => x.id === currentId)) setCurrentId(ordered[0]?.id ?? null);
  }, [ordered, currentId]);
  const count = ordered.filter(done).length;
  const idx = ordered.findIndex((x) => x.id === currentId);
  const otherOpen = ordered.some((x) => x.id !== currentId && !done(x));

  const go = useCallback((it: ReviewItem) => {
    navLock.current = Date.now() + 1000;
    setCurrentId(it.id);
    ref.current.onNavigate?.(it);
    focusCard(it.id, barRef.current, navLock);
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    const { ordered: o, currentId: c, viewed: v, unit: u } = ref.current;
    const i = o.findIndex((x) => x.id === c);
    if (i >= 0 && u === "viewed") v.mark(o[i]); // leaving a card with Next/Prev counts it as viewed
    const t = o[i < 0 ? 0 : i + dir]; // exactly one card from the current one; nothing past either end
    if (t) go(t);
  }, [go]);

  const nextOpen = useCallback((from?: string) => {
    const { ordered: o, currentId: c, done: d, viewed: v, unit: u } = ref.current;
    const i = o.findIndex((x) => x.id === (from ?? c));
    if (!from && i >= 0 && u === "viewed") v.mark(o[i]); // leaving a card counts it as viewed, as Next does
    const t = [...o.slice(i + 1), ...o.slice(0, Math.max(i, 0))].find((x) => x.id !== (from ?? c) && !d(x));
    if (t) go(t);
  }, [go]);

  const advance = useCallback((id: string) => {
    setCurrentId(id);
    setTimeout(() => nextOpen(id), 150); // after the resolved card has folded
  }, [nextOpen]);

  const keysOn = enabled && total > 0;
  useEffect(() => {
    if (!keysOn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "j") step(1);
      else if (e.key === "k") step(-1);
      else if (e.key === "n") nextOpen();
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [keysOn, step, nextOpen]);

  // current card = the first visible card whose bottom is below the bar's stuck bottom edge (+24px)
  useEffect(() => {
    let raf = 0;
    spyRef.current = () => {
      if (Date.now() < navLock.current || Date.now() - userAt.current > 600) return; // jumps, corrections and layout shifts never move it
      const { ordered: o, currentId: cur } = ref.current;
      const els = o.map((it) => document.querySelector<HTMLElement>(SELECTOR(it.id)));
      const first = els.find((el) => el && el.offsetParent !== null);
      if (!first) return;
      const line = stuck(barRef.current, first).bottom + 24;
      const seen = (el: HTMLElement | null | undefined): el is HTMLElement => !!el && el.offsetParent !== null && el.getBoundingClientRect().bottom > line;
      const i = els.findIndex(seen);
      if (i >= 0) setCurrentId(o[i].id);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => spyRef.current());
    };
    const touch = (e: Event) => {
      if (e.type === "keydown") {
        const k = e as KeyboardEvent;
        if (isTyping(k.target) || !["PageUp", "PageDown", " ", "ArrowUp", "ArrowDown", "Home", "End"].includes(k.key)) return;
      }
      userAt.current = Date.now();
    };
    const evs = ["wheel", "touchmove", "keydown", "pointerdown"];
    evs.forEach((n) => document.addEventListener(n, touch, { capture: true, passive: true }));
    document.addEventListener("scroll", onScroll, true);
    return () => {
      evs.forEach((n) => document.removeEventListener(n, touch, true));
      document.removeEventListener("scroll", onScroll, true);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheet]);

  const state: ReviewState = useMemo(
    () => ({
      labels,
      unit,
      isDone: done,
      setViewed: (it, on) => viewed.mark(it, on),
      find: (id) => ordered.find((x) => x.id === id),
      currentId,
      advance,
    }),
    [labels, unit, done, viewed, ordered, currentId, advance]
  );

  if (!enabled) return <>{children}</>;
  if (!total)
    return (
      <>
        {children ? <p className="mb-3 text-sm text-gray-600">{emptyText}</p> : <EmptyState title={emptyText} />}
        {children}
      </>
    );

  const pick = (it: ReviewItem) => {
    if (unit === "viewed") viewed.mark(it); // opening a change from the sidebar counts as viewed
    setSheet(false);
    go(it);
  };
  const btn = "rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";
  const tree = <Tree groups={groups} done={done} currentId={currentId} pref={pref} setPref={setPref} onPick={pick} />;

  return (
    <ReviewCtx.Provider value={state}>
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1 space-y-4">
          <div ref={barRef} style={{ top: barTop }} className="sticky z-20 space-y-2 rounded-xl border border-gray-200 bg-white p-3 shadow-md">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-gray-900" aria-live="polite">
                {count} of {total} {unit}
              </p>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <button type="button" className={btn} onClick={() => step(-1)} disabled={idx <= 0} title="Previous (k)">Prev</button>
                <button type="button" className={btn} onClick={() => step(1)} disabled={idx >= total - 1 && (unit !== "viewed" || done(ordered[idx]))} title="Next (j)">Next</button>
                <button type="button" className={btn} onClick={() => nextOpen()} disabled={!otherOpen} title="Next unreviewed (n)">
                  Next unreviewed
                </button>
                <button type="button" className={`${btn} md:hidden`} onClick={() => setSheet(true)}>
                  Changes ({total})
                </button>
              </div>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={count}
              aria-label={`${count} of ${total} ${unit}`}
              className="h-2 overflow-hidden rounded-full bg-gray-200"
            >
              <div className="h-full bg-green-500 transition-all" style={{ width: `${(count / total) * 100}%` }} />
            </div>
          </div>
          {children ?? (
            <ul className="space-y-4">
              {ordered.map((it) => (
                <li key={it.id}>
                  <ChangeCard item={it} actions={actions?.(it, { advance })} />
                </li>
              ))}
            </ul>
          )}
          <div aria-hidden style={{ height: spacer }} />
        </div>
        <aside
          aria-label="Changes"
          className={`sticky top-4 hidden max-h-[calc(100vh-2rem)] shrink-0 self-start overflow-auto rounded-xl border border-gray-200 bg-white shadow-sm md:block ${pref.open ? "w-72 p-3" : "w-12 p-1.5"}`}
        >
          {pref.open ? (
            <>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Changes ({total})</h3>
                <button type="button" aria-label="Collapse changes sidebar" onClick={() => setPref({ ...pref, open: false })} className="rounded p-1 text-gray-600 hover:bg-gray-100">
                  <X size={16} />
                </button>
              </div>
              {tree}
            </>
          ) : (
            <button
              type="button"
              aria-label={`Open changes sidebar, ${total} changes`}
              title="Changes"
              onClick={() => setPref({ ...pref, open: true })}
              className="flex w-full flex-col items-center gap-1 rounded-md py-2 text-gray-700 hover:bg-gray-100"
            >
              <ListChecks size={18} aria-hidden />
              <span className="text-sm font-semibold">{total}</span>
            </button>
          )}
        </aside>
      </div>
      {sheet && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Changes">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/40" onClick={() => setSheet(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[75vh] overflow-auto rounded-t-2xl bg-white p-4 shadow-xl">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900">Changes ({total})</h3>
              <button type="button" aria-label="Close" onClick={() => setSheet(false)} className="rounded p-1 text-gray-600 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            {tree}
          </div>
        </div>
      )}
    </ReviewCtx.Provider>
  );
};

export default ChangeReview;
