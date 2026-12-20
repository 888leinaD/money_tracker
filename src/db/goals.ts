import { asc, desc, eq } from 'drizzle-orm';

import { db } from './client';
import { goalDeposits, goals } from './schema';

const withTotals = <T extends { targetCents: number; deposits: { amountCents: number }[] }>(goal: T) => {
  const savedCents = Math.max(
    goal.deposits.reduce((sum, deposit) => sum + deposit.amountCents, 0),
    0
  );
  return { ...goal, savedCents, leftCents: Math.max(goal.targetCents - savedCents, 0) };
};

/** Unfinished goals first, then by when they are due. */
export async function getGoals() {
  const rows = await db.query.goals.findMany({ with: { deposits: true }, orderBy: [asc(goals.id)] });
  return rows.map(withTotals).sort((a, b) => {
    const done = Number(a.leftCents === 0) - Number(b.leftCents === 0);
    if (done !== 0) return done;
    return (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity);
  });
}

export function getGoal(id: number) {
  const goal = db.query.goals
    .findFirst({
      where: eq(goals.id, id),
      with: { deposits: { orderBy: [desc(goalDeposits.occurredAt), desc(goalDeposits.id)] } },
    })
    .sync();
  return goal && withTotals(goal);
}

export type Goal = NonNullable<ReturnType<typeof getGoal>>;

export type GoalInput = { name: string; targetCents: number; dueAt: Date | null };

export function saveGoal(id: number | null, input: GoalInput) {
  if (id === null) {
    return db
      .insert(goals)
      .values({ ...input, createdAt: new Date() })
      .returning({ id: goals.id })
      .get().id;
  }
  db.update(goals).set(input).where(eq(goals.id, id)).run();
  return id;
}

export const deleteGoal = (id: number) => void db.delete(goals).where(eq(goals.id, id)).run();

/** Positive puts money in, negative takes it out. */
export const addDeposit = (goalId: number, amountCents: number, occurredAt: Date) =>
  void db.insert(goalDeposits).values({ goalId, amountCents, occurredAt }).run();

export const deleteDeposit = (id: number) => void db.delete(goalDeposits).where(eq(goalDeposits.id, id)).run();
