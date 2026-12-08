/**
 * Returns today's date as YYYY-MM-DD in the user's local timezone.
 */
export function getTodayISO(): string {
  const now = new Date();
  return toISODate(now);
}

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses YYYY-MM-DD into a local Date at midnight, or returns null if invalid calendar date.
 */
export function parseLocalDate(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const [yStr, mStr, dStr] = dateStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function isValidCalendarDate(dateStr: string): boolean {
  return parseLocalDate(dateStr) !== null;
}

export function isFutureDate(dateStr: string, referenceISO: string = getTodayISO()): boolean {
  return dateStr > referenceISO;
}

export function addDaysISO(dateStr: string, deltaDays: number): string {
  const parsed = parseLocalDate(dateStr) ?? new Date();
  const copy = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + deltaDays);
  return toISODate(copy);
}

/**
 * Returns whole calendar days from earlierISO to laterISO (laterISO - earlierISO).
 */
export function diffDaysISO(earlierISO: string, laterISO: string): number {
  const a = parseLocalDate(earlierISO);
  const b = parseLocalDate(laterISO);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / (1000 * 60 * 60 * 24));
}

/**
 * Returns [startDateISO, endDateISO] inclusive for "this week" (last 7 days including today).
 */
export function getLast7DaysRange(todayISO: string = getTodayISO()): { start: string; end: string } {
  return {
    start: addDaysISO(todayISO, -6),
    end: todayISO,
  };
}

export function formatReadableDate(dateStr: string, todayISO: string = getTodayISO()): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;

  const diff = diffDaysISO(dateStr, todayISO);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: parsed.getFullYear() !== Number(todayISO.slice(0, 4)) ? 'numeric' : undefined,
  });
}

export function formatShortWeekday(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return parsed.toLocaleDateString('en-US', { weekday: 'short' });
}
