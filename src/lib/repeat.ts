import { t } from './i18n';

export type Interval = 'week' | 'month' | 'year';

export const everyLabel = (interval: Interval) =>
  ({ week: t('Every week'), month: t('Every month'), year: t('Every year') })[interval];

/** What a repeat costs or brings in per month on average: a year has 52 weeks. */
export const perMonthCents = (cents: number, interval: Interval) =>
  interval === 'month' ? cents : interval === 'year' ? cents / 12 : (cents * 52) / 12;

/**
 * The n-th date of a repeat, counting from 0. A monthly repeat started on the 31st lands on the
 * last day of shorter months and goes back to the 31st when it can.
 */
export function occurrence(start: Date, interval: Interval, n: number) {
  if (interval === 'week') {
    const date = new Date(start);
    date.setDate(start.getDate() + n * 7);
    return date;
  }
  const months = interval === 'year' ? n * 12 : n;
  const year = start.getFullYear() + Math.floor((start.getMonth() + months) / 12);
  const month = (start.getMonth() + months) % 12;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(
    year,
    month,
    Math.min(start.getDate(), lastDay),
    start.getHours(),
    start.getMinutes(),
    start.getSeconds(),
    start.getMilliseconds()
  );
}
