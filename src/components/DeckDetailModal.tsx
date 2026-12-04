"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Indicator } from "@/components/ui/indicator";
import { AppModal, type ModalHeaderTone } from "@/components/ui/modal";
import { MOTION_EASE_EXIT, prefersReducedMotion } from "@/lib/motion";
import { safeExternalUrl } from "@/lib/utils";

export interface DetailChecklistRow {
  id: string;
  section: "skill" | "project" | "hackathon";
  text: string;
  done: boolean;
  estMinutes?: number;
  tag?: string;
}

export interface DetailResourceLink {
  label: string;
  url: string;
}

export interface DeckDetailData {
  id: string;
  badgeLabel: string;
  badgeTone: "periwinkle" | "teal" | "aqua";
  headerBg: string;
  title: string;
  objective: string;
  checklist: DetailChecklistRow[];
  whatYouLearn: string[];
  estimatedTime: string;
  resources: DetailResourceLink[];
  isCompleted: boolean;
  readyForNextDay?: boolean;
  canMoveToTomorrow?: boolean;
  dayTransitionKey?: string;
  nextDayAction?: {
    label: string;
    loading?: boolean;
    onClick: () => void;
  };
  verifyAction?: {
    label: string;
    verified: boolean;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

interface DeckDetailModalProps {
  data: DeckDetailData;
  layoutIdPrefix?: string;
  onClose: () => void;
  onToggleItem: (
    section: "skill" | "project" | "hackathon",
    itemId: string
  ) => void;
  onMoveToTomorrow?: (
    section: "skill" | "project" | "hackathon",
    itemId: string
  ) => void;
  onComplete: () => void;
}

function mapHeaderTone(headerBg: string): ModalHeaderTone {
  if (headerBg.includes("teal")) return "teal-soft";
  if (headerBg.includes("aqua")) return "aqua-soft";
  if (headerBg.includes("deep-green")) return "deep-green-soft";
  if (headerBg.includes("slate")) return "slate-soft";
  return "periwinkle-soft";
}

export function DeckDetailModal({
  data,
  layoutIdPrefix,
  onClose,
  onToggleItem,
  onMoveToTomorrow,
  onComplete,
}: DeckDetailModalProps) {
  const doneCount = data.checklist.filter((c) => c.done).length;
  const totalCount = data.checklist.length;
  const reduced = prefersReducedMotion();

  const headerMeta = (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone={data.badgeTone} size="sm">
        {data.badgeLabel}
      </Badge>
      <Indicator
        kind="progress"
        tone={data.isCompleted ? "deep-green-soft" : "slate-soft"}
        label={data.isCompleted ? "Completed" : `${doneCount} of ${totalCount} done`}
        size="sm"
      />
      <Indicator
        kind="status"
        tone="slate-soft"
        label={data.estimatedTime}
        size="sm"
        icon={
          <Clock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
        }
      />
    </div>
  );

  const footer = (
    <>
      {data.secondaryAction && (
        <button
          type="button"
          onClick={data.secondaryAction.onClick}
          className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle inline-flex items-center gap-2"
        >
          <Users className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
          <span>{data.secondaryAction.label}</span>
        </button>
      )}

      {data.verifyAction && (
        <button
          type="button"
          onClick={data.verifyAction.onClick}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 ${
            data.verifyAction.verified
              ? "bg-deep-green-soft text-text-primary"
              : "bg-bg-surface text-text-primary hover:bg-periwinkle"
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
          <span>{data.verifyAction.label}</span>
        </button>
      )}

      {data.nextDayAction && (data.isCompleted || data.readyForNextDay) ? (
        <button
          type="button"
          disabled={data.nextDayAction.loading}
          onClick={data.nextDayAction.onClick}
          className="btn-primary-hover flex-1 min-h-[48px] px-6 py-2.5 rounded-xl text-[16px] font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
        >
          <span>
            {data.nextDayAction.loading
              ? "Preparing next day…"
              : data.nextDayAction.label}
          </span>
          <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          disabled={data.isCompleted || totalCount === 0}
          onClick={onComplete}
          className={`btn-primary-hover flex-1 min-h-[48px] px-6 py-2.5 rounded-xl text-[16px] font-semibold inline-flex items-center justify-center gap-2 ${
            data.isCompleted
              ? "bg-deep-green-soft text-text-primary"
              : "bg-teal text-white hover:bg-deep-green"
          }`}
        >
          <Check className="w-4 h-4" strokeWidth={2.25} aria-hidden="true" />
          <span>{data.isCompleted ? "Completed" : "Complete"}</span>
        </button>
      )}
    </>
  );

  return (
    <AppModal
      title={data.title}
      headerMeta={headerMeta}
      headerTone={mapHeaderTone(data.headerBg)}
      size="lg"
      layoutId={layoutIdPrefix ? `${layoutIdPrefix}-${data.id}` : undefined}
      closeLabel="Close details"
      onClose={onClose}
      footer={footer}
    >
      {/* Short objective */}
      <section className="space-y-1.5">
        <h3 className="text-sm font-bold text-text-muted">Objective</h3>
        <p className="text-[17px] text-text-secondary leading-relaxed">
          {data.objective}
        </p>
      </section>

      {/* Persisted Checklist */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-text-muted">Checklist</h3>
          <span className="text-sm font-semibold text-text-muted tabular-nums">
            {doneCount}/{totalCount}
          </span>
        </div>

        {data.nextDayAction?.loading ? (
          <div className="space-y-2.5" aria-busy="true">
            <div className="h-12 rounded-2xl bg-slate-soft animate-pulse" />
            <div className="h-12 rounded-2xl bg-slate-soft animate-pulse" />
          </div>
        ) : data.checklist.length === 0 ? (
          <p className="text-[16px] text-text-secondary rounded-2xl bg-slate-soft p-4">
            No tasks scheduled here right now.
          </p>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.ul
              key={data.dayTransitionKey ?? "checklist"}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: reduced ? 0.12 : 0.18 }}
              className="space-y-2.5"
            >
              {data.checklist.map((item) => (
                <motion.li
                  key={`${item.section}-${item.id}`}
                  initial={{ opacity: 1, x: 0 }}
                  exit={
                    reduced
                      ? { opacity: 0, transition: { duration: 0.12 } }
                      : {
                          opacity: 0,
                          x: 16,
                          transition: { duration: 0.18, ease: MOTION_EASE_EXIT },
                        }
                  }
                  className={`rounded-2xl flex items-center gap-2 pr-2 transition-colors duration-[var(--duration-fast)] ${
                    item.done
                      ? "bg-deep-green-soft text-text-secondary"
                      : "bg-slate-soft hover:bg-periwinkle-soft text-text-primary"
                  }`}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.done}
                    onClick={() => onToggleItem(item.section, item.id)}
                    className="flex-1 min-w-0 min-h-[48px] px-4 py-3 rounded-2xl text-left flex items-center gap-3"
                  >
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors duration-[var(--duration-fast)] ${
                        item.done ? "bg-deep-green text-white" : "bg-bg-surface"
                      }`}
                    >
                      {item.done && (
                        <Check className="w-3.5 h-3.5 check-pop" strokeWidth={2.5} />
                      )}
                    </span>
                    <span
                      className={`text-[16px] leading-snug flex-1 ${
                        item.done ? "line-through text-text-muted" : "text-text-primary"
                      }`}
                    >
                      {item.text}
                    </span>
                    {item.tag && (
                      <Badge tone="periwinkle-soft" size="sm">
                        {item.tag}
                      </Badge>
                    )}
                    {typeof item.estMinutes === "number" && (
                      <span className="text-sm font-medium text-text-muted tabular-nums shrink-0">
                        {item.estMinutes}m
                      </span>
                    )}
                  </button>

                  {!item.done && data.canMoveToTomorrow && onMoveToTomorrow && (
                    <button
                      type="button"
                      onClick={() => onMoveToTomorrow(item.section, item.id)}
                      title="Move to tomorrow"
                      className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold bg-bg-surface text-text-secondary hover:bg-periwinkle hover:text-text-primary inline-flex items-center gap-1 shrink-0"
                    >
                      <span>Tomorrow</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  )}
                </motion.li>
              ))}
            </motion.ul>
          </AnimatePresence>
        )}
      </section>

      {/* What you will learn */}
      {data.whatYouLearn.length > 0 && (
        <section className="rounded-2xl bg-periwinkle-soft p-5 space-y-2.5">
          <h3 className="text-sm font-bold text-text-primary">
            What you will learn
          </h3>
          <ul className="space-y-2 text-[16px] text-text-secondary list-disc pl-5 leading-relaxed">
            {data.whatYouLearn.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Resources & Links */}
      {data.resources.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-text-muted">
            Resources &amp; links
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.resources.map((res) => {
              const safeUrl = safeExternalUrl(res.url);
              if (!safeUrl) return null;
              return (
                <a
                  key={`${res.label}-${res.url}`}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-soft text-sm font-semibold text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5"
                >
                  <span>{res.label}</span>
                  <ExternalLink
                    className="w-4 h-4 text-teal"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </a>
              );
            })}
          </div>
        </section>
      )}
    </AppModal>
  );
}
