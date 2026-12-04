"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  AlertCircle,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AppModal } from "@/components/ui/modal";
import {
  deletePortfolioFileBlob,
  loadPortfolioFileBlob,
  savePortfolioFileBlob,
  validateGitHubRepoUrl,
  validatePortfolioFile,
} from "@/lib/portfolio-files";
import { safeExternalUrl, handleTabListKeyDown } from "@/lib/utils";
import type {
  PortfolioAttachmentMeta,
  PortfolioHackathonItem,
  PortfolioProjectItem,
  PortfolioProjectStatus,
  PortfolioStore,
} from "@/lib/types";

interface PortfolioViewProps {
  portfolio: PortfolioStore;
  onAddProject: (item: PortfolioProjectItem) => void;
  onUpdateProject: (item: PortfolioProjectItem) => void;
  onDeleteProject: (id: string) => void;
  onAddHackathon: (item: PortfolioHackathonItem) => void;
  onUpdateHackathon: (item: PortfolioHackathonItem) => void;
  onDeleteHackathon: (id: string) => void;
  prefillProject?: {
    title: string;
    summary: string;
    sourceWeekNumber?: number;
  } | null;
  onClearPrefill?: () => void;
}

const STATUS_LABELS: Record<PortfolioProjectStatus, string> = {
  in_progress: "In progress",
  completed: "Completed",
  shipped: "Shipped",
};

/**
 * Triggers a client-side file download from an IndexedDB Blob without leaving the page.
 */
export async function downloadPortfolioAttachment(
  att: PortfolioAttachmentMeta
): Promise<boolean> {
  const blob = await loadPortfolioFileBlob(att.id);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = att.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/**
 * Portfolio workspace inside My Progress with Projects and Hackathons tabs,
 * progressive disclosure (<= 3 primary fields + "More details"), GitHub validation,
 * and IndexedDB-backed PDF/DOCX/PNG attachments.
 */
export function PortfolioView({
  portfolio,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onAddHackathon,
  onUpdateHackathon,
  onDeleteHackathon,
  prefillProject,
  onClearPrefill,
}: PortfolioViewProps) {
  const [subTab, setSubTab] = useState<"projects" | "hackathons">("projects");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalKind, setModalKind] = useState<"project" | "hackathon">("project");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);

  // Shared / Project fields
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [status, setStatus] = useState<PortfolioProjectStatus>("completed");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [repoUrl, setRepoUrl] = useState("");
  const [tagsText, setTagsText] = useState("");
  // Hackathon-specific fields
  const [roleOrResult, setRoleOrResult] = useState("");
  const [projectBuilt, setProjectBuilt] = useState("");

  const [attachments, setAttachments] = useState<PortfolioAttachmentMeta[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const repoHelpId = useId();
  const fileHelpId = useId();

  useEffect(() => {
    if (!prefillProject) return;
    setSubTab("projects");
    setModalKind("project");
    setEditingId(null);
    setTitle(prefillProject.title);
    setSummary(prefillProject.summary);
    setStatus("completed");
    setDate(new Date().toISOString().slice(0, 10));
    setRepoUrl("");
    setTagsText("");
    setAttachments([]);
    setMoreOpen(true);
    setFormError(null);
    setModalOpen(true);
    onClearPrefill?.();
  }, [prefillProject, onClearPrefill]);

  function openNewModal(kind: "project" | "hackathon") {
    setModalKind(kind);
    setEditingId(null);
    setTitle("");
    setSummary("");
    setStatus("completed");
    setDate(new Date().toISOString().slice(0, 10));
    setRepoUrl("");
    setTagsText("");
    setRoleOrResult("");
    setProjectBuilt("");
    setAttachments([]);
    setMoreOpen(false);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditProject(item: PortfolioProjectItem) {
    setModalKind("project");
    setEditingId(item.id);
    setTitle(item.title);
    setSummary(item.summary);
    setStatus(item.status);
    setDate(item.date);
    setRepoUrl(item.repoUrl ?? "");
    setTagsText(item.tags.join(", "));
    setAttachments(item.attachments);
    setMoreOpen(
      Boolean(item.repoUrl || item.tags.length > 0 || item.attachments.length > 0)
    );
    setFormError(null);
    setModalOpen(true);
  }

  function openEditHackathon(item: PortfolioHackathonItem) {
    setModalKind("hackathon");
    setEditingId(item.id);
    setTitle(item.name);
    setDate(item.date);
    setRoleOrResult(item.roleOrResult);
    setProjectBuilt(item.projectBuilt ?? "");
    setRepoUrl(item.repoUrl ?? "");
    setAttachments(item.attachments);
    setMoreOpen(
      Boolean(item.projectBuilt || item.repoUrl || item.attachments.length > 0)
    );
    setFormError(null);
    setModalOpen(true);
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setFormError(null);
    const added: PortfolioAttachmentMeta[] = [];
    for (const file of files) {
      const check = validatePortfolioFile({
        name: file.name,
        type: file.type,
        size: file.size,
      });
      if (!check.valid) {
        setFormError(check.error);
        return;
      }
      const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await savePortfolioFileBlob(id, file);
      added.push({
        id,
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        addedAt: new Date().toISOString(),
      });
    }
    setAttachments((prev) => [...prev, ...added]);
  }

  function removePendingAttachment(attId: string) {
    setAttachments((prev) => prev.filter((a) => a.id !== attId));
    void deletePortfolioFileBlob(attId);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError(
        modalKind === "project"
          ? "Enter a project title."
          : "Enter a hackathon name."
      );
      return;
    }

    let normalizedRepo: string | undefined;
    if (repoUrl.trim()) {
      const repoCheck = validateGitHubRepoUrl(repoUrl);
      if (!repoCheck.valid) {
        setFormError(repoCheck.error);
        return;
      }
      normalizedRepo = repoCheck.normalized;
    }

    if (modalKind === "project") {
      const trimmedSummary = summary.trim();
      if (!trimmedSummary) {
        setFormError("Add a short one-line summary.");
        return;
      }
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const item: PortfolioProjectItem = {
        id: editingId ?? `proj-${Date.now()}`,
        title: trimmedTitle,
        summary: trimmedSummary,
        status,
        repoUrl: normalizedRepo,
        tags,
        date: date || new Date().toISOString().slice(0, 10),
        attachments,
        createdAt: new Date().toISOString(),
      };
      if (editingId) {
        onUpdateProject(item);
      } else {
        onAddProject(item);
      }
    } else {
      const trimmedRole = roleOrResult.trim() || "Participant";
      const item: PortfolioHackathonItem = {
        id: editingId ?? `hack-${Date.now()}`,
        name: trimmedTitle,
        date: date || new Date().toISOString().slice(0, 10),
        roleOrResult: trimmedRole,
        projectBuilt: projectBuilt.trim() || undefined,
        repoUrl: normalizedRepo,
        attachments,
        createdAt: new Date().toISOString(),
      };
      if (editingId) {
        onUpdateHackathon(item);
      } else {
        onAddHackathon(item);
      }
    }

    setModalOpen(false);
  }

  async function handleDownload(att: PortfolioAttachmentMeta) {
    const ok = await downloadPortfolioAttachment(att);
    if (!ok) {
      setDownloadNotice(`Could not load "${att.name}" from browser storage.`);
      window.setTimeout(() => setDownloadNotice(null), 3000);
    }
  }

  return (
    <div className="space-y-6">
      {/* Segmented control: Projects | Hackathons + Add button */}
      <div className="rounded-3xl bg-bg-surface p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Portfolio sections"
          className="relative grid grid-cols-2 w-full sm:w-[280px] rounded-2xl bg-slate-soft p-1"
        >
          <div
            aria-hidden="true"
            className="nav-pill-track pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-teal"
            style={{
              transform:
                subTab === "projects" ? "translateX(0%)" : "translateX(100%)",
            }}
          />
          {(
            [
              { id: "projects", label: `Projects (${portfolio.projects.length})` },
              {
                id: "hackathons",
                label: `Hackathons (${portfolio.hackathons.length})`,
              },
            ] as const
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => setSubTab(tab.id)}
                onKeyDown={(e) =>
                  handleTabListKeyDown(
                    e,
                    ["projects", "hackathons"] as const,
                    subTab,
                    setSubTab
                  )
                }
                className={`relative z-10 min-h-[44px] px-3 rounded-xl text-sm font-semibold transition-colors duration-[var(--duration-tab)] ${
                  active
                    ? "text-white"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {(subTab === "projects"
          ? portfolio.projects.length > 0
          : portfolio.hackathons.length > 0) && (
          <button
            type="button"
            onClick={() =>
              openNewModal(subTab === "projects" ? "project" : "hackathon")
            }
            className="btn-primary-hover min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>
              {subTab === "projects" ? "Add project" : "Add hackathon"}
            </span>
          </button>
        )}
      </div>

      {downloadNotice && (
        <div
          role="status"
          className="rounded-2xl bg-warning-bg px-4 py-3 text-sm font-medium text-warning-ink"
        >
          {downloadNotice}
        </div>
      )}

      {/* Projects Tab */}
      {subTab === "projects" &&
        (portfolio.projects.length === 0 ? (
          <div className="rounded-3xl bg-periwinkle-soft p-8 sm:p-10 text-center space-y-4">
            <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary">
              No projects saved yet
            </h2>
            <p className="text-[17px] text-text-secondary max-w-[44ch] mx-auto">
              Save finished Skillo projects or add anything you built on your own.
            </p>
            <button
              type="button"
              onClick={() => openNewModal("project")}
              className="btn-primary-hover min-h-[48px] px-6 py-2.5 rounded-xl text-base font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>Add project</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {portfolio.projects.map((proj) => (
              <article
                key={proj.id}
                className="rounded-3xl bg-bg-surface p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            proj.status === "shipped" ||
                            proj.status === "completed"
                              ? "deep-green-soft"
                              : "periwinkle-soft"
                          }
                          size="sm"
                        >
                          {STATUS_LABELS[proj.status]}
                        </Badge>
                        <span className="text-xs font-medium text-text-muted tabular-nums">
                          {proj.date}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-text-primary leading-snug">
                        {proj.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditProject(proj)}
                        aria-label={`Edit ${proj.title}`}
                        className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-soft text-text-secondary hover:bg-periwinkle-soft hover:text-text-primary inline-flex items-center justify-center"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        aria-label={`Delete ${proj.title}`}
                        className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-soft text-text-secondary hover:bg-urgent-bg hover:text-urgent-ink inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="text-[16px] text-text-secondary leading-relaxed">
                    {proj.summary}
                  </p>

                  {proj.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {proj.tags.map((tag) => (
                        <Badge key={tag} tone="slate-soft" size="sm">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {(proj.repoUrl || proj.attachments.length > 0) && (
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    {safeExternalUrl(proj.repoUrl) && (
                      <a
                        href={safeExternalUrl(proj.repoUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-periwinkle-soft text-sm font-semibold text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5"
                      >
                        <span>GitHub repo</span>
                        <ExternalLink className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
                      </a>
                    )}
                    {proj.attachments.map((att) => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => void handleDownload(att)}
                        className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-teal-soft text-sm font-semibold text-text-primary hover:bg-aqua-soft inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
                        <span className="truncate max-w-[160px]">{att.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        ))}

      {/* Hackathons Tab */}
      {subTab === "hackathons" &&
        (portfolio.hackathons.length === 0 ? (
          <div className="rounded-3xl bg-aqua-soft p-8 sm:p-10 text-center space-y-4">
            <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary">
              No hackathons added yet
            </h2>
            <p className="text-[17px] text-text-secondary max-w-[44ch] mx-auto">
              Log hackathons you joined with your project link and certificates.
            </p>
            <button
              type="button"
              onClick={() => openNewModal("hackathon")}
              className="btn-primary-hover min-h-[48px] px-6 py-2.5 rounded-xl text-base font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>Add hackathon</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {portfolio.hackathons.map((hack) => (
              <article
                key={hack.id}
                className="rounded-3xl bg-bg-surface p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="aqua-soft" size="sm">
                          {hack.roleOrResult}
                        </Badge>
                        <span className="text-xs font-medium text-text-muted tabular-nums">
                          {hack.date}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-text-primary leading-snug">
                        {hack.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditHackathon(hack)}
                        aria-label={`Edit ${hack.name}`}
                        className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-soft text-text-secondary hover:bg-periwinkle-soft hover:text-text-primary inline-flex items-center justify-center"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHackathon(hack.id)}
                        aria-label={`Delete ${hack.name}`}
                        className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-soft text-text-secondary hover:bg-urgent-bg hover:text-urgent-ink inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {hack.projectBuilt && (
                    <p className="text-[16px] text-text-secondary">
                      Built: <strong className="text-text-primary">{hack.projectBuilt}</strong>
                    </p>
                  )}
                </div>

                {(hack.repoUrl || hack.attachments.length > 0) && (
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    {safeExternalUrl(hack.repoUrl) && (
                      <a
                        href={safeExternalUrl(hack.repoUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-periwinkle-soft text-sm font-semibold text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5"
                      >
                        <span>GitHub repo</span>
                        <ExternalLink className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
                      </a>
                    )}
                    {hack.attachments.map((att) => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => void handleDownload(att)}
                        className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-teal-soft text-sm font-semibold text-text-primary hover:bg-aqua-soft inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
                        <span className="truncate max-w-[160px]">{att.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        ))}

      {/* Add / Edit Modal (<= 3 primary fields visible by default + More details) */}
      <AnimatePresence>
        {modalOpen && (
          <AppModal
            title={
              modalKind === "project"
                ? editingId
                  ? "Edit project"
                  : "Add project"
                : editingId
                  ? "Edit hackathon"
                  : "Add hackathon"
            }
            headerTone={modalKind === "project" ? "periwinkle-soft" : "aqua-soft"}
            size="md"
            onClose={() => setModalOpen(false)}
            footer={
              <>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="portfolio-item-form"
                  className="btn-primary-hover min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
                >
                  {modalKind === "project" ? "Save project" : "Save hackathon"}
                </button>
              </>
            }
          >
            <form
              id="portfolio-item-form"
              onSubmit={handleSave}
              className="space-y-4"
            >
              {modalKind === "project" ? (
                <>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-semibold text-text-primary">
                      Project title
                    </span>
                    <input
                      type="text"
                      maxLength={120}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Attendance Tracker CLI"
                      className="w-full min-h-[48px] px-4 rounded-xl bg-slate-soft text-base text-text-primary focus:bg-periwinkle-soft"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-semibold text-text-primary">
                      One-line summary
                    </span>
                    <input
                      type="text"
                      maxLength={400}
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="What it does and what you built"
                      className="w-full min-h-[48px] px-4 rounded-xl bg-slate-soft text-base text-text-primary focus:bg-periwinkle-soft"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-semibold text-text-primary">
                      Status
                    </span>
                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as PortfolioProjectStatus)
                      }
                      className="w-full min-h-[48px] px-4 rounded-xl bg-slate-soft text-base text-text-primary focus:bg-periwinkle-soft"
                    >
                      <option value="in_progress">In progress</option>
                      <option value="completed">Completed</option>
                      <option value="shipped">Shipped</option>
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-semibold text-text-primary">
                      Hackathon name
                    </span>
                    <input
                      type="text"
                      maxLength={120}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Smart India Hackathon"
                      className="w-full min-h-[48px] px-4 rounded-xl bg-slate-soft text-base text-text-primary focus:bg-periwinkle-soft"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-semibold text-text-primary">
                      Date
                    </span>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-slate-soft text-base text-text-primary focus:bg-periwinkle-soft"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-semibold text-text-primary">
                      Role or result
                    </span>
                    <input
                      type="text"
                      maxLength={120}
                      value={roleOrResult}
                      onChange={(e) => setRoleOrResult(e.target.value)}
                      placeholder="e.g. Backend lead · Finalist"
                      className="w-full min-h-[48px] px-4 rounded-xl bg-slate-soft text-base text-text-primary focus:bg-periwinkle-soft"
                    />
                  </label>
                </>
              )}

              {/* Progressive disclosure toggle for optional metadata & attachments */}
              <button
                type="button"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((prev) => !prev)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-periwinkle-soft text-sm font-semibold text-text-primary hover:bg-periwinkle inline-flex items-center gap-2"
              >
                <span>More details</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-[var(--duration-fast)] ${
                    moreOpen ? "rotate-180" : "rotate-0"
                  }`}
                  aria-hidden="true"
                />
              </button>

              {moreOpen && (
                <div className="rounded-2xl bg-slate-soft p-4 space-y-4">
                  {modalKind === "hackathon" && (
                    <label className="block space-y-1.5">
                      <span className="text-sm font-semibold text-text-primary">
                        Project built
                      </span>
                      <input
                        type="text"
                        value={projectBuilt}
                        onChange={(e) => setProjectBuilt(e.target.value)}
                        placeholder="Name of your hackathon build"
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-bg-surface text-base text-text-primary"
                      />
                    </label>
                  )}

                  {modalKind === "project" && (
                    <>
                      <label className="block space-y-1.5">
                        <span className="text-sm font-semibold text-text-primary">
                          Tech tags
                        </span>
                        <input
                          type="text"
                          maxLength={200}
                          value={tagsText}
                          onChange={(e) => setTagsText(e.target.value)}
                          placeholder="e.g. C++, Python, React"
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-bg-surface text-base text-text-primary"
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <span className="text-sm font-semibold text-text-primary">
                          Date
                        </span>
                        <input
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-bg-surface text-base text-text-primary"
                        />
                      </label>
                    </>
                  )}

                  <label className="block space-y-1.5">
                    <span className="text-sm font-semibold text-text-primary">
                      GitHub repo link
                    </span>
                    <input
                      type="url"
                      maxLength={300}
                      value={repoUrl}
                      aria-describedby={repoHelpId}
                      onChange={(e) => {
                        setRepoUrl(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="https://github.com/username/repo"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-bg-surface text-base text-text-primary"
                    />
                    <span
                      id={repoHelpId}
                      className="block text-xs font-medium text-text-muted"
                    >
                      Optional public GitHub URL for quick sharing.
                    </span>
                  </label>

                  <div className="space-y-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,.png,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png"
                      onChange={(e) => void handleFileSelect(e)}
                      className="sr-only"
                      aria-label="Upload portfolio document"
                    />
                    <button
                      type="button"
                      aria-describedby={fileHelpId}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-bg-surface text-sm font-semibold text-text-primary hover:bg-periwinkle-soft inline-flex items-center justify-center gap-2"
                    >
                      <Upload className="w-4 h-4 text-teal" aria-hidden="true" />
                      <span>Attach report, certificate, or slides</span>
                    </button>
                    <p
                      id={fileHelpId}
                      className="text-xs font-medium text-text-muted"
                    >
                      PDF, DOCX, or PNG up to 2 MB each.
                    </p>

                    {attachments.length > 0 && (
                      <ul className="space-y-1.5">
                        {attachments.map((att) => (
                          <li
                            key={att.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-bg-surface px-3 py-2 text-sm"
                          >
                            <span className="inline-flex items-center gap-2 min-w-0 truncate">
                              <FileText
                                className="w-4 h-4 text-teal shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">{att.name}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => removePendingAttachment(att.id)}
                              aria-label={`Remove ${att.name}`}
                              className="min-w-[32px] min-h-[32px] rounded-lg hover:bg-urgent-bg text-text-muted hover:text-urgent-ink inline-flex items-center justify-center"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl bg-urgent-bg p-3.5 flex items-center gap-2 text-sm font-medium text-urgent-ink"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}
            </form>
          </AppModal>
        )}
      </AnimatePresence>
    </div>
  );
}
