import { and, asc, count, desc, eq, inArray, ne } from 'drizzle-orm';

import { fold, normalizeTag } from '@/lib/text';

import { db } from './client';
import {
  budgetCategories,
  budgets,
  budgetTags,
  categories,
  favorites,
  recurring,
  tags,
  transactionItems,
  transactions,
  transactionTags,
  type Category,
  type Kind,
} from './schema';

/** Most used first, "Other" last. Leave out `kind` to get both. */
export async function getCategories(kind?: Kind) {
  const uses = count(transactions.id);
  const rows = await db
    .select({ category: categories, uses })
    .from(categories)
    .leftJoin(transactions, eq(transactions.categoryId, categories.id))
    .where(kind && eq(categories.kind, kind))
    .groupBy(categories.id)
    .orderBy(asc(categories.isFallback), desc(uses), asc(categories.id));
  return rows.map((row) => ({ ...row.category, uses: row.uses }));
}

/** Most used first. */
export function getTags() {
  const uses = count(transactionTags.transactionId);
  return db
    .select({ id: tags.id, name: tags.name, uses })
    .from(tags)
    .leftJoin(transactionTags, eq(transactionTags.tagId, tags.id))
    .groupBy(tags.id)
    .orderBy(desc(uses), asc(tags.name));
}

export type CategoryInput = Pick<Category, 'name' | 'kind' | 'icon' | 'color'>;

/** Returns the category's id, or null when another one already has that name. */
export function saveCategory(id: number | null, input: CategoryInput) {
  const taken = db
    .select()
    .from(categories)
    .where(eq(categories.kind, input.kind))
    .all()
    .some((other) => other.id !== id && fold(other.name) === fold(input.name));
  if (taken) return null;
  if (id === null) return db.insert(categories).values(input).returning({ id: categories.id }).get().id;
  db.update(categories).set(input).where(eq(categories.id, id)).run();
  return id;
}

/** Creates the tag if it is new. The name must not be blank. */
export function ensureTag(input: string) {
  const name = normalizeTag(input);
  db.insert(tags).values({ name }).onConflictDoNothing().run();
  return db.select().from(tags).where(eq(tags.name, name)).get()!;
}

export const findTag = (name: string) => db.select().from(tags).where(eq(tags.name, name)).get();

/** Renames a tag. If the new name is taken, the two tags become one. */
export function renameTag(id: number, input: string) {
  const name = normalizeTag(input);
  db.transaction((tx) => {
    const target = tx
      .select()
      .from(tags)
      .where(and(eq(tags.name, name), ne(tags.id, id)))
      .get();
    if (!target) {
      tx.update(tags).set({ name }).where(eq(tags.id, id)).run();
      return;
    }
    const links = tx.select().from(transactionTags).where(eq(transactionTags.tagId, id)).all();
    if (links.length > 0) {
      tx.insert(transactionTags)
        .values(links.map((link) => ({ ...link, tagId: target.id })))
        .onConflictDoNothing()
        .run();
    }
    const budgetLinks = tx.select().from(budgetTags).where(eq(budgetTags.tagId, id)).all();
    if (budgetLinks.length > 0) {
      tx.insert(budgetTags)
        .values(budgetLinks.map((link) => ({ ...link, tagId: target.id })))
        .onConflictDoNothing()
        .run();
    }
    tx.delete(tags).where(eq(tags.id, id)).run();
  });
}

type Label = { categoryId: number } | { tagId: number };

/** Budgets that track nothing but this label. Without it they would count everything. */
export function budgetsOnlyTracking(label: Label) {
  const links = db.query.budgets
    .findMany({ where: eq(budgets.isDefault, false), with: { budgetCategories: true, budgetTags: true } })
    .sync();
  return links.filter((budget) => {
    const own =
      'tagId' in label
        ? budget.budgetTags.some((link) => link.tagId === label.tagId)
        : budget.budgetCategories.some((link) => link.categoryId === label.categoryId);
    return own && budget.budgetTags.length + budget.budgetCategories.length === 1;
  });
}

/** Deletes a tag, together with the budgets that tracked only this tag. */
export function deleteTag(id: number) {
  const orphans = budgetsOnlyTracking({ tagId: id }).map((budget) => budget.id);
  db.transaction((tx) => {
    tx.delete(budgets).where(inArray(budgets.id, orphans)).run();
    tx.delete(tags).where(eq(tags.id, id)).run();
  });
}

/** Deletes a category and the budgets that tracked only it. Its transactions move to "Other". */
export function deleteCategory(category: Category) {
  const orphans = budgetsOnlyTracking({ categoryId: category.id }).map((budget) => budget.id);
  db.transaction((tx) => {
    const fallback = tx
      .select()
      .from(categories)
      .where(and(eq(categories.kind, category.kind), eq(categories.isFallback, true)))
      .get()!;
    tx.update(transactions).set({ categoryId: fallback.id }).where(eq(transactions.categoryId, category.id)).run();
    tx.update(transactionItems)
      .set({ categoryId: fallback.id })
      .where(eq(transactionItems.categoryId, category.id))
      .run();
    tx.update(recurring).set({ categoryId: fallback.id }).where(eq(recurring.categoryId, category.id)).run();
    tx.update(favorites).set({ categoryId: fallback.id }).where(eq(favorites.categoryId, category.id)).run();
    tx.delete(budgets).where(inArray(budgets.id, orphans)).run();
    tx.delete(budgetCategories).where(eq(budgetCategories.categoryId, category.id)).run();
    tx.delete(categories).where(eq(categories.id, category.id)).run();
  });
}
