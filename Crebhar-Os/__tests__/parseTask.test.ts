import { parseTaskText } from '../src/core/utils/parseTask';

describe('parseTaskText Hinglish & English NLP parser', () => {
  // Thu, 17 Dec 2026 10:00 AM local
  const ref = new Date(2026, 11, 17, 10, 0, 0);

  it('parses "Kal subah 9 baje reel script"', () => {
    const res = parseTaskText('Kal subah 9 baje reel script', ref);
    expect(res.title).toBe('Reel script');
    expect(res.dateKey).toBe('2026-12-18');
    expect(res.timeHHMM).toBe('09:00');
    expect(res.dueAt).toBe('2026-12-18T09:00:00');
    expect(res.block).toBe('morning');
    expect(res.dayChoice).toBe('tomorrow');
    expect(res.matchedDateOrTime).toBe(true);
  });

  it('parses "kal shaam 6 baje bijli bill"', () => {
    const res = parseTaskText('kal shaam 6 baje bijli bill', ref);
    expect(res.title).toBe('Bijli bill');
    expect(res.dateKey).toBe('2026-12-18');
    expect(res.timeHHMM).toBe('18:00');
    expect(res.block).toBe('evening');
  });

  it('parses "Parso dopahar 2:30 bje dentist"', () => {
    const res = parseTaskText('Parso dopahar 2:30 bje dentist', ref);
    expect(res.title).toBe('Dentist');
    expect(res.dateKey).toBe('2026-12-19');
    expect(res.timeHHMM).toBe('14:30');
    expect(res.block).toBe('afternoon');
    expect(res.dayChoice).toBe('dayAfter');
  });

  it('parses "30 minute baad chai pina" and "2 ghante baad call client"', () => {
    const r1 = parseTaskText('30 minute baad chai pina', ref);
    expect(r1.title).toBe('Chai pina');
    expect(r1.dateKey).toBe('2026-12-17');
    expect(r1.timeHHMM).toBe('10:30');
    expect(r1.alarmOn).toBe(true);

    const r2 = parseTaskText('2 ghante baad call client', ref);
    expect(r2.title).toBe('Call client');
    expect(r2.dateKey).toBe('2026-12-17');
    expect(r2.timeHHMM).toBe('12:00');
  });

  it('parses period-only and weekday + priority + repeat keywords', () => {
    const r1 = parseTaskText('Aaj raat gym jaana hai', ref);
    expect(r1.dateKey).toBe('2026-12-17');
    expect(r1.timeHHMM).toBe('21:00');
    expect(r1.block).toBe('night');
    expect(r1.title).toBe('Gym jaana hai');

    const r2 = parseTaskText('Somwar 7:30 pm urgent server deploy alarm', ref);
    // Thu 17 Dec -> next Mon is 21 Dec
    expect(r2.dateKey).toBe('2026-12-21');
    expect(r2.timeHHMM).toBe('19:30');
    expect(r2.priority).toBe(2);
    expect(r2.alarmOn).toBe(true);
    expect(r2.title).toBe('Server deploy');

    const r3 = parseTaskText('Roz subah 7 baje paani pina', ref);
    expect(r3.repeatRule).toBe('daily');
    expect(r3.timeHHMM).toBe('07:00');
    expect(r3.title).toBe('Paani pina');
  });

  it('handles plain tasks without date/time gracefully', () => {
    const res = parseTaskText('Buy notebook', ref);
    expect(res.title).toBe('Buy notebook');
    expect(res.dateKey).toBeNull();
    expect(res.timeHHMM).toBeNull();
    expect(res.dueAt).toBeNull();
    expect(res.dayChoice).toBe('none');
    expect(res.matchedDateOrTime).toBe(false);
  });
});
