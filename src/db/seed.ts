import { daysAgo } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';

import { saveBudget, type BudgetInput } from './budgets';
import { db } from './client';
import { ensureTag } from './labels';
import { saveLoan } from './loans';
import { addTransactions } from './queries';
import { categories, type Category } from './schema';

const defaults: (typeof categories.$inferInsert)[] = [
  { kind: 'expense', name: 'Groceries', icon: 'cart', color: '#E8A33D' },
  { kind: 'expense', name: 'Eating out', icon: 'food', color: '#EF7B5A' },
  { kind: 'expense', name: 'Home', icon: 'home', color: '#8B7CF6' },
  { kind: 'expense', name: 'Transport', icon: 'car', color: '#2FA8C9' },
  { kind: 'expense', name: 'Shopping', icon: 'bag', color: '#D966A8' },
  { kind: 'expense', name: 'Entertainment', icon: 'film', color: '#3B8FFF' },
  { kind: 'expense', name: 'Health', icon: 'health', color: '#E5596B' },
  { kind: 'expense', name: 'Other', icon: 'other', color: '#8492A6', isFallback: true },
  { kind: 'income', name: 'Salary', icon: 'work', color: '#2EBD7F' },
  { kind: 'income', name: 'Gift', icon: 'gift', color: '#D966A8' },
  { kind: 'income', name: 'Other', icon: 'other', color: '#8492A6', isFallback: true },
];

export function seedCategories() {
  const existing = db.select().from(categories).all();
  if (existing.length === 0) {
    // Named in the app's language. They are the person's own from then on, so they don't change with it later.
    db.insert(categories)
      .values(defaults.map((category) => ({ ...category, name: t(category.name) })))
      .run();
    return;
  }
  // Deleting a category needs somewhere to move its transactions, so each kind must have a fallback.
  for (const kind of ['expense', 'income'] as const) {
    if (existing.some((c) => c.kind === kind && c.isFallback)) continue;
    db.insert(categories)
      .values({ kind, name: t('Other'), icon: 'other', color: '#8492A6', isFallback: true })
      .onConflictDoUpdate({ target: [categories.kind, categories.name], set: { isFallback: true } })
      .run();
  }
}

const budgetDefaults: Omit<BudgetInput, 'name' | 'limitCents'> = {
  description: null,
  period: 'month',
  startsAt: null,
  endsAt: null,
  tagMatch: 'any',
  isDefault: false,
  categoryIds: [],
  tagIds: [],
};

/** Budgets used to be a single number in the settings. Turns that number into the default budget. */
export function moveOldBudget() {
  const { monthlyBudgetCents, setMonthlyBudget } = useSettings.getState();
  if (monthlyBudgetCents === null) return;
  saveBudget(null, { ...budgetDefaults, name: 'Monthly budget', limitCents: monthlyBudgetCents, isDefault: true });
  setMonthlyBudget(null);
}

/** Development only: made-up data for trying out the screens. */
export function addSampleData() {
  const all = db.select().from(categories).all();
  const other = (kind: Category['kind']) => all.find((c) => c.kind === kind && c.isFallback)!;
  const add = (
    place: string,
    amount: number,
    kind: Category['kind'],
    category: string,
    days: number,
    tags: string[] = []
  ) => ({
    place,
    note: null,
    amountCents: Math.round(amount * 100),
    categoryId: (all.find((c) => c.kind === kind && (c.name === category || c.name === t(category))) ?? other(kind)).id,
    occurredAt: daysAgo(days),
    tags,
  });
  addTransactions([
    add('Opening balance', 9800, 'income', 'Other', 45),
    add('Northwind payroll', 3200, 'income', 'Salary', 32),
    add('Rent', -1150, 'expense', 'Home', 31, ['fixed']),
    add('Train tickets', -86.4, 'expense', 'Transport', 6, ['vacation']),
    add('Pharmacy', -23.9, 'expense', 'Health', 5),
    add('Trattoria Roma', -54.5, 'expense', 'Eating out', 3, ['vacation', 'with-friends']),
    add('Lumen Cinema', -18, 'expense', 'Entertainment', 2, ['with-friends']),
    add('Northwind payroll', 3200, 'income', 'Salary', 1),
    add('Whole Foods', -64.2, 'expense', 'Groceries', 0, ['weekly-shop']),
  ]);
  const eatingOut = all.find((c) => c.name === 'Eating out' || c.name === t('Eating out'));
  saveBudget(null, {
    ...budgetDefaults,
    name: 'Out with friends',
    description: 'Dinners, cinema and everything else we do together',
    limitCents: 15000,
    tagIds: [ensureTag('with-friends').id],
  });
  if (eatingOut) {
    saveBudget(null, {
      ...budgetDefaults,
      name: 'Eating out',
      limitCents: 6000,
      period: 'week',
      categoryIds: [eatingOut.id],
    });
  }
  saveLoan(null, {
    direction: 'lent',
    person: 'Sam',
    amountCents: 5000,
    repayCents: null,
    occurredAt: daysAgo(4),
    dueAt: daysAgo(-10),
    note: 'Concert ticket',
  });
}
