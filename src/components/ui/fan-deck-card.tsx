"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { motion } from "motion/react";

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

export function FanDeckCard({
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
  const swipe = useRef<{ x: number; t: number } | null>(null);
  const didSwipe = useRef(false);
  const timers = useRef<number[]>([]);

  // Clear pending animation timers on unmount
  useEffect(() => {
    return () => {
      for (const t of timers.current) {
        window.clearTimeout(t);
      }
      timers.current = [];
    };
  }, []);

  // Keep order synced if the cards prop changes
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
      setOpen(false);
      setOver(null);
    }
  }, [activeExpandedId]);

  const byId = new Map(cards.map((c) => [c.id, c]));
  const n = cards.length;
  const reduced = () =>
    motionMode === "reduced" ||
    (typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current = timers.current.filter((t) => t !== id);
      fn();
    }, ms);
    timers.current.push(id);
  };

  /** Bring a card to the top: it lifts clear of the hand first, then tucks in. */
  const toTop = (id: string, rotateDirection?: 1 | -1) => {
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
    scheduleTimer(() => setOrder(applyOrder), 210);
    scheduleTimer(() => setLifting(null), 500);
  };

  const deal = (dir: 1 | -1) => {
    if (n < 2) return;
    const targetId = dir === 1 ? order[1] : order[n - 1];
    if (targetId) toTop(targetId, dir);
  };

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

  return (
    <section
      className={`fd ${className}`}
      data-motion={motionMode}
      data-open={open || undefined}
      aria-label={label}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch" && !activeExpandedId) setOpen(true);
      }}
      onPointerLeave={() => {
        setOpen(false);
        setOver(null);
      }}
      onFocus={() => {
        if (!activeExpandedId) setOpen(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
      onKeyDown={onKey}
    >
      <div
        className="fd__hand"
        onPointerDown={(e) => {
          didSwipe.current = false;
          swipe.current = { x: e.clientX, t: e.timeStamp };
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 40 && e.timeStamp - s.t < 600) {
            didSwipe.current = true;
            deal(dx < 0 ? 1 : -1);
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
          const top = i === 0;
          const isHiddenExpanded = top && activeExpandedId === c.id;
          const style = {
            ["--i" as string]: i,
            ["--f" as string]: f,
            ["--r" as string]: `${(i % 2 ? -1 : 1) * i * 1.6}deg`,
            ["--tint" as string]: c.tint,
            ["--fd-ink" as string]: c.ink ?? "var(--color-text-primary)",
            zIndex: lift ? 100 : n - i,
            opacity: isHiddenExpanded ? 0 : 1,
          } as CSSProperties;

          const sharedLayoutId =
            layoutIdPrefix && top ? `${layoutIdPrefix}-${c.id}` : undefined;

          return (
            <motion.button
              key={c.id}
              type="button"
              layoutId={sharedLayoutId}
              className="fd__card"
              data-top={top || undefined}
              data-over={over === c.id || undefined}
              data-lift={lift || undefined}
              style={style}
              onPointerEnter={() => setOver(c.id)}
              onPointerLeave={() => setOver((o) => (o === c.id ? null : o))}
              onClick={() => handleCardClick(c.id)}
              aria-current={top || undefined}
              aria-label={
                top
                  ? `${c.title}, ${c.meta}. On top. Click to open details.`
                  : `Bring ${c.title} to the top`
              }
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
          );
        })}
      </div>

      <div className="fd__ctl">
        <button
          type="button"
          onClick={() => deal(-1)}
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
        <button type="button" onClick={() => deal(1)} aria-label="Next card">
          →
        </button>
      </div>
    </section>
  );
}

export default FanDeckCard;
