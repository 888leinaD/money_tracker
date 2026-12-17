import { asc, eq, inArray } from 'drizzle-orm';

import { occurrence } from '@/lib/repeat';
import { normalizeTag } from '@/lib/text';

export { occurrence };

import { db } from './client';
import { addTransactions, type TransactionInput } from './queries';
import { recurring, recurringTags, tags, transactions, transactionTags, type Interval } from './schema';

/** Stops filling in after this many at once, so a wrong start date can't flood the list. */
const MAX_AT_ONCE = 120;

/**
 * Saves a repeat from its first transaction, adds that transaction with its items, and catches up
 * on any that are due already when the first one is in the past.
 */
export function addRecurring(first: TransactionInput, interval: Interval) {
  const { place, note, amountCents, categoryId, occurredAt, tags: rawTags } = first;
  const id = db.transaction((tx) => {
    const rule = tx
      .insert(recurring)
      .values({ place, note, amountCents, categoryId, interval, startsAt: occurredAt, count: 1 })
      .returning({ id: recurring.id })
      .get();
    const names = [...new Set(rawTags.map(normalizeTag).filter(Boolean))];
    if (names.length > 0) {
      tx.insert(tags)
        .values(names.map((name) => ({ name })))
        .onConflictDoNothing()
        .run();
      const found = tx.select({ id: tags.id }).from(tags).where(inArray(tags.name, names)).all();
      tx.insert(recurringTags)
        .values(found.map((tag) => ({ recurringId: rule.id, tagId: tag.id })))
        .run();
    }
    return rule.id;
  });
  addTransactions([{ ...first, recurringId: id }]);
  addDueRecurring();
}

/** Adds the transactions of every repeat whose date has come. Safe to call often. */
export function addDueRecurring(now = new Date()) {
  const rules = db.query.recurring.findMany({ with: { recurringTags: true } }).sync();
  for (const rule of rules) {
    let count = rule.count;
    const due: Date[] = [];
    while (due.length < MAX_AT_ONCE) {
      const date = occurrence(rule.startsAt, rule.interval, count);
      if (date > now) break;
      due.push(date);
      count += 1;
    }
    if (due.length === 0) continue;
    db.transaction((tx) => {
      for (const occurredAt of due) {
        const { id } = tx
          .insert(transactions)
          .values({
            place: rule.place,
            note: rule.note,
            amountCents: rule.amountCents,
            categoryId: rule.categoryId,
            occurredAt,
            recurringId: rule.id,
          })
          .returning({ id: transactions.id })
          .get();
        if (rule.recurringTags.length > 0) {
          tx.insert(transactionTags)
            .values(rule.recurringTags.map((link) => ({ transactionId: id, tagId: link.tagId })))
            .run();
        }
      }
      tx.update(recurring).set({ count }).where(eq(recurring.id, rule.id)).run();
    });
  }
}

/** Newest first, with when the next one comes. */
export async function getRecurring() {
  const rules = await db.query.recurring.findMany({
    with: { category: true, recurringTags: { with: { tag: true } } },
    orderBy: [asc(recurring.id)],
  });
  return rules.map(({ recurringTags: links, ...rule }) => ({
    ...rule,
    tags: links.map((link) => link.tag.name),
    nextAt: occurrence(rule.startsAt, rule.interval, rule.count),
  }));
}

export type Recurring = Awaited<ReturnType<typeof getRecurring>>[number];

export const getRecurringRule = (id: number) => db.query.recurring.findFirst({ where: eq(recurring.id, id) }).sync();

/** Changes the amount of the ones still to come. Ones already added stay as they are. */
export const setRecurringAmount = (id: number, amountCents: number) =>
  void db.update(recurring).set({ amountCents }).where(eq(recurring.id, id)).run();

/** Stops a repeat. The transactions it already added stay. */
export const stopRecurring = (id: number) => void db.delete(recurring).where(eq(recurring.id, id)).run();
