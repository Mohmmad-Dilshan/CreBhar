const FORBIDDEN_SECRET_PATTERNS = [
  /\bpassword\b/i,
  /\bpasscode\b/i,
  /\botp\b/i,
  /\bcvv\b/i,
  /\bcvc\b/i,
  /\bcard\s*number\b/i,
  /\bdebit\s*card\b/i,
  /\bcredit\s*card\b/i,
  /\bupi\s*pin\b/i,
  /\batm\s*pin\b/i,
  /\bbank\s*pin\b/i,
  /\bmpin\b/i,
  /\bnet\s*banking\b/i,
];

/**
 * Enforces SECURITY.md rule: never store full Aadhaar, PAN, passport, or account numbers.
 * Strips whitespace/punctuation and retains at most the final 4 characters.
 */
export function sanitizeLast4(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (!cleaned) return null;
  return cleaned.slice(-4);
}

export function formatMaskedLast4(last4: string | null | undefined): string | null {
  if (!last4) return null;
  return `•••• ${last4.slice(-4)}`;
}

/**
 * Blocks storing forbidden credentials/secrets (passwords, OTP, bank/UPI PIN, CVV, card number).
 */
export function isForbiddenSecretKey(label: string): boolean {
  const trimmed = label.trim();
  if (!trimmed) return false;
  return FORBIDDEN_SECRET_PATTERNS.some((re) => re.test(trimmed));
}
