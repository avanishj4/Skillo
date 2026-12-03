"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import {
  Check,
  Clock,
  ExternalLink,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { ModalPortal } from "@/components/ModalPortal";
import { Badge } from "@/components/ui/badge";
import { Indicator } from "@/components/ui/indicator";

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
  onComplete: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function DeckDetailModal({
  data,
  layoutIdPrefix,
  onClose,
  onToggleItem,
  onComplete,
}: DeckDetailModalProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [onClose]);

  const doneCount = data.checklist.filter((c) => c.done).length;
  const totalCount = data.checklist.length;

  return (
    <ModalPortal>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="deck-detail-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          ref={panelRef}
          layoutId={layoutIdPrefix ? `${layoutIdPrefix}-${data.id}` : undefined}
          initial={layoutIdPrefix ? undefined : { opacity: 0, scale: 0.95, y: 12 }}
          animate={layoutIdPrefix ? undefined : { opacity: 1, scale: 1, y: 0 }}
          exit={layoutIdPrefix ? undefined : { opacity: 0, scale: 0.95, y: 12 }}
          transition={{ type: "spring", duration: 0.42, bounce: 0.14 }}
          className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div
            className={`px-6 sm:px-7 py-5 ${data.headerBg} flex items-start justify-between gap-4 shrink-0`}
          >
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={data.badgeTone} size="sm">
                  {data.badgeLabel}
                </Badge>
                <Indicator
                  kind="progress"
                  tone={data.isCompleted ? "deep-green-soft" : "slate-soft"}
                  label={
                    data.isCompleted
                      ? "Completed"
                      : `${doneCount} of ${totalCount} done`
                  }
                  size="sm"
                />
                <Indicator
                  kind="status"
                  tone="slate-soft"
                  label={data.estimatedTime}
                  size="sm"
                  icon={<Clock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />}
                />
              </div>

              <h2
                id="deck-detail-title"
                className="text-xl sm:text-2xl font-bold text-text-primary leading-snug"
              >
                {data.title}
              </h2>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-bg-surface flex items-center justify-center text-text-primary hover:bg-periwinkle shrink-0"
            >
              <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="p-6 sm:p-7 space-y-6 overflow-y-auto flex-1">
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

              {data.checklist.length === 0 ? (
                <p className="text-[16px] text-text-secondary rounded-2xl bg-slate-soft p-4">
                  No tasks scheduled here right now.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {data.checklist.map((item) => (
                    <li key={`${item.section}-${item.id}`}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.done}
                        onClick={() => onToggleItem(item.section, item.id)}
                        className={`w-full min-h-[48px] px-4 py-3 rounded-2xl text-left flex items-center gap-3 transition-colors duration-[var(--duration-fast)] ${
                          item.done
                            ? "bg-deep-green-soft text-text-secondary"
                            : "bg-slate-soft hover:bg-periwinkle-soft text-text-primary"
                        }`}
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
                    </li>
                  ))}
                </ul>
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
                  {data.resources.map((res) => (
                    <a
                      key={`${res.label}-${res.url}`}
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-soft text-sm font-semibold text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5"
                    >
                      <span>{res.label}</span>
                      <ExternalLink className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Footer Actions */}
          <div className="px-6 sm:px-7 py-4 bg-periwinkle-soft flex flex-wrap items-center gap-3 shrink-0">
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
          </div>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
}
