import { asc, desc, eq } from 'drizzle-orm';

import { addDays } from '@/lib/dates';
import type { Filter } from '@/lib/filter';
import { customRange, periodRange, type Period } from '@/lib/period';

import { db } from './client';
import { getSpent } from './queries';
import { budgetCategories, budgets, budgetTags } from './schema';

const withLabels = {
  budgetCategories: { with: { category: true } },
  budgetTags: { with: { tag: true } },
} as const;

const findBudgets = () =>
  db.query.budgets.findMany({ with: withLabels, orderBy: [desc(budgets.isDefault), asc(budgets.id)] });

type Row = Awaited<ReturnType<typeof findBudgets>>[number];

const toBudget = ({ budgetCategories: categoryLinks, budgetTags: tagLinks, ...row }: Row) => ({
  ...row,
  categories: categoryLinks.map((link) => link.category),
  tags: tagLinks.map((link) => link.tag),
});

export type Budget = ReturnType<typeof toBudget>;

export function budgetRange(budget: Budget, offset = 0) {
  if (budget.period !== 'custom') return periodRange(budget.period, offset);
  return customRange(budget.startsAt ?? new Date(), budget.endsAt ?? addDays(new Date(), 30));
}

export const budgetFilter = (budget: Budget, offset = 0): Filter => ({
  categoryIds: budget.categories.map((category) => category.id),
  tagIds: budget.tags.map((tag) => tag.id),
  tagMatch: budget.tagMatch,
  kind: 'expense',
  ...budgetRange(budget, offset),
});

const withSpent = async (budget: Budget) => ({ ...budget, spent: await getSpent(budgetFilter(budget)) });

/** The default budget first, each with what was spent in its current period. */
export const getBudgets = async () => Promise.all((await findBudgets()).map(toBudget).map(withSpent));

export type BudgetWithSpent = Awaited<ReturnType<typeof getBudgets>>[number];

export function getBudget(id: number): Budget | undefined {
  const row = db.query.budgets.findFirst({ with: withLabels, where: eq(budgets.id, id) }).sync();
  return row && toBudget(row);
}

export type BudgetInput = {
  name: string;
  description: string | null;
  limitCents: number;
  period: Period;
  startsAt: Date | null;
  endsAt: Date | null;
  tagMatch: Filter['tagMatch'];
  isDefault: boolean;
  categoryIds: number[];
  tagIds: number[];
};

export function saveBudget(id: number | null, { categoryIds, tagIds, ...values }: BudgetInput) {
  db.transaction((tx) => {
    let budgetId = id;
    if (budgetId === null) {
      budgetId = tx.insert(budgets).values(values).returning({ id: budgets.id }).get().id;
    } else {
      tx.update(budgets).set(values).where(eq(budgets.id, budgetId)).run();
      tx.delete(budgetCategories).where(eq(budgetCategories.budgetId, budgetId)).run();
      tx.delete(budgetTags).where(eq(budgetTags.budgetId, budgetId)).run();
    }
    for (const categoryId of categoryIds) tx.insert(budgetCategories).values({ budgetId, categoryId }).run();
    for (const tagId of tagIds) tx.insert(budgetTags).values({ budgetId, tagId }).run();
  });
}

export const deleteBudget = (id: number) => void db.delete(budgets).where(eq(budgets.id, id)).run();
