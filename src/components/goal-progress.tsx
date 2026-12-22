import { View } from 'react-native';

import type { Goal } from '@/db/goals';
import { days, daysBetween, shortDate } from '@/lib/dates';
import { t } from '@/lib/i18n';

export function goalDueText(goal: Pick<Goal, 'dueAt' | 'leftCents'>) {
  if (goal.leftCents === 0) return t('Reached');
  if (!goal.dueAt) return t('No date');
  const left = daysBetween(new Date(), goal.dueAt);
  if (left < 0) return t('Was due on {date}', { date: shortDate(goal.dueAt) });
  return left === 0 ? t('Due today') : `${t('{days} left', { days: days(left) })} · ${shortDate(goal.dueAt)}`;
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
