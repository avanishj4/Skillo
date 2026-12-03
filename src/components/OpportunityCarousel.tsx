"use client";

import { memo, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Indicator } from "@/components/ui/indicator";
import {
  computeHackathonFit,
  formatDeadlineLabel,
  isExpiredOpportunity,
  isUrgentDeadline,
} from "@/lib/copy";
import { CARD_SPRING, prefersReducedMotion } from "@/lib/motion";
import type { MatchedOpportunity, OpportunityType, StudentProfile } from "@/lib/types";

interface OpportunityCarouselProps {
  items: MatchedOpportunity[];
  section: OpportunityType;
  profile: StudentProfile;
  pinnedId: string;
  onOpenDetail: (opp: MatchedOpportunity) => void;
}

export function getCircularOffset(index: number, activeIndex: number, length: number): number {
  if (length <= 1) return 0;
  let diff = index - activeIndex;
  if (length > 2) {
    if (diff > length / 2) diff -= length;
    if (diff < -length / 2) diff += length;
  }
  return diff;
}

export const OpportunityCarousel = memo(function OpportunityCarousel({
  items,
  section,
  profile,
  pinnedId,
  onOpenDetail,
}: OpportunityCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const swipeRef = useRef<{ x: number; t: number; moved: boolean } | null>(null);
  const didSwipeRef = useRef(false);
  const swipeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [section, items.length]);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check, { passive: true });
    return () => {
      window.removeEventListener("resize", check);
      if (swipeTimerRef.current !== null) {
        window.clearTimeout(swipeTimerRef.current);
      }
    };
  }, []);

  if (items.length === 0) {
    return (
      <div className="rounded-3xl bg-bg-surface p-8 text-center space-y-2">
        <p className="text-lg font-bold text-text-primary">
          No {section === "hackathon" ? "hackathons" : "internships"} here yet
        </p>
        <p className="text-[16px] text-text-secondary">
          {section === "internship"
            ? "Add an internship link or screenshot above to track prep hours and fit."
            : "Add an opportunity above or switch tabs to browse."}
        </p>
      </div>
    );
  }

  const count = items.length;
  const safeActive = ((activeIndex % count) + count) % count;
  const reduced = prefersReducedMotion();

  const stepBy = (delta: number) => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + delta + count) % count);
  };

  const handleCardInteraction = (idx: number, offset: number, opp: MatchedOpportunity) => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    if (offset === 0) {
      onOpenDetail(opp);
    } else {
      setActiveIndex(idx);
    }
  };

  return (
    <section
      aria-label={`${section === "hackathon" ? "Hackathons" : "Internships"} carousel`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          stepBy(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          stepBy(1);
        }
      }}
      className="space-y-6 focus-visible:outline-2 focus-visible:outline-teal focus-visible:outline-offset-4 rounded-3xl"
    >
      {/* 3D Perspective Stage */}
      <div
        className="relative h-[330px] sm:h-[350px] w-full overflow-hidden flex items-center justify-center select-none touch-pan-y"
        style={{ perspective: "1100px" }}
        onPointerDown={(e) => {
          didSwipeRef.current = false;
          swipeRef.current = { x: e.clientX, t: e.timeStamp, moved: false };
        }}
        onPointerMove={(e) => {
          const s = swipeRef.current;
          if (!s || s.moved) return;
          if (Math.abs(e.clientX - s.x) > 10) s.moved = true;
        }}
        onPointerUp={(e) => {
          const s = swipeRef.current;
          swipeRef.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 38 && e.timeStamp - s.t < 600) {
            didSwipeRef.current = true;
            stepBy(dx < 0 ? 1 : -1);
            if (swipeTimerRef.current !== null) {
              window.clearTimeout(swipeTimerRef.current);
            }
            swipeTimerRef.current = window.setTimeout(() => {
              didSwipeRef.current = false;
              swipeTimerRef.current = null;
            }, 120);
          } else if (s.moved) {
            didSwipeRef.current = true;
            swipeTimerRef.current = window.setTimeout(() => {
              didSwipeRef.current = false;
              swipeTimerRef.current = null;
            }, 80);
          }
        }}
        onPointerCancel={() => {
          swipeRef.current = null;
          didSwipeRef.current = false;
        }}
      >
        {items.map((opp, idx) => {
          const offset = getCircularOffset(idx, safeActive, count);
          const maxVisible = isMobile ? 1 : 2;
          if (Math.abs(offset) > maxVisible) return null;

          const isCenter = offset === 0;
          const oppType = opp.type ?? section;
          const expired = isExpiredOpportunity(opp);
          const urgent = !expired && isUrgentDeadline(opp);
          const fit = computeHackathonFit(opp, profile);
          const isPinned = opp.id === pinnedId;

          const xShift = isMobile
            ? offset * 210
            : offset === 0
              ? 0
              : Math.sign(offset) * (Math.abs(offset) === 1 ? 236 : 408);
          const scale =
            offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.85 : 0.72;
          const rotateY = reduced
            ? 0
            : offset === 0
              ? 0
              : Math.sign(offset) * (Math.abs(offset) === 1 ? -15 : -18);
          const opacity =
            offset === 0
              ? 1
              : Math.abs(offset) === 1
                ? isMobile
                  ? 0.72
                  : 0.78
                : 0.44;
          const zIndex = 30 - Math.abs(offset) * 10;

          const cardTone = isPinned
            ? "bg-aqua text-text-primary"
            : oppType === "internship"
              ? isCenter
                ? "bg-teal text-white"
                : "bg-teal-soft text-text-primary"
              : isCenter
                ? "bg-periwinkle text-text-primary"
                : "bg-periwinkle-soft text-text-primary";

          return (
            <motion.button
              key={opp.id}
              type="button"
              initial={false}
              animate={{
                x: xShift,
                scale,
                rotateY,
                opacity,
              }}
              transition={
                reduced
                  ? { duration: 0.14 }
                  : CARD_SPRING
              }
              style={{
                zIndex,
                transformStyle: "preserve-3d",
              }}
              onClick={() => handleCardInteraction(idx, offset, opp)}
              aria-current={isCenter ? "true" : undefined}
              aria-label={
                isCenter
                  ? `${opp.title} by ${opp.platform}. Click to view details.`
                  : `Focus ${opp.title}`
              }
              className={`absolute w-[min(320px,78vw)] sm:w-[360px] h-[288px] sm:h-[304px] rounded-3xl p-6 sm:p-7 text-left shadow-[var(--shadow-card)] flex flex-col justify-between cursor-pointer ${cardTone}`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-bold truncate ${
                      isCenter && oppType === "internship" && !isPinned
                        ? "text-white/90"
                        : "text-text-secondary"
                    }`}
                  >
                    {opp.platform}
                  </span>

                  <Indicator
                    kind="status"
                    tone={
                      isCenter && oppType === "internship" && !isPinned
                        ? "aqua"
                        : "slate-soft"
                    }
                    label={
                      oppType === "internship"
                        ? `${opp.readinessPct}% match`
                        : fit.label
                    }
                    size="sm"
                    className={
                      isCenter && oppType === "internship" && !isPinned
                        ? undefined
                        : "bg-bg-surface text-text-primary"
                    }
                  />
                </div>

                <h2 className="font-[family-name:var(--font-display-stack)] text-2xl sm:text-[1.65rem] font-bold leading-tight tracking-[-0.02em] line-clamp-3">
                  {opp.title}
                </h2>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <Badge
                  tone={urgent ? "urgent" : "slate-soft"}
                  size="sm"
                  className={
                    urgent
                      ? undefined
                      : isCenter && oppType === "internship" && !isPinned
                        ? "bg-deep-green text-white"
                        : "bg-bg-surface text-text-primary"
                  }
                >
                  {formatDeadlineLabel(opp)}
                </Badge>
                {opp.source === "cache" && (
                  <span className="text-[11px] font-semibold opacity-80">
                    Sample
                  </span>
                )}

                {isCenter && (
                  <span
                    className={`text-xs font-semibold ${
                      oppType === "internship" && !isPinned
                        ? "text-white/85"
                        : "text-text-secondary"
                    }`}
                  >
                    Tap for details
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Prev / Next Controls (like reference 2.mp4) */}
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => stepBy(-1)}
          disabled={count <= 1}
          aria-label="Previous opportunity"
          className="min-h-[44px] px-5 py-2 rounded-xl bg-bg-surface text-sm font-semibold text-text-primary hover:bg-periwinkle-soft shadow-[var(--shadow-card)] inline-flex items-center gap-1.5"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          <span>Prev</span>
        </button>

        <span
          aria-live="polite"
          className="text-sm font-semibold text-text-muted tabular-nums min-w-[72px] text-center"
        >
          {safeActive + 1} of {count}
        </span>

        <button
          type="button"
          onClick={() => stepBy(1)}
          disabled={count <= 1}
          aria-label="Next opportunity"
          className="min-h-[44px] px-5 py-2 rounded-xl bg-bg-surface text-sm font-semibold text-text-primary hover:bg-periwinkle-soft shadow-[var(--shadow-card)] inline-flex items-center gap-1.5"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
});

export default OpportunityCarousel;
