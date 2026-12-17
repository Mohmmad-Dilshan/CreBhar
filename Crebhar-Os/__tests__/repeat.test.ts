import {
  computeNextRepeatDueAt,
  formatRepeatLabel,
  isValidRepeatRule,
} from '../src/features/tasks/repeat';

describe('repeat task scheduler', () => {
  it('validates and formats repeat rules', () => {
    expect(isValidRepeatRule('daily')).toBe(true);
    expect(isValidRepeatRule('weekly:MON,WED')).toBe(true);
    expect(isValidRepeatRule('monthly:15')).toBe(true);
    expect(isValidRepeatRule('monthly:32')).toBe(false);
    expect(isValidRepeatRule('weekly:INVALID')).toBe(false);
    expect(isValidRepeatRule(null)).toBe(false);

    expect(formatRepeatLabel('daily')).toBe('Roz');
    expect(formatRepeatLabel('weekly:MON,FRI')).toBe('Mon, Fri');
    expect(formatRepeatLabel('monthly:5')).toBe('Har mahine 5');
    expect(formatRepeatLabel(null)).toBeNull();
  });

  it('computes next daily occurrence preserving time', () => {
    expect(computeNextRepeatDueAt('2026-12-31T08:30:00', 'daily')).toBe('2027-01-01T08:30:00');
  });

  it('computes next weekly occurrence across week boundary', () => {
    // 2026-12-17 is Thursday -> next in MON,FRI is Friday 2026-12-18
    expect(computeNextRepeatDueAt('2026-12-17T18:00:00', 'weekly:MON,FRI')).toBe(
      '2026-12-18T18:00:00'
    );
    // 2026-12-18 is Friday -> next in MON,FRI wraps to Monday 2026-12-21
    expect(computeNextRepeatDueAt('2026-12-18T18:00:00', 'weekly:MON,FRI')).toBe(
      '2026-12-21T18:00:00'
    );
  });

  it('computes next monthly occurrence and clamps month-end days safely', () => {
    expect(computeNextRepeatDueAt('2026-12-15T10:00:00', 'monthly:15')).toBe('2027-01-15T10:00:00');
    // Jan 31 -> Feb 2027 has 28 days
    expect(computeNextRepeatDueAt('2027-01-31T09:00:00', 'monthly:31')).toBe('2027-02-28T09:00:00');
  });
});
