"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import { EXPAND_SPRING } from "@/lib/motion";

/**
 * Fan Deck
 * A stack of cards that behaves like a hand of them. At rest it sits as a tidy
 * pile with the top card showing. Hover or focus fans the cards out in an arc;
 * clicking a card beneath brings it to the top, and clicking the top card opens
 * its detail view. Swipe or arrow keys deal through the deck.
 */

export type DeckCard = {
  id: string;
  title: string;
  meta: string;
  blurb: string;
  art: ReactNode;
  tint: string;
  ink?: string;
  quickAction?: {
    label: string;
    onClick: () => void;
  };
};

type Props = {
  cards: DeckCard[];
  label?: string;
  motion?: "full" | "reduced";
  className?: string;
  activeExpandedId?: string | null;
  layoutIdPrefix?: string;
  onOpenCard?: (id: string) => void;
};

export const FanDeckCard = memo(function FanDeckCard({
  cards,
  label = "Weekly mission cards",
  motion: motionMode = "full",
  className = "",
  activeExpandedId = null,
  layoutIdPrefix,
  onOpenCard,
}: Props) {
  const [order, setOrder] = useState<string[]>(() => cards.map((c) => c.id));
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState<string | null>(null);
  const [lifting, setLifting] = useState<string | null>(null);
  const [settling, setSettling] = useState<string | null>(null);

  const swipe = useRef<{ x: number; y: number; t: number; moved: boolean } | null>(
    null
  );
  const didSwipe = useRef(false);
  const timers = useRef<number[]>([]);
  const hoverTimerRef = useRef<number | null>(null);
  const overTimerRef = useRef<number | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  // Clear pending animation and debounce timers on unmount
  useEffect(() => {
    return () => {
      for (const t of timers.current) {
        window.clearTimeout(t);
      }
      timers.current = [];
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      if (overTimerRef.current !== null) {
        window.clearTimeout(overTimerRef.current);
        overTimerRef.current = null;
      }
    };
  }, []);

  // Keep order synced if the cards prop IDs change
  const cardsSignature = cards.map((c) => c.id).join("|");
  useEffect(() => {
    const incomingIds = cards.map((c) => c.id);
    setOrder((prev) => {
      const incomingSet = new Set(incomingIds);
      const retained = prev.filter((id) => incomingSet.has(id));
      const retainedSet = new Set(retained);
      const added = incomingIds.filter((id) => !retainedSet.has(id));
      const next = [...retained, ...added];
      if (
        next.length === prev.length &&
        next.every((id, idx) => id === prev[idx])
      ) {
        return prev;
      }
      return next;
    });
  }, [cardsSignature, cards]);

  // Collapse hover fan when detail window opens so shared layout morph stays aligned
  useEffect(() => {
    if (activeExpandedId) {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      if (overTimerRef.current !== null) {
        window.clearTimeout(overTimerRef.current);
        overTimerRef.current = null;
      }
      setOpen(false);
      setOver(null);
    }
  }, [activeExpandedId]);

  const byId = useMemo(
    () => new Map(cards.map((c) => [c.id, c])),
    [cards]
  );
  const n = cards.length;

  const reduced = useCallback(
    () =>
      motionMode === "reduced" ||
      (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches),
    [motionMode]
  );

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current = timers.current.filter((t) => t !== id);
      fn();
    }, ms);
    timers.current.push(id);
  }, []);

  const scheduleOpen = useCallback((nextOpen: boolean) => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    const delay = nextOpen ? 50 : 75;
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = null;
      setOpen(nextOpen);
      if (!nextOpen) setOver(null);
    }, delay);
  }, []);

  const scheduleOver = useCallback((nextId: string | null) => {
    if (overTimerRef.current !== null) {
      window.clearTimeout(overTimerRef.current);
      overTimerRef.current = null;
    }
    overTimerRef.current = window.setTimeout(() => {
      overTimerRef.current = null;
      setOver(nextId);
    }, 30);
  }, []);

  /** Bring a card to the top using our damped spring curve. */
  const toTop = useCallback(
    (id: string, rotateDirection?: 1 | -1) => {
      if (order[0] === id || lifting) return;
      const applyOrder = (o: string[]) => {
        if (rotateDirection === 1) {
          return [...o.slice(1), o[0]];
        }
        if (rotateDirection === -1) {
          return [o[o.length - 1], ...o.slice(0, -1)];
        }
        return [id, ...o.filter((x) => x !== id)];
      };
      if (reduced()) {
        setOrder(applyOrder);
        return;
      }
      setLifting(id);
      scheduleTimer(() => {
        setOrder(applyOrder);
        setSettling(id);
        setLifting(null);
      }, 180);
      scheduleTimer(() => {
        setSettling((curr) => (curr === id ? null : curr));
      }, 480);
    },
    [lifting, order, reduced, scheduleTimer]
  );

  const deal = useCallback(
    (dir: 1 | -1) => {
      if (n < 2) return;
      const targetId = dir === 1 ? order[1] : order[n - 1];
      if (targetId) toTop(targetId, dir);
    },
    [n, order, toTop]
  );

  const handleCardClick = (id: string) => {
    if (didSwipe.current) {
      didSwipe.current = false;
      return;
    }
    if (order[0] === id) {
      onOpenCard?.(id);
      return;
    }
    toTop(id);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      deal(1);
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      deal(-1);
    }
  };

  const topId = order[0];
  const topCard = topId ? byId.get(topId) : cards[0];
  const topPosition = Math.max(
    1,
    cards.findIndex((c) => c.id === topId) + 1
  );
  const isAnimating = open || lifting !== null || settling !== null;

  return (
    <section
      ref={sectionRef}
      className={`fd ${className}`}
      data-motion={motionMode}
      data-open={open || undefined}
      data-animating={isAnimating || undefined}
      aria-label={label}
    >
      <div
        className="fd__hand"
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch" && !activeExpandedId) {
            scheduleOpen(true);
          }
        }}
        onPointerLeave={() => {
          scheduleOpen(false);
          scheduleOver(null);
        }}
        onPointerDown={(e) => {
          didSwipe.current = false;
          swipe.current = {
            x: e.clientX,
            y: e.clientY,
            t: e.timeStamp,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const s = swipe.current;
          if (!s || s.moved) return;
          if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) {
            s.moved = true;
          }
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 36 && e.timeStamp - s.t < 600) {
            didSwipe.current = true;
            deal(dx < 0 ? 1 : -1);
            scheduleTimer(() => {
              didSwipe.current = false;
            }, 120);
          } else if (s.moved) {
            didSwipe.current = true;
            scheduleTimer(() => {
              didSwipe.current = false;
            }, 80);
          }
        }}
        onPointerCancel={() => {
          swipe.current = null;
          didSwipe.current = false;
        }}
      >
        {cards.map((c) => {
          const i = Math.max(0, order.indexOf(c.id));
          const f = n > 1 ? 0.5 - i / (n - 1) : 0;
          const lift = lifting === c.id;
          const settle = settling === c.id;
          const top = i === 0;
          const isHiddenExpanded = top && activeExpandedId === c.id;

          const slotStyle = {
            ["--i" as string]: i,
            ["--f" as string]: f,
            ["--r" as string]: `${(i % 2 ? -1 : 1) * i * 1.6}deg`,
            zIndex: lift ? 100 : n - i,
          } as CSSProperties;

          const cardStyle = {
            ["--tint" as string]: c.tint,
            ["--fd-ink" as string]: c.ink ?? "var(--color-text-primary)",
          } as CSSProperties;

          const sharedLayoutId =
            layoutIdPrefix && top ? `${layoutIdPrefix}-${c.id}` : undefined;

          return (
            <div
              key={c.id}
              className="fd__slot"
              data-top={top || undefined}
              data-over={over === c.id || undefined}
              data-lift={lift || undefined}
              data-settling={settle || undefined}
              style={slotStyle}
              onPointerEnter={(e) => {
                if (e.pointerType !== "touch") scheduleOver(c.id);
              }}
              onPointerLeave={() => {
                if (over === c.id) scheduleOver(null);
              }}
            >
              {isHiddenExpanded ? (
                <div
                  className="fd__card opacity-0 pointer-events-none"
                  style={cardStyle}
                  aria-hidden="true"
                />
              ) : (
                <>
                  <motion.button
                    type="button"
                    layoutId={sharedLayoutId}
                    transition={EXPAND_SPRING}
                    className="fd__card"
                    data-has-action={Boolean(top && c.quickAction) || undefined}
                    style={cardStyle}
                    onClick={() => handleCardClick(c.id)}
                    onKeyDown={onKey}
                    onFocus={() => {
                      if (!activeExpandedId) {
                        if (hoverTimerRef.current !== null) {
                          window.clearTimeout(hoverTimerRef.current);
                          hoverTimerRef.current = null;
                        }
                        setOpen(true);
                      }
                    }}
                    onBlur={(e) => {
                      if (
                        !sectionRef.current?.contains(
                          e.relatedTarget as Node | null
                        )
                      ) {
                        setOpen(false);
                        setOver(null);
                      }
                    }}
                    aria-current={top || undefined}
                    tabIndex={top ? 0 : -1}
                  >
                    <div className="fd__art" aria-hidden="true">
                      {c.art}
                    </div>
                    <div className="fd__body">
                      <span className="fd__meta">{c.meta}</span>
                      <span className="fd__title">{c.title}</span>
                      <span className="fd__blurb">{c.blurb}</span>
                    </div>
                  </motion.button>

                  {top && c.quickAction && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        c.quickAction?.onClick();
                      }}
                      className="absolute bottom-3 right-4 z-10 min-h-[44px] px-3.5 py-2 rounded-full text-xs font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle-soft shadow-[var(--shadow-card)]"
                    >
                      {c.quickAction.label}
                    </button>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="fd__ctl">
        <button
          type="button"
          onClick={() => deal(-1)}
          onKeyDown={onKey}
          aria-label="Previous card"
        >
          ←
        </button>
        <span
          aria-live="polite"
          className="tabular-nums inline-flex items-center gap-1.5 max-w-[210px] sm:max-w-none min-w-0"
        >
          <span className="truncate">{topCard?.title}</span>
          <span className="shrink-0 whitespace-nowrap">
            · {topPosition} of {n}
          </span>
        </span>
        <button
          type="button"
          onClick={() => deal(1)}
          onKeyDown={onKey}
          aria-label="Next card"
        >
          →
        </button>
      </div>
    </section>
  );
});

export default FanDeckCard;
