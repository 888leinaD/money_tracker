import type { TransactionItem } from '@/db/queries';

import { addDays, daysBetween, shortDate } from './dates';
import { countedCents } from './parts';
import { contains, type Range } from './period';
import { currentLocale } from './i18n';

export type Bucket = Range & { unit: 'day' | 'week' | 'month'; label: string; title: string; cents: number };

/** What the items add up to. With categories, only the parts in them count. */
export const sumAbsolute = (items: TransactionItem[], categoryIds?: number[]) =>
  items.reduce((sum, item) => sum + countedCents(item, categoryIds), 0);

/** Splits a range into days, weeks or months, whichever gives a readable number of bars. */
export function toBuckets(range: Range, items: TransactionItem[], categoryIds?: number[]): Bucket[] {
  const length = daysBetween(range.from, range.to);
  const unit = length <= 31 ? 'day' : length <= 190 ? 'week' : 'month';
  const buckets: Bucket[] = [];

  for (let from = range.from; from < range.to;) {
    const next =
      unit === 'month' ? new Date(from.getFullYear(), from.getMonth() + 1, 1) : addDays(from, unit === 'week' ? 7 : 1);
    const to = next < range.to ? next : range.to;
    buckets.push({ from, to, unit, ...bucketNames(from, to, unit, length), cents: 0 });
    from = to;
  }
  for (const item of items) {
    const bucket = buckets.find((b) => contains(b, item.occurredAt));
    if (bucket) bucket.cents += countedCents(item, categoryIds);
  }
  return buckets;
}

function bucketNames(from: Date, to: Date, unit: Bucket['unit'], length: number) {
  if (unit === 'month') {
    return {
      label: from.toLocaleDateString(currentLocale(), { month: 'narrow' }),
      title: from.toLocaleDateString(currentLocale(), { month: 'long', year: 'numeric' }),
    };
  }
  if (unit === 'week') return { label: shortDate(from), title: `${shortDate(from)} – ${shortDate(addDays(to, -1))}` };
  return {
    label: length <= 7 ? from.toLocaleDateString(currentLocale(), { weekday: 'short' }) : String(from.getDate()),
    title: from.toLocaleDateString(currentLocale(), { weekday: 'long', month: 'short', day: 'numeric' }),
  };
}

export type Rank<T> = { key: string; value: T; cents: number };

/**
 * Totals per category, tag or place, largest first. One transaction may have several keys,
 * each with all of its amount or, for parts of a split transaction, its own amount.
 */
export function rankBy<T>(
  items: TransactionItem[],
  getKeys: (item: TransactionItem) => { key: string; value: T; cents?: number }[]
): Rank<T>[] {
  const totals = new Map<string, Rank<T>>();
  for (const item of items) {
    for (const { key, value, cents } of getKeys(item)) {
      const rank = totals.get(key) ?? { key, value, cents: 0 };
      rank.cents += cents ?? Math.abs(item.amountCents);
      totals.set(key, rank);
    }
  }
  return [...totals.values()].sort((a, b) => b.cents - a.cents);
}

/** The next round number to end an axis on: 1, 2, 2.5 or 5 times a power of ten. */
export function niceCeiling(value: number) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= value) ?? 10;
  return step * power;
}
