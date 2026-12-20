import { router } from 'expo-router';
import Moon from 'lucide-react-native/icons/moon';
import Sun from 'lucide-react-native/icons/sun';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BudgetCard } from '@/components/budget-card';
import { Button } from '@/components/button';
import { ClockCard } from '@/components/clock-card';
import { IconButton } from '@/components/icon-button';
import { Card, Screen } from '@/components/screen';
import { TextLink } from '@/components/section';
import { TransactionRow } from '@/components/transaction-row';
import { getBudgets } from '@/db/budgets';
import { getSummary, getTransactions } from '@/db/queries';
import { useDbQuery } from '@/db/use-db-query';
import { greeting } from '@/lib/dates';
import { emptyFilter } from '@/lib/filter';
import { useMoney } from '@/lib/money';
import { useSettings } from '@/lib/settings';
import { useTheme } from '@/theme/theme';

export default function HomeScreen() {
  const { isDark } = useTheme();
  const setTheme = useSettings((s) => s.setTheme);
  const workEnabled = useSettings((s) => s.work.enabled);
  const summary = useDbQuery(getSummary);
  const budgets = useDbQuery(getBudgets);
  const recent = useDbQuery(() => getTransactions(emptyFilter, 8));

  // All from the local database within milliseconds, so there is no spinner.
  if (!summary || !budgets || !recent) return <View className="flex-1 bg-bg" />;
  const monthly = budgets.find((budget) => budget.isDefault);

  return (
    <Screen
      title="My finances"
      eyebrow={greeting()}
      actions={
        <IconButton
          label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          Icon={isDark ? Sun : Moon}
          onPress={() => setTheme(isDark ? 'light' : 'dark')}
        />
      }>
      <BalanceCard {...summary} />
      {workEnabled && <ClockCard showLink />}
      {monthly ? (
        <BudgetCard
          budget={monthly}
          spent={monthly.spent}
          onPress={() => router.push({ pathname: '/budget/[id]', params: { id: monthly.id } })}
        />
      ) : (
        <Card>
          <AppText weight="semi" className="text-lg">
            Monthly budget
          </AppText>
          <AppText tone="muted" className="pb-4 pt-1 text-base">
            Set a limit for the month to see how much is left.
          </AppText>
          <Button
            variant="secondary"
            label="Set monthly budget"
            onPress={() => router.push({ pathname: '/budget/edit', params: { kind: 'default' } })}
          />
        </Card>
      )}
      <Card>
        <View className="flex-row items-center justify-between pb-2">
          <AppText weight="semi" accessibilityRole="header" className="text-lg">
            Recent activity
          </AppText>
          {recent.length > 0 && <TextLink label="See all" onPress={() => router.push('/transactions')} />}
        </View>
        {recent.length > 0 ? (
          recent.map((item) => <TransactionRow key={item.id} item={item} />)
        ) : (
          <AppText tone="muted" className="py-4 text-base">
            Nothing here yet. Add your first transaction and it will show up here.
          </AppText>
        )}
      </Card>
    </Screen>
  );
}

type BalanceProps = { balance: number; balanceBefore: number; onLoan: number };

function BalanceCard({ balance, balanceBefore, onLoan }: BalanceProps) {
  const money = useMoney();
  const change = balance - balanceBefore;
  const [whole, cents] = money(balance).split('.');
  return (
    <Card>
      <AppText tone="muted" className="text-sm">
        Total balance
      </AppText>
      <AppText weight="strong" adjustsFontSizeToFit numberOfLines={1} className="pt-1 text-5xl">
        {whole}
        {cents && (
          <AppText weight="strong" tone="muted" className="text-5xl">
            .{cents}
          </AppText>
        )}
      </AppText>
      <AppText
        weight="medium"
        tone={change > 0 ? 'positive' : change < 0 ? 'negative' : 'muted'}
        className="pt-1 text-sm">
        {money(change, { sign: true })} this month
      </AppText>
      {onLoan !== 0 && (
        <AppText tone="muted" className="pt-1 text-sm">
          {onLoan < 0 ? `${money(-onLoan)} lent out is not included` : `Includes ${money(onLoan)} you owe`}
        </AppText>
      )}
      <View className="flex-row gap-3 pt-5">
        <Button className="flex-1" label="Add expense" onPress={() => router.push('/add')} />
        <Button
          className="flex-1"
          variant="secondary"
          label="Add income"
          onPress={() => router.push({ pathname: '/add', params: { kind: 'income' } })}
        />
      </View>
    </Card>
  );
}
