import type { Kind } from '@/db/schema';

import { t } from './i18n';

/** What to look at. Budgets, Analysis and the transaction list all use this one shape. */
export type Filter = {
  categoryIds: number[];
  tagIds: number[];
  /** Whether a transaction needs any or all of the tags. */
  tagMatch: 'any' | 'all';
  kind?: Kind;
  from?: Date;
  /** Exclusive. */
  to?: Date;
};

export const emptyFilter: Filter = { categoryIds: [], tagIds: [], tagMatch: 'any' };

export const encodeFilter = (filter: Filter) => JSON.stringify(filter);

export function decodeFilter(text: string | undefined): Filter {
  if (!text) return emptyFilter;
  const raw = JSON.parse(text) as Omit<Filter, 'from' | 'to'> & { from?: string; to?: string };
  return {
    ...emptyFilter,
    ...raw,
    from: raw.from ? new Date(raw.from) : undefined,
    to: raw.to ? new Date(raw.to) : undefined,
  };
}

/** "Eating out · #with-friends or #vacation" */
export function describeFilter(categories: string[], tags: string[], tagMatch: Filter['tagMatch']) {
  const or = ` ${t('or')} `;
  const tagText = tags.map((tag) => `#${tag}`).join(tagMatch === 'all' ? ' + ' : or);
  return [categories.join(or), tagText].filter(Boolean).join(' · ');
}
