import { View } from 'react-native';

import type { Goal } from '@/db/goals';
import { days, daysBetween, shortDate } from '@/lib/dates';

export function goalDueText(goal: Pick<Goal, 'dueAt' | 'leftCents'>) {
  if (goal.leftCents === 0) return 'Reached';
  if (!goal.dueAt) return 'No date';
  const left = daysBetween(new Date(), goal.dueAt);
  if (left < 0) return `Was due on ${shortDate(goal.dueAt)}`;
  return left === 0 ? 'Due today' : `${days(left)} left · ${shortDate(goal.dueAt)}`;
}

export function GoalBar({ goal }: { goal: Pick<Goal, 'savedCents' | 'targetCents' | 'leftCents'> }) {
  return (
    <View className="h-3 overflow-hidden rounded-full bg-raised">
      <View
        className={goal.leftCents === 0 ? 'h-full rounded-full bg-positive' : 'h-full rounded-full bg-accent'}
        style={{ width: `${Math.min(goal.savedCents / goal.targetCents, 1) * 100}%` }}
      />
    </View>
  );
}
