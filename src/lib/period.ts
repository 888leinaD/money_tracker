import { addDays, daysBetween, shortDate, startOfDay } from './dates';
import { currentLocale, t } from './i18n';

export type Period = 'week' | 'month' | 'year' | 'custom';

/** `to` is exclusive: the first moment after the range. */
export type Range = { from: Date; to: Date };

/** The week (from Monday), month or year around today, moved by `offset` periods. */
export function periodRange(period: Exclude<Period, 'custom'>, offset = 0, now = new Date()): Range {
  const year = now.getFullYear();
  if (period === 'year') return { from: new Date(year + offset, 0, 1), to: new Date(year + offset + 1, 0, 1) };
  if (period === 'month') {
    const month = now.getMonth() + offset;
    return { from: new Date(year, month, 1), to: new Date(year, month + 1, 1) };
  }
  const monday = addDays(startOfDay(now), -((now.getDay() + 6) % 7) + offset * 7);
  return { from: monday, to: addDays(monday, 7) };
}

/** First and last day, both included, as a range. */
export const customRange = (first: Date, last: Date): Range => ({
  from: startOfDay(first),
  to: addDays(startOfDay(last), 1),
});

/** The period of the same length right before this one. */
export function previousRange(period: Period, offset: number, range: Range): Range {
  if (period !== 'custom') return periodRange(period, offset - 1);
  return { from: addDays(range.from, -daysBetween(range.from, range.to)), to: range.from };
}

export const contains = (range: Range, date: Date) => date >= range.from && date < range.to;

export function rangeLabel(period: Period, offset: number, range: Range) {
  if (period !== 'custom' && offset === 0) return t(`This ${period}`);
  if (period !== 'custom' && offset === -1) return t(`Last ${period}`);
  if (period === 'year') return String(range.from.getFullYear());
  if (period === 'month') return range.from.toLocaleDateString(currentLocale(), { month: 'long', year: 'numeric' });
  return `${shortDate(range.from)} – ${shortDate(addDays(range.to, -1))}`;
}
