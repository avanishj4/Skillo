import type { PortfolioAttachmentMeta } from "./types";

/**
 * Portfolio validation and IndexedDB binary attachment storage.
 * Keeps large PDF/DOCX/PNG files out of localStorage's ~5 MB quota
 * while giving instant client-side downloads and friendly validation errors.
 */

export const ALLOWED_PORTFOLIO_EXTENSIONS = [".pdf", ".docx", ".png"] as const;

export const ALLOWED_PORTFOLIO_MIMES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
] as const;

/** 2 MB per-file limit so attachments save quickly in browser IndexedDB. */
export const MAX_PORTFOLIO_FILE_BYTES = 2 * 1024 * 1024;

const DB_NAME = "skillo_portfolio_files_v1";
const STORE_NAME = "attachments";

// Fallback in-memory blob map for SSR or test environments without IndexedDB.
const memoryBlobs = new Map<string, Blob>();

/**
 * Validates that a GitHub repository URL uses HTTPS and includes both owner and repository segments.
 */
export function validateGitHubRepoUrl(
  rawUrl: string
): { valid: true; normalized: string } | { valid: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: "Enter a GitHub repository link." };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: "Use a full link like https://github.com/name/repo.",
    };
  }
  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      error: "GitHub links must start with https://.",
    };
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") {
    return {
      valid: false,
      error: "Link must point to github.com.",
    };
  }
  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length < 2) {
    return {
      valid: false,
      error: "Include both owner and repo, like github.com/name/repo.",
    };
  }
  const normalized = `https://github.com/${segments[0]}/${segments[1]}`;
  return { valid: true, normalized };
}

/**
 * Validates file type (PDF, DOCX, PNG) and max size (2 MB) before saving to IndexedDB.
 */
export function validatePortfolioFile(file: {
  name: string;
  type: string;
  size: number;
}): { valid: true } | { valid: false; error: string } {
  const lowerName = file.name.toLowerCase().trim();
  const hasAllowedExt = ALLOWED_PORTFOLIO_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const hasAllowedMime =
    !file.type ||
    ALLOWED_PORTFOLIO_MIMES.includes(
      file.type as (typeof ALLOWED_PORTFOLIO_MIMES)[number]
    );

  if (!hasAllowedExt || !hasAllowedMime) {
    return {
      valid: false,
      error: "Only PDF, DOCX, or PNG files are allowed.",
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: "This file appears to be empty.",
    };
  }
  if (file.size > MAX_PORTFOLIO_FILE_BYTES) {
    return {
      valid: false,
      error: "File is larger than 2 MB. Upload a smaller copy.",
    };
  }
  return { valid: true };
}

function openFileDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof window.indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Persists a validated attachment blob in browser IndexedDB (or memory fallback in tests).
 */
export async function savePortfolioFileBlob(
  id: string,
  file: Blob
): Promise<void> {
  memoryBlobs.set(id, file);
  const db = await openFileDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(file, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Loads an attachment blob by ID for preview or download.
 */
export async function loadPortfolioFileBlob(id: string): Promise<Blob | null> {
  const cached = memoryBlobs.get(id);
  if (cached) return cached;
  const db = await openFileDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Removes an attachment blob when the user deletes a file or portfolio card.
 */
export async function deletePortfolioFileBlob(id: string): Promise<void> {
  memoryBlobs.delete(id);
  const db = await openFileDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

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
