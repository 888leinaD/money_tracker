import { router } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { GoalBar, goalDueText } from '@/components/goal-progress';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { PressableCard } from '@/components/screen';
import { getGoals, type Goal } from '@/db/goals';
import { useDbQuery } from '@/db/use-db-query';
import { t } from '@/lib/i18n';
import { useMoney } from '@/lib/money';

const newGoal = () => router.push('/goal/edit');

export default function GoalsScreen() {
  const goals = useDbQuery(getGoals);
  if (!goals) return <View className="flex-1 bg-bg" />;

  return (
    <Page title={t('Goals')} actions={<IconButton label={t('New goal')} Icon={Plus} onPress={newGoal} />}>
      {goals.length === 0 && (
        <>
          <AppText tone="muted" className="px-2 text-base">
            {t(
              "Save up for something, like a vacation or a new phone. Add money to a goal as you put it aside and watch it fill up. Goals don't change your balance."
            )}
          </AppText>
          <Button label={t('New goal')} onPress={newGoal} />
        </>
      )}
      {goals.map((goal) => (
        <GoalCard key={goal.id} goal={goal} />
      ))}
    </Page>
  );
}

function GoalCard({ goal }: { goal: Goal }) {
  const money = useMoney();
  return (
    <PressableCard onPress={() => router.push({ pathname: '/goal/[id]', params: { id: goal.id } })}>
      <View className="flex-row items-baseline justify-between gap-3 pb-3">
        <AppText weight="semi" numberOfLines={1} className="flex-1 text-base">
          {goal.name}
        </AppText>
        <AppText tone="muted" className="text-sm">
          {Math.floor(Math.min(goal.savedCents / goal.targetCents, 1) * 100)}%
        </AppText>
      </View>
      <GoalBar goal={goal} />
      <View className="flex-row justify-between gap-3 pt-3">
        <AppText className="text-sm">
          {money(goal.savedCents)} of {money(goal.targetCents)}
        </AppText>
        <AppText tone="muted" className="text-sm">
          {goalDueText(goal)}
        </AppText>
      </View>
    </PressableCard>
  );
}
