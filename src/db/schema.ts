import { relations } from 'drizzle-orm';
import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const categories = sqliteTable(
  'categories',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    name: text().notNull(),
    kind: text({ enum: ['expense', 'income'] }).notNull(),
    icon: text().notNull(),
    color: text().notNull(),
    /** Receives the transactions of a deleted category. One per kind, and it cannot be deleted. */
    isFallback: integer('is_fallback', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [uniqueIndex('categories_kind_name').on(t.kind, t.name)]
);

export const transactions = sqliteTable(
  'transactions',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    /** Where the money went or came from. Empty means the category name is shown instead. */
    place: text(),
    note: text(),
    /** Signed whole cents: negative is money out, positive is money in. */
    amountCents: integer('amount_cents').notNull(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    occurredAt: integer('occurred_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [
    index('transactions_occurred_at').on(t.occurredAt),
    index('transactions_category').on(t.categoryId),
  ]
);

export const tags = sqliteTable('tags', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull().unique(),
});

export const transactionTags = sqliteTable(
  'transaction_tags',
  {
    transactionId: integer('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    tagId: integer('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.transactionId, t.tagId] }), index('transaction_tags_tag').on(t.tagId)]
);

/** A saved filter with a limit. The default budget has no categories or tags and counts everything. */
export const budgets = sqliteTable('budgets', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  description: text(),
  limitCents: integer('limit_cents').notNull(),
  period: text({ enum: ['week', 'month', 'year', 'custom'] }).notNull(),
  /** First and last day, only for a custom period. */
  startsAt: integer('starts_at', { mode: 'timestamp_ms' }),
  endsAt: integer('ends_at', { mode: 'timestamp_ms' }),
  tagMatch: text('tag_match', { enum: ['any', 'all'] }).notNull().default('any'),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
});

export const budgetCategories = sqliteTable(
  'budget_categories',
  {
    budgetId: integer('budget_id')
      .notNull()
      .references(() => budgets.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.budgetId, t.categoryId] })]
);

export const budgetTags = sqliteTable(
  'budget_tags',
  {
    budgetId: integer('budget_id')
      .notNull()
      .references(() => budgets.id, { onDelete: 'cascade' }),
    tagId: integer('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.budgetId, t.tagId] })]
);

export const loans = sqliteTable('loans', {
  id: integer().primaryKey({ autoIncrement: true }),
  direction: text({ enum: ['lent', 'borrowed'] }).notNull(),
  person: text().notNull(),
  amountCents: integer('amount_cents').notNull(),
  occurredAt: integer('occurred_at', { mode: 'timestamp_ms' }).notNull(),
  dueAt: integer('due_at', { mode: 'timestamp_ms' }),
  note: text(),
});

export const loanPayments = sqliteTable(
  'loan_payments',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    loanId: integer('loan_id')
      .notNull()
      .references(() => loans.id, { onDelete: 'cascade' }),
    amountCents: integer('amount_cents').notNull(),
    occurredAt: integer('occurred_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [index('loan_payments_loan').on(t.loanId)]
);

export const budgetRelations = relations(budgets, ({ many }) => ({
  budgetCategories: many(budgetCategories),
  budgetTags: many(budgetTags),
}));

export const budgetCategoryRelations = relations(budgetCategories, ({ one }) => ({
  budget: one(budgets, { fields: [budgetCategories.budgetId], references: [budgets.id] }),
  category: one(categories, { fields: [budgetCategories.categoryId], references: [categories.id] }),
}));

export const budgetTagRelations = relations(budgetTags, ({ one }) => ({
  budget: one(budgets, { fields: [budgetTags.budgetId], references: [budgets.id] }),
  tag: one(tags, { fields: [budgetTags.tagId], references: [tags.id] }),
}));

export const loanRelations = relations(loans, ({ many }) => ({ payments: many(loanPayments) }));

export const loanPaymentRelations = relations(loanPayments, ({ one }) => ({
  loan: one(loans, { fields: [loanPayments.loanId], references: [loans.id] }),
}));

export const transactionRelations = relations(transactions, ({ one, many }) => ({
  category: one(categories, { fields: [transactions.categoryId], references: [categories.id] }),
  transactionTags: many(transactionTags),
}));

export const transactionTagRelations = relations(transactionTags, ({ one }) => ({
  transaction: one(transactions, {
    fields: [transactionTags.transactionId],
    references: [transactions.id],
  }),
  tag: one(tags, { fields: [transactionTags.tagId], references: [tags.id] }),
}));

export type Category = typeof categories.$inferSelect;
export type Kind = Category['kind'];
export type Tag = typeof tags.$inferSelect;
export type LoanDirection = (typeof loans.$inferSelect)['direction'];
