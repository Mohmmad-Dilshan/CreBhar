import { formatHeaderDate, getCurrentRoutineBlock, getGreeting } from '../src/core/utils/date';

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
});
