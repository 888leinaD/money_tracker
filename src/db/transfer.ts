import { categoryColors } from '@/components/category-icon';
import type { CsvTransaction } from '@/lib/csv';
import { emptyFilter } from '@/lib/filter';
import { fold } from '@/lib/text';

import { db } from './client';
import { addTransactions, getTransactions, type TransactionInput, type TransactionItem } from './queries';
import { categories, type Kind } from './schema';

const toCsvRow = (t: TransactionItem): CsvTransaction => ({
  occurredAt: t.occurredAt,
  kind: t.category.kind,
  amountCents: Math.abs(t.amountCents),
  category: t.category.name,
  place: t.place,
  note: t.note,
  tags: t.tags,
  items: t.items.map((item) => ({ name: item.name, amountCents: item.amountCents, category: item.category.name })),
});

/** Everything, oldest first, ready for `transactionsToCsv`. */
export async function getExportRows() {
  const all = await getTransactions(emptyFilter);
  return all.reverse().map(toCsvRow);
}

/** The same minute, amount, category and place count as the same transaction. */
const sameKey = (t: Pick<CsvTransaction, 'occurredAt' | 'kind' | 'amountCents' | 'category' | 'place'>) =>
  [Math.floor(t.occurredAt.getTime() / 60_000), t.kind, t.amountCents, fold(t.category), fold(t.place ?? '')].join('|');

export type ImportPlan = { fresh: CsvTransaction[]; duplicates: number; newCategories: string[] };

/** Works out what an import would add, without changing anything. */
export async function planImport(rows: CsvTransaction[]): Promise<ImportPlan> {
  const existing = new Set((await getExportRows()).map(sameKey));
  const seen = new Set<string>();
  const fresh = rows.filter((row) => {
    const key = sameKey(row);
    if (existing.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const known = new Set(
    db
      .select()
      .from(categories)
      .all()
      .map((c) => `${c.kind}|${fold(c.name)}`)
  );
  const newCategories = new Map<string, string>();
  for (const row of fresh) {
    for (const name of [row.category, ...row.items.map((item) => item.category)]) {
      const key = `${row.kind}|${fold(name)}`;
      if (!known.has(key)) newCategories.set(key, name);
    }
  }
  return { fresh, duplicates: rows.length - fresh.length, newCategories: [...newCategories.values()] };
}

/** Adds the planned transactions, creating the categories they need. */
export function runImport(plan: ImportPlan) {
  const ids = new Map(
    db
      .select()
      .from(categories)
      .all()
      .map((c) => [`${c.kind}|${fold(c.name)}`, c.id])
  );
  let colour = 0;
  const categoryId = (kind: Kind, name: string) => {
    const key = `${kind}|${fold(name)}`;
    const found = ids.get(key);
    if (found) return found;
    const color = categoryColors[colour++ % categoryColors.length];
    const id = db
      .insert(categories)
      .values({ name, kind, icon: 'other', color })
      .returning({ id: categories.id })
      .get().id;
    ids.set(key, id);
    return id;
  };

  const inputs: TransactionInput[] = plan.fresh.map((row) => {
    const inItems = row.items.reduce((sum, item) => sum + item.amountCents, 0);
    return {
      occurredAt: row.occurredAt,
      amountCents: row.kind === 'expense' ? -row.amountCents : row.amountCents,
      categoryId: categoryId(row.kind, row.category),
      place: row.place,
      note: row.note,
      tags: row.tags,
      // Items that add up to more than the transaction can't be right, so they are left out.
      items:
        inItems <= row.amountCents
          ? row.items.map((item) => ({
              name: item.name,
              amountCents: item.amountCents,
              categoryId: categoryId(row.kind, item.category),
            }))
          : [],
    };
  });
  addTransactions(inputs);
  return inputs.length;
}
