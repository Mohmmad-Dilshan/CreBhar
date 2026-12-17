import {
  adjustTimeHHMM,
  buildLocalIsoDateTime,
  deriveRoutineBlockKey,
  extractDateKeyFromIso,
  extractTimeFromIso,
  formatDayHeading,
  formatHeaderDate,
  formatLocalDateKey,
  formatTime12h,
  getCurrentRoutineBlock,
  getGreeting,
} from '../src/core/utils/date';

describe('date & Hinglish routine utilities', () => {
  it('formats header date cleanly', () => {
    const sample = new Date(2026, 11, 16, 9, 30); // Wed, 16 Dec 2026
    expect(formatHeaderDate(sample)).toBe('Wed, 16 Dec');
  });

  it('returns correct routine block and greeting for each time of day', () => {
    expect(getCurrentRoutineBlock(new Date(2026, 11, 16, 7, 0))).toBe('Subah');
    expect(getCurrentRoutineBlock(new Date(2026, 11, 16, 13, 0))).toBe('Dopahar');
    expect(getCurrentRoutineBlock(new Date(2026, 11, 16, 18, 0))).toBe('Shaam');
    expect(getCurrentRoutineBlock(new Date(2026, 11, 16, 22, 0))).toBe('Raat');

    expect(getGreeting(new Date(2026, 11, 16, 7, 0))).toBe('Subah bakhair');
    expect(getGreeting(new Date(2026, 11, 16, 13, 0))).toBe('Dopahar ka waqt');
    expect(getGreeting(new Date(2026, 11, 16, 18, 0))).toBe('Shaam ka plan');
    expect(getGreeting(new Date(2026, 11, 16, 22, 0))).toBe('Raat ka review');
  });

  it('builds and extracts local ISO datetime strings without UTC day shift', () => {
    const base = new Date(2026, 11, 17, 1, 15); // 17 Dec 2026, 01:15 AM local
    expect(formatLocalDateKey(base)).toBe('2026-12-17');

    const todayIso = buildLocalIsoDateTime(0, '7:05', base);
    const tomorrowIso = buildLocalIsoDateTime(1, '18:30', base);

    expect(todayIso).toBe('2026-12-17T07:05:00');
    expect(tomorrowIso).toBe('2026-12-18T18:30:00');
    expect(extractDateKeyFromIso(todayIso)).toBe('2026-12-17');
    expect(extractTimeFromIso(tomorrowIso)).toBe('18:30');
    expect(extractDateKeyFromIso(null)).toBeNull();
    expect(extractTimeFromIso(null)).toBeNull();
  });

  it('adjusts HH:MM times cleanly across midnight boundaries', () => {
    expect(adjustTimeHHMM('23:45', 30)).toBe('00:15');
    expect(adjustTimeHHMM('00:10', -15)).toBe('23:55');
    expect(adjustTimeHHMM('18:00', 15)).toBe('18:15');
  });

  it('formats 12-hour times and Hinglish day headings', () => {
    expect(formatTime12h('00:05')).toBe('12:05 AM');
    expect(formatTime12h('12:30')).toBe('12:30 PM');
    expect(formatTime12h('18:00')).toBe('6:00 PM');

    const ref = new Date(2026, 11, 17, 9, 0);
    expect(formatDayHeading('2026-12-17', ref)).toBe('Aaj');
    expect(formatDayHeading('2026-12-18', ref)).toBe('Kal');
    expect(formatDayHeading('2026-12-19', ref)).toBe('Parso');
    expect(formatDayHeading('2026-12-21', ref)).toBe('Mon, 21 Dec');
  });

  it('derives DB routine block keys from HH:MM', () => {
    expect(deriveRoutineBlockKey('08:00')).toBe('morning');
    expect(deriveRoutineBlockKey('14:00')).toBe('afternoon');
    expect(deriveRoutineBlockKey('18:30')).toBe('evening');
    expect(deriveRoutineBlockKey('22:00')).toBe('night');
    expect(deriveRoutineBlockKey(null)).toBeNull();
  });
});
