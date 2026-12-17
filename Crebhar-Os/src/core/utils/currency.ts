/**
 * Exact integer paise currency helpers (zero floating-point arithmetic).
 */

export function rupeesInputToPaise(raw: string | number): number {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) {
      throw new Error('Valid positive amount daalo');
    }
    return rupeesInputToPaise(raw.toFixed(2));
  }

  const cleaned = raw.replace(/[₹,\s]/g, '').trim();
  if (!cleaned) {
    throw new Error('Amount khali nahi ho sakta');
  }
  const match = /^(\d+)(?:\.(\d+))?$/.exec(cleaned);
  if (!match) {
    throw new Error('Valid number amount daalo (e.g. 250 ya 19.50)');
  }

  const rupeesPart = Number(match[1]);
  const fracRaw = (match[2] ?? '').slice(0, 2).padEnd(2, '0');
  const paisePart = Number(fracRaw);
  const total = rupeesPart * 100 + paisePart;

  if (!Number.isSafeInteger(total) || total <= 0) {
    throw new Error('Amount 0 se bada hona chahiye');
  }
  return total;
}

export function formatPaiseToInr(paise: number, options?: { showSign?: boolean }): string {
  const intPaise = Math.trunc(paise);
  const sign = intPaise < 0 ? '-' : options?.showSign && intPaise > 0 ? '+' : '';
  const absPaise = Math.abs(intPaise);
  const rupees = Math.floor(absPaise / 100);
  const remPaise = absPaise % 100;

  const formattedRupees = formatIndianGrouping(rupees);
  if (remPaise === 0) {
    return `${sign}₹${formattedRupees}`;
  }
  return `${sign}₹${formattedRupees}.${String(remPaise).padStart(2, '0')}`;
}

function formatIndianGrouping(n: number): string {
  const s = String(Math.trunc(Math.abs(n)));
  if (s.length <= 3) return s;
  const lastThree = s.slice(-3);
  const rest = s.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${groupedRest},${lastThree}`;
}

export function formatCurrentMonthYYYYMM(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonthYYYYMM(monthYYYYMM: string, deltaMonths: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthYYYYMM.trim());
  if (!match) return formatCurrentMonthYYYYMM();
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const shifted = new Date(y, m + deltaMonths, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, '0')}`;
}

export function getMonthDateBounds(monthYYYYMM: string): { start: string; end: string } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthYYYYMM.trim());
  if (!match) {
    return getMonthDateBounds(formatCurrentMonthYYYYMM());
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const lastDay = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return {
    start: `${y}-${mm}-01`,
    end: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}
