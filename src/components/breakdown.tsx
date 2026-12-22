import { router } from 'expo-router';

import type { TransactionItem } from '@/db/queries';
import type { Tag } from '@/db/schema';
import { encodeFilter, type Filter } from '@/lib/filter';
import { t } from '@/lib/i18n';
import { countedCents, partsOf } from '@/lib/parts';
import { rankBy } from '@/lib/stats';

import { CategoryIcon } from './category-icon';
import type { BarRow, Slice } from './charts';

export type BreakdownBy = 'category' | 'tag' | 'place';

export const breakdownTitles = (): Record<BreakdownBy, string> => ({
  category: t('By category'),
  tag: t('By tag'),
  place: t('Top places'),
});

/** Opens the transaction list with a filter and, optionally, a search. */
export function openTransactions(filter: Filter, query?: string) {
  router.push({
    pathname: '/transactions',
    params: { filter: encodeFilter(filter), ...(query ? { q: query } : {}) },
  });
}

/** Opens the full breakdown screen for what the filter shows. */
export function openBreakdown(by: BreakdownBy, filter: Filter, period: string) {
  router.push({
    pathname: '/breakdown',
    params: { by, filter: encodeFilter(filter), period },
  });
}

type Row = BarRow & { color?: string };

/** Totals per category, tag or place, largest first. Tapping one opens its transactions. */
export function breakdownRows(by: BreakdownBy, items: TransactionItem[], filter: Filter, tags: Tag[]): Row[] {
  if (by === 'category') {
    // A split transaction counts in each of its items' categories.
    const chosen = (categoryId: number) => filter.categoryIds.length === 0 || filter.categoryIds.includes(categoryId);
    return rankBy(items, (item) =>
      partsOf(item)
        .filter((part) => chosen(part.categoryId))
        .map((part) => ({ key: String(part.categoryId), value: part.category, cents: part.cents }))
    ).map(({ key, value: category, cents }) => ({
      key,
      cents,
      label: category.name,
      color: category.color,
      icon: <CategoryIcon icon={category.icon} color={category.color} />,
      onPress: () => openTransactions({ ...filter, categoryIds: [category.id] }),
    }));
  }
  if (by === 'tag') {
    return rankBy(items, (item) =>
      item.tags.map((tag) => ({ key: tag, value: tag, cents: countedCents(item, filter.categoryIds) }))
    ).map(({ key, cents }) => ({
      key,
      cents,
      label: `#${key}`,
      onPress: () => {
        const id = tags.find((t) => t.name === key)?.id;
        // Keeps the tags already required, and narrows down to this one.
        const kept = filter.tagMatch === 'all' ? filter.tagIds : [];
        if (id)
          openTransactions({
            ...filter,
            tagIds: [...new Set([...kept, id])],
            tagMatch: 'all',
          });
      },
    }));
  }
  return rankBy(items, (item) =>
    item.place ? [{ key: item.place, value: item.place, cents: countedCents(item, filter.categoryIds) }] : []
  ).map(({ key, cents }) => ({
    key,
    cents,
    label: key,
    onPress: () => openTransactions(filter, key),
  }));
}

export const toSlices = (rows: Row[]): Slice[] =>
  rows.map((row) => ({
    key: row.key,
    label: row.label,
    cents: row.cents,
    color: row.color ?? '#8A94A6',
  }));
