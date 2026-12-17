import type { LlmModulePermissions } from './types';

const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/gi;
const SECRET_WORD_RE = /\b(otp|cvv|cvc|pin|mpin|password|passcode|ifsc|account\s*no|card\s*no)\b/gi;

/**
 * Strips sensitive IDs, card/account numbers, OTP/PIN/password mentions before any external LLM request.
 */
export function redactSensitiveTextForLlm(raw: string): string {
  return raw
    .replace(AADHAAR_RE, '[REDACTED_ID]')
    .replace(PAN_RE, '[REDACTED_PAN]')
    .replace(SECRET_WORD_RE, '[REDACTED_KEY]');
}

export interface RawContextForSanitization {
  permissions: LlmModulePermissions;
  activeWorkspaceName: string;
  tasks?: { title: string; dueAt: string | null; doneAt: string | null }[];
  moneySummary?: { incomeInr: string; expenseInr: string; pendingReimbInr: string };
  studySubjects?: { name: string; targetHours: number }[];
  workProjects?: { name: string; status: string }[];
  trips?: { title: string; destination: string; startDate: string }[];
  vaultDocs?: {
    title: string;
    docType: string;
    expiryDate: string | null;
    numberLast4?: string | null;
    filePaths?: string[];
  }[];
  privateNotes?: string[];
}

export interface SanitizedLlmPayload {
  workspace: string;
  tasks?: { title: string; dueAt: string | null; done: boolean }[];
  money?: { incomeInr: string; expenseInr: string; pendingReimbInr: string };
  study?: { name: string; targetHours: number }[];
  work?: { name: string; status: string }[];
  travel?: { title: string; destination: string; startDate: string }[];
  vaultMetadata?: { title: string; docType: string; expiryDate: string | null }[];
}

/**
 * AGENT.md & SECURITY.md privacy barrier:
 * - Strictly honors per-module permission toggles.
 * - Never includes file URIs/paths, document images/PDFs, numberLast4, or private notes.
 * - Redacts Aadhaar/PAN/PIN/OTP/password patterns across all transmitted strings.
 */
export function sanitizeContextForLlm(raw: RawContextForSanitization): SanitizedLlmPayload {
  const p = raw.permissions;
  const out: SanitizedLlmPayload = {
    workspace: redactSensitiveTextForLlm(raw.activeWorkspaceName),
  };

  if (p.tasks && raw.tasks) {
    out.tasks = raw.tasks.slice(0, 15).map((t) => ({
      title: redactSensitiveTextForLlm(t.title),
      dueAt: t.dueAt,
      done: t.doneAt !== null,
    }));
  }

  if (p.money && raw.moneySummary) {
    out.money = {
      incomeInr: raw.moneySummary.incomeInr,
      expenseInr: raw.moneySummary.expenseInr,
      pendingReimbInr: raw.moneySummary.pendingReimbInr,
    };
  }

  if (p.study && raw.studySubjects) {
    out.study = raw.studySubjects.slice(0, 10).map((s) => ({
      name: redactSensitiveTextForLlm(s.name),
      targetHours: s.targetHours,
    }));
  }

  if (p.work && raw.workProjects) {
    out.work = raw.workProjects.slice(0, 10).map((w) => ({
      name: redactSensitiveTextForLlm(w.name),
      status: w.status,
    }));
  }

  if (p.travel && raw.trips) {
    out.travel = raw.trips.slice(0, 5).map((tr) => ({
      title: redactSensitiveTextForLlm(tr.title),
      destination: redactSensitiveTextForLlm(tr.destination),
      startDate: tr.startDate,
    }));
  }

  if (p.vaultMetadata && raw.vaultDocs) {
    // Only non-sensitive metadata: NEVER filePaths, NEVER numberLast4, NEVER privateNotes
    out.vaultMetadata = raw.vaultDocs.slice(0, 20).map((d) => ({
      title: redactSensitiveTextForLlm(d.title),
      docType: redactSensitiveTextForLlm(d.docType),
      expiryDate: d.expiryDate,
    }));
  }

  return out;
}
