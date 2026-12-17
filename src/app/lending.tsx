import { router } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card, PressableCard } from '@/components/screen';
import { getLoans, type Loan } from '@/db/loans';
import { useDbQuery } from '@/db/use-db-query';
import { days, daysBetween, shortDate } from '@/lib/dates';
import { useMoney } from '@/lib/money';

const sumLeft = (loans: Loan[], direction: Loan['direction']) =>
  loans.filter((loan) => loan.direction === direction).reduce((sum, loan) => sum + loan.leftCents, 0);

export default function LendingScreen() {
  const loans = useDbQuery(getLoans);
  if (!loans) return <View className="flex-1 bg-bg" />;
  const open = loans.filter((loan) => loan.leftCents > 0);
  const settled = loans.filter((loan) => loan.leftCents === 0);

  return (
    <Page
      title="Lending"
      actions={<IconButton label="New loan" Icon={Plus} onPress={() => router.push('/loan/edit')} />}>
      <Card>
        <View className="flex-row gap-4">
          <Total label="Owed to you" cents={sumLeft(loans, 'lent')} />
          <Total label="You owe" cents={sumLeft(loans, 'borrowed')} />
        </View>
      </Card>
      {loans.length === 0 && (
        <AppText tone="muted" className="px-2 text-base">
          Keep track of money you lent or borrowed. Lent money lowers your balance until it is paid back, and it never
          counts as spending.
        </AppText>
      )}
      {open.map((loan) => (
        <LoanCard key={loan.id} loan={loan} />
      ))}
      {settled.length > 0 && (
        <AppText weight="semi" accessibilityRole="header" className="px-2 pt-2 text-base">
          Paid back
        </AppText>
      )}
      {settled.map((loan) => (
        <LoanCard key={loan.id} loan={loan} />
      ))}
    </Page>
  );
}

function Total({ label, cents }: { label: string; cents: number }) {
  const money = useMoney();
  return (
    <View className="flex-1">
      <AppText tone="muted" className="text-sm">
        {label}
      </AppText>
      <AppText weight="strong" adjustsFontSizeToFit numberOfLines={1} className="pt-1 text-2xl">
        {money(cents)}
      </AppText>
    </View>
  );
}

function dueText(loan: Loan) {
  if (loan.leftCents === 0) return 'Paid back';
  if (!loan.dueAt) return `Since ${shortDate(loan.occurredAt)}`;
  const left = daysBetween(new Date(), loan.dueAt);
  if (left < 0) return `${days(-left)} late`;
  return left === 0 ? 'Due today' : `Due in ${days(left)}`;
}

function LoanCard({ loan }: { loan: Loan }) {
  const money = useMoney();
  const late = loan.leftCents > 0 && loan.dueAt !== null && daysBetween(new Date(), loan.dueAt) < 0;
  return (
    <PressableCard onPress={() => router.push({ pathname: '/loan/[id]', params: { id: loan.id } })}>
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <AppText weight="semi" numberOfLines={1} className="text-base">
            {loan.person}
          </AppText>
          <AppText tone={late ? 'negative' : 'muted'} className="text-sm">
            {loan.direction === 'lent' ? 'You lent' : 'You borrowed'} · {dueText(loan)}
          </AppText>
        </View>
        <AppText weight="semi" className="text-base">
          {money(loan.leftCents > 0 ? loan.leftCents : loan.amountCents)}
        </AppText>
      </View>
    </PressableCard>
  );
}
