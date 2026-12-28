import type { ExpectedUrlType, RubricScoreInput, RubricWeights, SubmissionStatus } from "@/types/lms";

export interface UrlValidationResult {
  valid: boolean;
  error?: string;
}

const DOMAIN_RULES: Record<
  ExpectedUrlType,
  { hosts: string[]; label: string; example: string }
> = {
  code_snippet: {
    hosts: [
      "gist.github.com",
      "github.com",
      "codesandbox.io",
      "stackblitz.com",
      "replit.com",
      "codepen.io",
      "pastebin.com",
    ],
    label: "Snippet Kode (GitHub Gist, GitHub, StackBlitz, CodeSandbox, Replit)",
    example: "https://gist.github.com/username/oop-class-snippet",
  },
  diagram: {
    hosts: [
      "app.diagrams.net",
      "diagrams.net",
      "draw.io",
      "lucid.app",
      "lucidchart.com",
      "drive.google.com",
    ],
    label: "Diagram UML/ERD (Draw.io / diagrams.net atau Lucidchart)",
    example: "https://app.diagrams.net/#G1YourDiagramId",
  },
  github: {
    hosts: ["github.com"],
    label: "Repository GitHub",
    example: "https://github.com/organisasi/nama-repo",
  },
  board: {
    hosts: ["trello.com", "atlassian.net", "jira.com"],
    label: "Papan Tugas (Trello atau Jira)",
    example: "https://trello.com/b/AbCdEf12/sprint-board",
  },
};

export function getUrlRuleInfo(type: ExpectedUrlType) {
  return DOMAIN_RULES[type];
}

export function validateExternalUrl(
  rawUrl: string,
  expectedType: ExpectedUrlType
): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: "URL tugas wajib diisi." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: "Format URL tidak valid. Pastikan diawali dengan https://",
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      valid: false,
      error: "Protokol URL harus menggunakan https:// atau http://",
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  const rule = DOMAIN_RULES[expectedType];

  const hostMatches = rule.hosts.some(
    (allowed) => hostname === allowed || hostname.endsWith(`.${allowed}`)
  );

  if (!hostMatches) {
    return {
      valid: false,
      error: `Domain "${hostname}" tidak sesuai untuk tahap ini. Gunakan ${rule.label}. Contoh: ${rule.example}`,
    };
  }

  if (expectedType === "github") {
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (segments.length < 2) {
      return {
        valid: false,
        error:
          "URL GitHub harus mengarah ke repository spesifik (contoh: https://github.com/username/nama-repo).",
      };
    }
  }

  return { valid: true };
}

export function validateSecondaryUrl(
  rawUrl: string,
  expectedType: ExpectedUrlType
): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: "Format URL pendukung tidak valid (gunakan https://).",
    };
  }

  if (expectedType === "github" && !parsed.hostname.toLowerCase().includes("github.com")) {
    return {
      valid: false,
      error: "URL branch / commit pendukung harus berasal dari github.com.",
    };
  }

  return { valid: true };
}

export const DEFAULT_RUBRIC_WEIGHTS: RubricWeights = {
  concept: 25,
  design: 25,
  implementation: 30,
  collaboration: 20,
};

export function calculateRubricFinalScore(
  scores: RubricScoreInput,
  weights: RubricWeights = DEFAULT_RUBRIC_WEIGHTS
): number {
  const totalWeight =
    weights.concept +
    weights.design +
    weights.implementation +
    weights.collaboration;

  if (totalWeight <= 0) return 0;

  const weighted =
    scores.concept_score * weights.concept +
    scores.design_score * weights.design +
    scores.implementation_score * weights.implementation +
    scores.collaboration_score * weights.collaboration;

  return Math.round((weighted / totalWeight) * 100) / 100;
}

export function determineStatusFromScore(finalScore: number): SubmissionStatus {
  return finalScore >= 75 ? "lulus" : "perlu_revisi";
}

export const STATUS_META: Record<
  SubmissionStatus,
  { label: string; badgeClass: string }
> = {
  belum_kumpul: {
    label: "Belum Kumpul",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
  },
  menunggu_review: {
    label: "Menunggu Review",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-300",
  },
  perlu_revisi: {
    label: "Perlu Revisi",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-300",
  },
  lulus: {
    label: "Lulus",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-300",
  },
};
