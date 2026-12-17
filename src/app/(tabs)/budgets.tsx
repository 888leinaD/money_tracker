import { router } from 'expo-router';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BudgetCard } from '@/components/budget-card';
import { Button } from '@/components/button';
import { Card, Screen } from '@/components/screen';
import { getBudgets } from '@/db/budgets';
import { useDbQuery } from '@/db/use-db-query';

export default function BudgetsScreen() {
  const budgets = useDbQuery(getBudgets);
  if (!budgets) return <View className="flex-1 bg-bg" />;
  const hasDefault = budgets.some((budget) => budget.isDefault);

  return (
    <Screen title="Budgets">
      <Button label="New budget" onPress={() => router.push('/budget/edit')} />
      {!hasDefault && (
        <Card>
          <AppText weight="semi" className="text-lg">
            Monthly budget
          </AppText>
          <AppText tone="muted" className="pb-4 pt-1 text-base">
            Your default budget. It counts all spending in a month.
          </AppText>
          <Button
            variant="secondary"
            label="Set monthly budget"
            onPress={() => router.push({ pathname: '/budget/edit', params: { kind: 'default' } })}
          />
        </Card>
      )}
      {budgets.map((budget) => (
        <BudgetCard
          key={budget.id}
          budget={budget}
          spent={budget.spent}
          onPress={() => router.push({ pathname: '/budget/[id]', params: { id: budget.id } })}
        />
      ))}
      {budgets.every((budget) => budget.isDefault) && (
        <AppText tone="muted" className="px-2 text-base">
          Create budgets for what you want to keep an eye on: a category like Eating out, a tag like #with-friends, or
          both together.
        </AppText>
      )}
    </Screen>
  );
}
