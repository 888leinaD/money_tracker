import { and, count, desc, eq, gte, inArray, lt, or, sql } from 'drizzle-orm';

import type { Filter } from '@/lib/filter';
import { periodRange } from '@/lib/period';
import { countedCents } from '@/lib/parts';
import { normalizeTag } from '@/lib/text';

import { db } from './client';
import { getLoans, loanEffect } from './loans';
import { categories, type Kind, tags, transactionItems, transactions, transactionTags } from './schema';

const amount = transactions.amountCents;

function matches(filter: Filter) {
  const tagged =
    filter.tagIds.length > 0
      ? db
          .select({ id: transactionTags.transactionId })
          .from(transactionTags)
          .where(inArray(transactionTags.tagId, filter.tagIds))
          .groupBy(transactionTags.transactionId)
          .having(gte(count(), filter.tagMatch === 'all' ? filter.tagIds.length : 1))
      : undefined;
  // A transaction is in a category when it or one of its items is.
  const inCategories =
    filter.categoryIds.length > 0
      ? or(
          inArray(transactions.categoryId, filter.categoryIds),
          inArray(
            transactions.id,
            db
              .select({ id: transactionItems.transactionId })
              .from(transactionItems)
              .where(inArray(transactionItems.categoryId, filter.categoryIds))
          )
        )
      : undefined;
  return and(
    inCategories,
    tagged && inArray(transactions.id, tagged),
    filter.kind === 'expense' ? lt(amount, 0) : undefined,
    filter.kind === 'income' ? gte(amount, 0) : undefined,
    filter.from && gte(transactions.occurredAt, filter.from),
    filter.to && lt(transactions.occurredAt, filter.to)
  );
}

/** Spending that counts in the filter. With categories, only the matching items of a split transaction count. */
export async function getSpent(filter: Filter) {
  const items = await getTransactions({ ...filter, kind: 'expense' });
  return items.reduce((sum, item) => sum + countedCents(item, filter.categoryIds), 0);
}

/** Balance including money lent and borrowed, and what it was when this month started. */
export async function getSummary() {
  const monthStart = periodRange('month').from;
  const [row] = await db
    .select({
      now: sql<number>`coalesce(sum(${amount}), 0)`,
      before: sql<number>`coalesce(sum(case when ${lt(transactions.occurredAt, monthStart)} then ${amount} end), 0)`,
    })
    .from(transactions);
  const loans = await getLoans();
  const onLoan = loanEffect(loans);
  return { balance: row.now + onLoan, balanceBefore: row.before + loanEffect(loans, monthStart), onLoan };
}

const withDetails = {
  category: true,
  transactionTags: { with: { tag: true } },
  items: { with: { category: true } },
  recurring: true,
} as const;

const flattenTags = <T extends { transactionTags: { tag: { name: string } }[]; items: { id: number }[] }>({
  transactionTags: links,
  ...row
}: T) => ({ ...row, items: row.items.sort((a, b) => a.id - b.id), tags: links.map((link) => link.tag.name) });

/** Newest first. */
export async function getTransactions(filter: Filter, limit?: number) {
  const rows = await db.query.transactions.findMany({
    with: withDetails,
    where: matches(filter),
    orderBy: [desc(transactions.occurredAt), desc(transactions.id)],
    limit,
  });
  return rows.map(flattenTags);
}

export type TransactionItem = Awaited<ReturnType<typeof getTransactions>>[number];

export function getTransaction(id: number) {
  const row = db.query.transactions.findFirst({ with: withDetails, where: eq(transactions.id, id) }).sync();
  return row && flattenTags(row);
}

export type TransactionInput = {
  place: string | null;
  note: string | null;
  amountCents: number;
  categoryId: number;
  occurredAt: Date;
  tags: string[];
  /** Parts of the transaction, each with its own category. Amounts are positive. */
  items?: ItemInput[];
  recurringId?: number | null;
  /** The receipt photo in the gallery. Leave out to keep the one it has. */
  photoId?: string | null;
  photoUri?: string | null;
};

export type ItemInput = { name: string; amountCents: number; categoryId: number };

function saveItems(tx: Tx, transactionId: number, items: ItemInput[] | undefined) {
  if (!items) return;
  tx.delete(transactionItems).where(eq(transactionItems.transactionId, transactionId)).run();
  if (items.length > 0) {
    tx.insert(transactionItems)
      .values(items.map((item) => ({ ...item, transactionId })))
      .run();
  }
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function linkTags(tx: Tx, transactionId: number, rawTags: string[]) {
  const names = [...new Set(rawTags.map(normalizeTag).filter(Boolean))];
  if (names.length === 0) return;
  tx.insert(tags)
    .values(names.map((name) => ({ name })))
    .onConflictDoNothing()
    .run();
  const found = tx.select({ id: tags.id }).from(tags).where(inArray(tags.name, names)).all();
  tx.insert(transactionTags)
    .values(found.map((tag) => ({ transactionId, tagId: tag.id })))
    .run();
}

export function addTransactions(items: TransactionInput[]) {
  db.transaction((tx) => {
    for (const { tags: rawTags, items: parts, ...values } of items) {
      const { id } = tx.insert(transactions).values(values).returning({ id: transactions.id }).get();
      linkTags(tx, id, rawTags);
      saveItems(tx, id, parts);
    }
  });
}

export function updateTransaction(id: number, { tags: rawTags, items: parts, ...values }: TransactionInput) {
  db.transaction((tx) => {
    tx.update(transactions).set(values).where(eq(transactions.id, id)).run();
    tx.delete(transactionTags).where(eq(transactionTags.transactionId, id)).run();
    linkTags(tx, id, rawTags);
    saveItems(tx, id, parts);
  });
}

/** The category most used at a place, most recent first on a tie. Fills in the category for the next visit. */
export function usualCategory(place: string, kind: Kind): number | null {
  const name = place.trim();
  if (!name) return null;
  const row = db
    .select({ categoryId: transactions.categoryId })
    .from(transactions)
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(and(sql`${transactions.place} = ${name} collate nocase`, eq(categories.kind, kind)))
    .groupBy(transactions.categoryId)
    .orderBy(desc(count()), desc(sql`max(${transactions.occurredAt})`))
    .limit(1)
    .get();
  return row?.categoryId ?? null;
}

export const deleteTransaction = (id: number) => void db.delete(transactions).where(eq(transactions.id, id)).run();

/** Keeps categories, tags and budgets, which are the user's setup rather than their records. */
export const deleteAllTransactions = () => void db.delete(transactions).run();
