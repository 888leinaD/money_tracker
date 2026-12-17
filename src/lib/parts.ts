import type { Category } from '@/db/schema';

/** The least a transaction needs for splitting it into parts. */
type Splittable = {
  amountCents: number;
  categoryId: number;
  category: Category;
  items: { amountCents: number; categoryId: number; category: Category }[];
};

export type Part = { categoryId: number; category: Category; cents: number };

/**
 * A transaction as amounts per category, all positive: one for each item, and whatever the items
 * don't cover in the transaction's own category. A transaction without items is one part.
 */
export function partsOf(item: Splittable): Part[] {
  const total = Math.abs(item.amountCents);
  const inItems = item.items.reduce((sum, part) => sum + part.amountCents, 0);
  const parts: Part[] = item.items.map((part) => ({
    categoryId: part.categoryId,
    category: part.category,
    cents: part.amountCents,
  }));
  if (total > inItems) parts.unshift({ categoryId: item.categoryId, category: item.category, cents: total - inItems });
  return parts;
}

/** How much of a transaction counts: all of it, or only its parts in the chosen categories. */
export function countedCents(item: Splittable, categoryIds: number[] = []) {
  if (categoryIds.length === 0) return Math.abs(item.amountCents);
  return partsOf(item)
    .filter((part) => categoryIds.includes(part.categoryId))
    .reduce((sum, part) => sum + part.cents, 0);
}
