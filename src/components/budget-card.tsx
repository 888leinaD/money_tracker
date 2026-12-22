import { View } from 'react-native';

import { budgetRange, type Budget } from '@/db/budgets';
import { cn } from '@/lib/cn';
import { days, daysBetween } from '@/lib/dates';
import { describeFilter } from '@/lib/filter';
import { t } from '@/lib/i18n';
import { useMoney } from '@/lib/money';

import { AppText } from './app-text';
import { PressableCard } from './screen';

const periodNames = () => ({ week: t('Weekly'), month: t('Monthly'), year: t('Yearly'), custom: t('Custom dates') });

/** The monthly budget is saved in English, so its name is translated when shown. */
export const budgetName = (budget: Pick<Budget, 'isDefault' | 'name'>) =>
  budget.isDefault ? t('Monthly budget') : budget.name;

/** "Weekly · Eating out · #with-friends" */
export function describeBudget(budget: Budget) {
  if (budget.isDefault) return t('All spending');
  const labels = describeFilter(
    budget.categories.map((category) => category.name),
    budget.tags.map((tag) => tag.name),
    budget.tagMatch
  );
  return `${periodNames()[budget.period]} · ${labels}`;
}

function timeLeft(budget: Budget) {
  const { from, to } = budgetRange(budget);
  const now = new Date();
  if (now >= to) return t('ended');
  if (now < from) return t('starts in {days}', { days: days(daysBetween(now, from)) });
  const left = days(daysBetween(now, to));
  return budget.period === 'custom' ? t('ends in {days}', { days: left }) : t('resets in {days}', { days: left });
}

type ProgressProps = {
  limitCents: number;
  spent: number;
  /** Extra words after the amounts. */
  note?: string;
};

/** How much of a limit is used, as a bar with the amounts below. */
export function BudgetProgress({ limitCents, spent, note }: ProgressProps) {
  const money = useMoney();
  const used = spent / limitCents;
  const over = spent > limitCents;
  return (
    <View className="gap-3">
      <View className="h-3 overflow-hidden rounded-full bg-raised">
        <View
          className={cn('h-full rounded-full', over ? 'bg-negative' : 'bg-accent')}
          style={{ width: `${Math.min(used, 1) * 100}%` }}
        />
      </View>
      <AppText tone="muted" className="text-sm">
        <AppText weight="semi" tone={over ? 'negative' : 'content'} className="text-sm">
          {money(Math.abs(limitCents - spent))}
        </AppText>{' '}
        {over
          ? t('over {amount}', { amount: money(limitCents) })
          : t('left of {amount}', { amount: money(limitCents) })}
        {note && ` · ${note}`}
      </AppText>
    </View>
  );
}

type CardProps = { budget: Budget; spent: number; onPress: () => void };

export function BudgetCard({ budget, spent, onPress }: CardProps) {
  return (
    <PressableCard accessibilityHint={t('Opens the budget')} onPress={onPress}>
      <View className="flex-row items-baseline justify-between gap-3">
        <AppText weight="semi" numberOfLines={1} className="flex-1 text-lg">
          {budgetName(budget)}
        </AppText>
        <AppText weight="medium" tone={spent > budget.limitCents ? 'negative' : 'muted'} className="text-sm">
          {Math.round((spent / budget.limitCents) * 100)}% used
        </AppText>
      </View>
      <AppText tone="muted" numberOfLines={1} className="pb-3 pt-0.5 text-sm">
        {describeBudget(budget)}
      </AppText>
      <BudgetProgress limitCents={budget.limitCents} spent={spent} note={timeLeft(budget)} />
    </PressableCard>
  );
}
