import {
  addDaysToDate,
  deriveRoutineBlockKey,
  formatLocalDateKey,
  formatLocalIsoFromDate,
  type DbRoutineBlock,
} from './date';

export type ParsedDayChoice = 'today' | 'tomorrow' | 'dayAfter' | 'custom' | 'none';

export interface ParsedTaskResult {
  title: string;
  dateKey: string | null;
  timeHHMM: string | null;
  dueAt: string | null;
  block: DbRoutineBlock | null;
  dayChoice: ParsedDayChoice;
  priority: 0 | 1 | 2;
  repeatRule: string | null;
  alarmOn: boolean;
  matchedDateOrTime: boolean;
}

const WEEKDAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

const WEEKDAY_ALIASES: Record<string, number> = {
  sunday: 0,
  sun: 0,
  ravivar: 0,
  rawivar: 0,
  itwar: 0,
  monday: 1,
  mon: 1,
  somwar: 1,
  somvar: 1,
  tuesday: 2,
  tue: 2,
  mangal: 2,
  mangalwar: 2,
  mangalvar: 2,
  wednesday: 3,
  wed: 3,
  budh: 3,
  budhwar: 3,
  budhvar: 3,
  thursday: 4,
  thu: 4,
  guruwar: 4,
  guruvar: 4,
  brihaspatiwar: 4,
  friday: 5,
  fri: 5,
  shukrawar: 5,
  shukravar: 5,
  saturday: 6,
  sat: 6,
  shaniwar: 6,
  shanivar: 6,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Deterministic offline Hinglish + English natural task parser.
 * Example: "Kal subah 9 baje reel script" -> { title: "Reel script", dateKey: tomorrow, timeHHMM: "09:00" }
 */
export function parseTaskText(
  rawInput: string,
  referenceDate: Date = new Date()
): ParsedTaskResult {
  const raw = rawInput.trim();
  if (!raw) {
    return {
      title: '',
      dateKey: null,
      timeHHMM: null,
      dueAt: null,
      block: null,
      dayChoice: 'none',
      priority: 1,
      repeatRule: null,
      alarmOn: false,
      matchedDateOrTime: false,
    };
  }

  let working = raw;
  const lower = raw.toLowerCase();

  let matchedDateOrTime = false;
  let dayChoice: ParsedDayChoice = 'none';
  let dateKey: string | null = null;
  let timeHHMM: string | null = null;
  let priority: 0 | 1 | 2 = 1;
  let repeatRule: string | null = null;
  let alarmOn = false;

  // 1. Priority & alarm cues
  if (/\b(urgent|important|zaroori|jaroori|high)\b/i.test(lower)) {
    priority = 2;
    working = working.replace(/\b(urgent|important|zaroori|jaroori)\b/gi, ' ');
  } else if (/\b(low priority|baad me kabhi)\b/i.test(lower)) {
    priority = 0;
  }

  if (/\b(alarm|yaad dilana|yaad dilao|reminder)\b/i.test(lower)) {
    alarmOn = true;
    working = working.replace(/\b(alarm|yaad dilana|yaad dilao|reminder)\b/gi, ' ');
  }

  // 2. Relative offset: "N minute baad" / "N min baad" / "N ghante baad" / "N hour baad"
  const relMatch =
    /\b(\d{1,3})\s*(min(?:ute|utes|s)?|ghant(?:a|e|o)|hour(?:s)?|hr(?:s)?)\s*(baad|later|after)\b/i.exec(
      working
    );
  if (relMatch) {
    const qty = Number(relMatch[1]);
    const unit = (relMatch[2] ?? '').toLowerCase();
    const isHours = unit.startsWith('ghant') || unit.startsWith('hour') || unit.startsWith('hr');
    const offsetMinutes = isHours ? qty * 60 : qty;
    const target = new Date(referenceDate.getTime() + offsetMinutes * 60 * 1000);
    const iso = formatLocalIsoFromDate(target);
    dateKey = iso.slice(0, 10);
    timeHHMM = iso.slice(11, 16);
    matchedDateOrTime = true;
    alarmOn = true;

    const todayKey = formatLocalDateKey(referenceDate);
    const tomorrowKey = formatLocalDateKey(addDaysToDate(referenceDate, 1));
    dayChoice = dateKey === todayKey ? 'today' : dateKey === tomorrowKey ? 'tomorrow' : 'custom';
    working = working.replace(relMatch[0], ' ');
  }

  // 3. Explicit day words (if relative offset didn't already determine date)
  if (!dateKey) {
    if (/\b(parso|day after tomorrow)\b/i.test(working)) {
      dateKey = formatLocalDateKey(addDaysToDate(referenceDate, 2));
      dayChoice = 'dayAfter';
      matchedDateOrTime = true;
      working = working.replace(/\b(parso|day after tomorrow)\b/gi, ' ');
    } else if (/\b(kal|tomorrow)\b/i.test(working)) {
      dateKey = formatLocalDateKey(addDaysToDate(referenceDate, 1));
      dayChoice = 'tomorrow';
      matchedDateOrTime = true;
      working = working.replace(/\b(kal|tomorrow)\b/gi, ' ');
    } else if (/\b(aaj|today)\b/i.test(working)) {
      dateKey = formatLocalDateKey(referenceDate);
      dayChoice = 'today';
      matchedDateOrTime = true;
      working = working.replace(/\b(aaj|today)\b/gi, ' ');
    } else {
      const weekdayRegex = new RegExp(`\\b(${Object.keys(WEEKDAY_ALIASES).join('|')})\\b`, 'i');
      const wdMatch = weekdayRegex.exec(working);
      if (wdMatch?.[1]) {
        const targetDay = WEEKDAY_ALIASES[wdMatch[1].toLowerCase()];
        if (targetDay !== undefined) {
          const currentDay = referenceDate.getDay();
          let diff = (targetDay - currentDay + 7) % 7;
          if (diff === 0) diff = 7;
          dateKey = formatLocalDateKey(addDaysToDate(referenceDate, diff));
          dayChoice = diff === 1 ? 'tomorrow' : diff === 2 ? 'dayAfter' : 'custom';
          matchedDateOrTime = true;
          working = working.replace(wdMatch[0], ' ');
        }
      }
    }
  }

  // 4. Period cues: subah, dopahar, shaam, raat
  let periodHint: 'morning' | 'afternoon' | 'evening' | 'night' | null = null;
  if (/\b(subah|morning)\b/i.test(working)) {
    periodHint = 'morning';
    working = working.replace(/\b(subah|morning)\b/gi, ' ');
  } else if (/\b(dopahar|afternoon)\b/i.test(working)) {
    periodHint = 'afternoon';
    working = working.replace(/\b(dopahar|afternoon)\b/gi, ' ');
  } else if (/\b(shaam|sham|evening)\b/i.test(working)) {
    periodHint = 'evening';
    working = working.replace(/\b(shaam|sham|evening)\b/gi, ' ');
  } else if (/\b(raat|rat|night)\b/i.test(working)) {
    periodHint = 'night';
    working = working.replace(/\b(raat|rat|night)\b/gi, ' ');
  }

  // 5. Explicit time expressions ("9 baje", "9:30 baje", "6 bje", "7:30 pm", "18:30")
  if (!timeHHMM) {
    const bajeMatch = /\b(\d{1,2})(?::(\d{2}))?\s*(?:baje|bje)\b/i.exec(working);
    const amPmMatch = bajeMatch ? null : /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i.exec(working);
    const colonMatch =
      bajeMatch || amPmMatch ? null : /\b([01]?\d|2[0-3]):([0-5]\d)\b/.exec(working);

    if (bajeMatch) {
      let hour = Number(bajeMatch[1]);
      const min = Number(bajeMatch[2] ?? '0');
      if (hour >= 0 && hour <= 23 && min >= 0 && min <= 59) {
        if (
          (periodHint === 'afternoon' || periodHint === 'evening' || periodHint === 'night') &&
          hour >= 1 &&
          hour <= 11
        ) {
          hour += 12;
        } else if (periodHint === 'night' && hour === 12) {
          hour = 0;
        }
        timeHHMM = `${pad2(hour)}:${pad2(min)}`;
        matchedDateOrTime = true;
        working = working.replace(bajeMatch[0], ' ');
      }
    } else if (amPmMatch) {
      let hour = Number(amPmMatch[1]);
      const min = Number(amPmMatch[2] ?? '0');
      const meridiem = (amPmMatch[3] ?? '').toLowerCase();
      if (hour >= 1 && hour <= 12 && min >= 0 && min <= 59) {
        if (meridiem === 'pm' && hour < 12) hour += 12;
        if (meridiem === 'am' && hour === 12) hour = 0;
        timeHHMM = `${pad2(hour)}:${pad2(min)}`;
        matchedDateOrTime = true;
        working = working.replace(amPmMatch[0], ' ');
      }
    } else if (colonMatch) {
      const hour = Number(colonMatch[1]);
      const min = Number(colonMatch[2]);
      timeHHMM = `${pad2(hour)}:${pad2(min)}`;
      matchedDateOrTime = true;
      working = working.replace(colonMatch[0], ' ');
    } else if (periodHint) {
      timeHHMM =
        periodHint === 'morning'
          ? '08:00'
          : periodHint === 'afternoon'
            ? '13:00'
            : periodHint === 'evening'
              ? '18:00'
              : '21:00';
      matchedDateOrTime = true;
    }
  }

  // 6. Repeat keywords ("roz", "daily", "har din", "weekly", "monthly")
  if (/\b(roz|rozana|daily|har din|every day)\b/i.test(working)) {
    repeatRule = 'daily';
    working = working.replace(/\b(roz|rozana|daily|har din|every day)\b/gi, ' ');
  } else if (/\b(har hafte|weekly|every week)\b/i.test(working)) {
    const code = WEEKDAY_CODES[referenceDate.getDay()] ?? 'MON';
    repeatRule = `weekly:${code}`;
    working = working.replace(/\b(har hafte|weekly|every week)\b/gi, ' ');
  } else if (/\b(har mahine|monthly|every month)\b/i.test(working)) {
    repeatRule = `monthly:${referenceDate.getDate()}`;
    working = working.replace(/\b(har mahine|monthly|every month)\b/gi, ' ');
  }

  // If time or repeat was parsed without a date, default to Today
  if ((timeHHMM || repeatRule) && !dateKey) {
    dateKey = formatLocalDateKey(referenceDate);
    dayChoice = 'today';
  }

  // 7. Clean filler connectors left at boundaries ("ko", "pe", "par", "me", "at", "on")
  const cleanedTitle = working
    .replace(/\s+/g, ' ')
    .replace(/^[\s,:-]+|[\s,:-]+$/g, '')
    .replace(/\b(ko|pe|par|at|on)\s*$/i, '')
    .replace(/^\s*(ko|pe|par|at|on)\b/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  const finalTitle = capitalize(cleanedTitle || raw);
  const resolvedTime = dateKey ? (timeHHMM ?? '09:00') : null;
  const dueAt = dateKey && resolvedTime ? `${dateKey}T${resolvedTime}:00` : null;
  const block = deriveRoutineBlockKey(resolvedTime);

  return {
    title: finalTitle,
    dateKey,
    timeHHMM: resolvedTime,
    dueAt,
    block,
    dayChoice,
    priority,
    repeatRule,
    alarmOn,
    matchedDateOrTime,
  };
}
