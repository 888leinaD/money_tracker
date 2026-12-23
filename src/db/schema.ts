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
    /** The repeat that created it. Stopping the repeat keeps the transaction. */
    recurringId: integer('recurring_id').references(() => recurring.id, {
      onDelete: 'set null',
    }),
    /** The receipt photo's id in the phone's gallery, in the Bloceq album (older photos: money_tracker). */
    photoId: text('photo_id'),
    /** Where to load the photo from. Kept with the id, because a gallery id alone can't be shown. */
    photoUri: text('photo_uri'),
  },
  (t) => [index('transactions_occurred_at').on(t.occurredAt), index('transactions_category').on(t.categoryId)]
);

/** Something saved up for, like a vacation. Money put toward it does not change the balance. */
export const goals = sqliteTable('goals', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  targetCents: integer('target_cents').notNull(),
  /** When it should be reached, if ever. */
  dueAt: integer('due_at', { mode: 'timestamp_ms' }),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export const goalDeposits = sqliteTable(
  'goal_deposits',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    goalId: integer('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    /** Positive when money was put in, negative when it was taken out. */
    amountCents: integer('amount_cents').notNull(),
    occurredAt: integer('occurred_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [index('goal_deposits_goal').on(t.goalId)]
);

/** A stretch of work, from clocking in to clocking out. */
export const workEntries = sqliteTable(
  'work_entries',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    startedAt: integer('started_at', { mode: 'timestamp_ms' }).notNull(),
    /** Null while still clocked in. A planned end in the future means the shift is still going. */
    endedAt: integer('ended_at', { mode: 'timestamp_ms' }),
    /** Unpaid break, taken off the time worked. */
    breakMinutes: integer('break_minutes').notNull().default(0),
    note: text(),
    /** Filled in from the usual hours rather than clocked. */
    isAutomatic: integer('is_automatic', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('work_entries_started_at').on(t.startedAt)]
);

/** A day not worked on purpose: vacation, sick, a public holiday or another day off. */
export const workDaysOff = sqliteTable(
  'work_days_off',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    /** Midnight at the start of the day, local time. */
    day: integer({ mode: 'timestamp_ms' }).notNull(),
    type: text({ enum: ['vacation', 'sick', 'holiday', 'other'] }).notNull(),
    note: text(),
  },
  (t) => [uniqueIndex('work_days_off_day').on(t.day)]
);

/** A transaction you add often, filled in with one tap. */
export const favorites = sqliteTable('favorites', {
  id: integer().primaryKey({ autoIncrement: true }),
  place: text(),
  note: text(),
  /** Signed whole cents, like a transaction. Null leaves the amount to type in. */
  amountCents: integer('amount_cents'),
  categoryId: integer('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'restrict' }),
  /** Tag names as a JSON array. They are created when the transaction is saved. */
  tags: text({ mode: 'json' }).$type<string[]>().notNull().default([]),
});

/**
 * Parts of one transaction, e.g. the lines of a shop receipt, each in its own category.
 * Whatever the items don't cover stays in the transaction's own category.
 */
export const transactionItems = sqliteTable(
  'transaction_items',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    transactionId: integer('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    /** Whole cents, always positive. The sign comes from the transaction. */
    amountCents: integer('amount_cents').notNull(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
  },
  (t) => [
    index('transaction_items_transaction').on(t.transactionId),
    index('transaction_items_category').on(t.categoryId),
  ]
);

/** A transaction that comes back every week, month or year, such as rent or a salary. */
export const recurring = sqliteTable('recurring', {
  id: integer().primaryKey({ autoIncrement: true }),
  place: text(),
  note: text(),
  /** Signed whole cents, like a transaction. */
  amountCents: integer('amount_cents').notNull(),
  categoryId: integer('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'restrict' }),
  interval: text({ enum: ['week', 'month', 'year'] }).notNull(),
  /** The first one. Later ones keep its weekday, day of the month and time. */
  startsAt: integer('starts_at', { mode: 'timestamp_ms' }).notNull(),
  /** How many have been added so far. The next one is number `count`, counting from 0. */
  count: integer().notNull().default(0),
});

export const recurringTags = sqliteTable(
  'recurring_tags',
  {
    recurringId: integer('recurring_id')
      .notNull()
      .references(() => recurring.id, { onDelete: 'cascade' }),
    tagId: integer('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.recurringId, t.tagId] })]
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
  tagMatch: text('tag_match', { enum: ['any', 'all'] })
    .notNull()
    .default('any'),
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
  /** What should come back, when it is not the same as what was lent, e.g. 110 for 100. */
  repayCents: integer('repay_cents'),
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
    note: text(),
  },
  (t) => [index('loan_payments_loan').on(t.loanId)]
);

export const budgetRelations = relations(budgets, ({ many }) => ({
  budgetCategories: many(budgetCategories),
  budgetTags: many(budgetTags),
}));

export const budgetCategoryRelations = relations(budgetCategories, ({ one }) => ({
  budget: one(budgets, {
    fields: [budgetCategories.budgetId],
    references: [budgets.id],
  }),
  category: one(categories, {
    fields: [budgetCategories.categoryId],
    references: [categories.id],
  }),
}));

export const budgetTagRelations = relations(budgetTags, ({ one }) => ({
  budget: one(budgets, {
    fields: [budgetTags.budgetId],
    references: [budgets.id],
  }),
  tag: one(tags, { fields: [budgetTags.tagId], references: [tags.id] }),
}));

export const loanRelations = relations(loans, ({ many }) => ({
  payments: many(loanPayments),
}));

export const loanPaymentRelations = relations(loanPayments, ({ one }) => ({
  loan: one(loans, { fields: [loanPayments.loanId], references: [loans.id] }),
}));

export const transactionRelations = relations(transactions, ({ one, many }) => ({
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
  transactionTags: many(transactionTags),
  items: many(transactionItems),
  recurring: one(recurring, {
    fields: [transactions.recurringId],
    references: [recurring.id],
  }),
}));

export const transactionItemRelations = relations(transactionItems, ({ one }) => ({
  transaction: one(transactions, {
    fields: [transactionItems.transactionId],
    references: [transactions.id],
  }),
  category: one(categories, {
    fields: [transactionItems.categoryId],
    references: [categories.id],
  }),
}));

export const recurringRelations = relations(recurring, ({ one, many }) => ({
  category: one(categories, {
    fields: [recurring.categoryId],
    references: [categories.id],
  }),
  recurringTags: many(recurringTags),
}));

export const recurringTagRelations = relations(recurringTags, ({ one }) => ({
  recurring: one(recurring, {
    fields: [recurringTags.recurringId],
    references: [recurring.id],
  }),
  tag: one(tags, { fields: [recurringTags.tagId], references: [tags.id] }),
}));

export const goalRelations = relations(goals, ({ many }) => ({
  deposits: many(goalDeposits),
}));

export const goalDepositRelations = relations(goalDeposits, ({ one }) => ({
  goal: one(goals, { fields: [goalDeposits.goalId], references: [goals.id] }),
}));

export const favoriteRelations = relations(favorites, ({ one }) => ({
  category: one(categories, { fields: [favorites.categoryId], references: [categories.id] }),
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
export type Interval = (typeof recurring.$inferSelect)['interval'];
export type WorkEntry = typeof workEntries.$inferSelect;
export type DayOff = typeof workDaysOff.$inferSelect;
export type DayOffType = DayOff['type'];
export type LoanDirection = (typeof loans.$inferSelect)['direction'];
