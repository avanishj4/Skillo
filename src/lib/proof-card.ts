import type { SkillRadar } from "@/lib/types";

export interface ProofCardParams {
  studentName: string;
  streamLabel: string;
  levelLabel: string;
  weekNumber: number;
  itemTitle: string;
  feedback: string;
  radarDelta: Partial<SkillRadar>;
  repoUrl?: string;
  verifiedDate: string;
}

const RADAR_LABELS: Record<keyof SkillRadar, string> = {
  logic: "Logic",
  mlFoundations: "ML Foundations",
  projects: "Projects",
  shipping: "Shipping",
  competition: "Competition",
};

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length >= maxLines) {
        const last = lines[maxLines - 1];
        lines[maxLines - 1] =
          last.length > maxChars - 1
            ? `${last.slice(0, maxChars - 1)}…`
            : `${last}…`;
        return lines;
      }
      current = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export function formatRadarDeltas(delta: Partial<SkillRadar>): string[] {
  const entries = (Object.keys(RADAR_LABELS) as (keyof SkillRadar)[])
    .map((key) => {
      const val = delta[key];
      if (typeof val !== "number" || val <= 0) return null;
      return `+${val} ${RADAR_LABELS[key]}`;
    })
    .filter((item): item is string => item !== null);

  return entries;
}

/**
 * Generates an 800x460 editorial SVG proof receipt using Skillo design tokens.
 */
export function buildProofCardSvg({
  studentName,
  streamLabel,
  levelLabel,
  weekNumber,
  itemTitle,
  feedback,
  radarDelta,
  repoUrl,
  verifiedDate,
}: ProofCardParams): string {
  const safeName = escapeXml(studentName.trim() || "Student");
  const safeStream = escapeXml(streamLabel.trim() || "General CS");
  const safeLevel = escapeXml(levelLabel.trim() || "Level 1 · Basics");
  const safeDate = escapeXml(verifiedDate.trim() || "Verified");

  const titleLines = wrapText(itemTitle || "Verified work", 44, 2);
  const feedbackLines = wrapText(feedback || "Verified submission.", 70, 3);
  const deltas = formatRadarDeltas(radarDelta);
  const cleanRepo = repoUrl?.trim();
  const displayRepo =
    cleanRepo && cleanRepo.length > 64
      ? `${cleanRepo.slice(0, 61)}…`
      : cleanRepo;

  const titleYStart = 132;
  const titleLineHeight = 36;
  const metaY = titleYStart + titleLines.length * titleLineHeight + 10;
  const feedbackYStart = metaY + 34;
  const feedbackLineHeight = 25;
  const deltaY = 334;

  const deltaPills = deltas
    .slice(0, 4)
    .map((label, idx) => {
      const pillWidth = Math.max(108, label.length * 8.4 + 28);
      // Calculate x offset dynamically based on previous pills
      const prevOffset = deltas
        .slice(0, idx)
        .reduce((acc, prev) => acc + Math.max(108, prev.length * 8.4 + 28) + 10, 0);
      const x = 44 + prevOffset;
      return `
  <g transform="translate(${x}, ${deltaY})">
    <rect width="${pillWidth}" height="32" rx="16" fill="#FFF3EB" stroke="#FDBA74" stroke-width="1" />
    <text x="${pillWidth / 2}" y="21" text-anchor="middle" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#9A3412">${escapeXml(label)}</text>
  </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="460" viewBox="0 0 800 460" role="img" aria-label="${escapeXml(
    `${itemTitle} — Skillo Verified Proof`
  )}">
  <rect x="0.5" y="0.5" width="799" height="459" rx="18" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="1" />
  <rect x="0" y="0" width="800" height="6" rx="3" fill="#C2410C" />

  <!-- Top bar: Skillo mark + Verified pill + Date -->
  <g transform="translate(44, 38)">
    <rect x="0" y="0" width="28" height="28" rx="8" fill="#C2410C" />
    <path d="M9 8h10v13l-5-3.2L9 21V8z" fill="#FFFFFF" />
    <text x="38" y="21" font-family="Plus Jakarta Sans, Inter, system-ui, -apple-system, sans-serif" font-size="20" font-weight="700" fill="#1A1A1A">Skillo</text>
  </g>

  <g transform="translate(44, 78)">
    <rect x="0" y="0" width="154" height="28" rx="14" fill="#DCFCE7" stroke="#86EFAC" stroke-width="1" />
    <circle cx="16" cy="14" r="4" fill="#166534" />
    <text x="27" y="19" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#166534">Verified · Week ${weekNumber}</text>
  </g>

  <text x="756" y="59" text-anchor="end" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="14" font-weight="500" fill="#52525B">${safeDate}</text>

  <!-- Main Title -->
  ${titleLines
    .map(
      (line, i) =>
        `<text x="44" y="${titleYStart + i * titleLineHeight}" font-family="Plus Jakarta Sans, Inter, system-ui, -apple-system, sans-serif" font-size="28" font-weight="700" fill="#1A1A1A">${escapeXml(
          line
        )}</text>`
    )
    .join("\n  ")}

  <!-- Student metadata -->
  <text x="44" y="${metaY}" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="15" font-weight="600" fill="#404040">${safeName} · ${safeStream} · ${safeLevel}</text>

  <!-- Verifier Feedback -->
  ${feedbackLines
    .map(
      (line, i) =>
        `<text x="44" y="${feedbackYStart + i * feedbackLineHeight}" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="16" font-weight="400" fill="#404040">${escapeXml(
          line
        )}</text>`
    )
    .join("\n  ")}

  <!-- Skill Radar Gains -->
  ${deltaPills}

  <!-- Footer divider + Repo URL -->
  <line x1="44" y1="392" x2="756" y2="392" stroke="#E4E4E7" stroke-width="1" />
  <text x="44" y="424" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="14" font-weight="500" fill="${
    displayRepo ? "#C2410C" : "#52525B"
  }">${
    displayRepo
      ? escapeXml(displayRepo)
      : "Verified proof of work · skillo.app"
  }</text>
  <text x="756" y="424" text-anchor="end" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="14" font-weight="500" fill="#52525B">Proof receipt</text>
</svg>`;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Renders an SVG proof card onto an offscreen canvas and downloads it as a PNG.
 * Falls back to an SVG download if canvas rendering or export fails.
 */
export async function downloadProofCardPng(
  svgString: string,
  filename: string
): Promise<void> {
  const pngFilename = filename.endsWith(".png") ? filename : `${filename}.png`;
  const svgFilename = filename.replace(/\.png$/i, "") + ".svg";
  const svgBlob = new Blob([svgString], {
    type: "image/svg+xml;charset=utf-8",
  });

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 920;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      triggerBlobDownload(svgBlob, svgFilename);
      return;
    }

    const svgUrl = URL.createObjectURL(svgBlob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("SVG image load failed"));
        image.src = svgUrl;
      });

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((blob) => resolve(blob), "image/png")
      );
      if (pngBlob) {
        triggerBlobDownload(pngBlob, pngFilename);
      } else {
        triggerBlobDownload(svgBlob, svgFilename);
      }
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  } catch {
    triggerBlobDownload(svgBlob, svgFilename);
  }
}
