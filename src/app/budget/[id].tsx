import { Redirect, router, useLocalSearchParams } from 'expo-router';
import ChartColumn from 'lucide-react-native/icons/chart-column';
import Pencil from 'lucide-react-native/icons/pencil';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { BudgetProgress, budgetName, describeBudget } from '@/components/budget-card';
import { IconButton } from '@/components/icon-button';
import { PageHeader } from '@/components/page';
import { Card } from '@/components/screen';
import { Stepper } from '@/components/stepper';
import { TransactionRow } from '@/components/transaction-row';
import { budgetFilter, budgetRange, getBudget } from '@/db/budgets';
import { getTransactions } from '@/db/queries';
import { useDbQuery } from '@/db/use-db-query';
import { t } from '@/lib/i18n';
import { useMoney } from '@/lib/money';
import { rangeLabel } from '@/lib/period';

/** One budget: how much is used, and the transactions that count in it. */
export default function BudgetScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const insets = useSafeAreaInsets();
  const money = useMoney();
  const [offset, setOffset] = useState(0);
  const data = useDbQuery(async () => {
    const budget = getBudget(id);
    return { budget, items: budget ? await getTransactions(budgetFilter(budget, offset)) : [] };
  }, [id, offset]);

  if (!data) return <View className="flex-1 bg-bg" />;
  const { budget, items } = data;
  if (!budget) return <Redirect href="/budgets" />;

  const spent = -items.reduce((sum, item) => sum + item.amountCents, 0);
  const label = rangeLabel(budget.period, offset, budgetRange(budget, offset));

  return (
    <View className="flex-1 bg-bg">
      <PageHeader
        title={budgetName(budget)}
        actions={
          <>
            <IconButton
              label={t('See in Analysis')}
              Icon={ChartColumn}
              // The timestamp makes Analysis start over, even for the same budget.
              onPress={() => router.navigate({ pathname: '/analysis', params: { budget: id, offset, at: Date.now() } })}
            />
            <IconButton
              label={t('Edit budget')}
              Icon={Pencil}
              onPress={() => router.push({ pathname: '/budget/edit', params: { id } })}
            />
          </>
        }
      />
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        className="w-full max-w-xl self-center"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
        renderItem={({ item }) => <TransactionRow item={item} />}
        ListHeaderComponent={
          <View className="gap-4 pb-3">
            <Card>
              <AppText tone="muted" className="text-sm">
                {t('Spent')}
              </AppText>
              <AppText weight="strong" adjustsFontSizeToFit numberOfLines={1} className="pb-4 pt-1 text-4xl">
                {money(spent)}
              </AppText>
              <BudgetProgress
                limitCents={budget.limitCents}
                spent={spent}
                note={t('{percent}% used', { percent: Math.round((spent / budget.limitCents) * 100) })}
              />
            </Card>
            <View className="gap-1">
              <AppText weight="medium" className="text-base">
                {describeBudget(budget)}
              </AppText>
              {budget.description && (
                <AppText tone="muted" className="text-base">
                  {budget.description}
                </AppText>
              )}
            </View>
            {budget.period === 'custom' ? (
              <AppText tone="muted" className="text-base">
                {label}
              </AppText>
            ) : (
              <Stepper
                unit={budget.period}
                onPrevious={() => setOffset(offset - 1)}
                onNext={offset < 0 ? () => setOffset(offset + 1) : undefined}>
                <AppText weight="medium" className="text-base">
                  {label}
                </AppText>
              </Stepper>
            )}
          </View>
        }
        ListEmptyComponent={
          <AppText tone="muted" className="py-4 text-base">
            {t('Nothing counts in this budget yet.')}
          </AppText>
        }
      />
    </View>
  );
}
