import { parseTaskText, type ParsedTaskResult } from '@/core/utils/parseTask';

export type VoiceActionKind = 'task' | 'focus' | 'money';

export interface VoiceParsedSuggestion {
  kind: VoiceActionKind;
  rawText: string;
  taskSuggestion?: ParsedTaskResult;
  focusMinutes?: number;
  moneyAmountRupees?: number;
  moneyNote?: string;
}

/**
 * Pure Hinglish/English transcript interpreter returning a confirmable preview card.
 * Never performs DB mutations directly.
 */
export function parseVoiceTranscript(
  transcript: string,
  referenceDate: Date = new Date()
): VoiceParsedSuggestion {
  const clean = transcript.trim();
  const lower = clean.toLowerCase();

  // Check focus intent: "focus 25", "25 min focus", "pomodoro 50"
  const focusMatch =
    /(?:focus|pomodoro|timer)\s*(\d{1,3})|(\d{1,3})\s*(?:min|minute|minutes)\s*(?:focus|pomodoro|timer)/i.exec(
      lower
    );
  if (focusMatch) {
    const rawMins = Number(focusMatch[1] ?? focusMatch[2] ?? 25);
    const focusMinutes = Number.isFinite(rawMins) && rawMins > 0 ? Math.min(180, rawMins) : 25;
    return { kind: 'focus', rawText: clean, focusMinutes };
  }
  if (/^(start focus|focus karo|shuru focus)$/i.test(lower)) {
    return { kind: 'focus', rawText: clean, focusMinutes: 25 };
  }

  // Check quick expense intent: "kharcha 250 chai", "spent 120 coffee", "500 rupaye petrol"
  const expenseMatch =
    /(?:kharcha|spent|spend|expense|paid)\s*(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)\s*(.*)/i.exec(clean);
  const rupeeMatch = /^(\d+(?:\.\d{1,2})?)\s*(?:rupaye|rupees|rs)\s*(.*)/i.exec(clean);
  const moneyHit = expenseMatch ?? rupeeMatch;
  if (moneyHit && moneyHit[1]) {
    const amount = Number(moneyHit[1]);
    if (Number.isFinite(amount) && amount > 0) {
      return {
        kind: 'money',
        rawText: clean,
        moneyAmountRupees: amount,
        moneyNote: (moneyHit[2] ?? '').trim() || clean,
      };
    }
  }

  return {
    kind: 'task',
    rawText: clean,
    taskSuggestion: parseTaskText(clean, referenceDate),
  };
}
