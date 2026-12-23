import { router } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Field } from '@/components/field';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card, PressableCard } from '@/components/screen';
import { getLoans, groupByPerson, type Loan, type Person } from '@/db/loans';
import { useDbQuery } from '@/db/use-db-query';
import { days, daysBetween, shortDate } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { useMoney } from '@/lib/money';
import { fold } from '@/lib/text';

const sumLeft = (loans: Loan[], direction: Loan['direction']) =>
  loans.filter((loan) => loan.direction === direction).reduce((sum, loan) => sum + loan.leftCents, 0);

export default function LendingScreen() {
  const loans = useDbQuery(getLoans);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  if (!loans) return <View className="flex-1 bg-bg" />;
  const typed = fold(query.trim());
  const matches = (name: string) => !typed || fold(name).includes(typed);
  const shown = searching ? loans.filter((loan) => matches(loan.person)) : loans;
  const open = shown.filter((loan) => loan.leftCents > 0);
  const settled = shown.filter((loan) => loan.leftCents === 0);
  const people = searching ? groupByPerson(loans).filter((person) => matches(person.name)) : [];

  const toggleSearch = () => {
    setSearching(!searching);
    setQuery('');
  };

  return (
    <Page
      title={t('Lending')}
      actions={
        <>
          <IconButton
            label={searching ? t('Close search') : t('Search people')}
            Icon={searching ? X : Search}
            onPress={toggleSearch}
          />
          <IconButton label={t('New loan')} Icon={Plus} onPress={() => router.push('/loan/edit')} />
        </>
      }>
      {searching && (
        <>
          <Field
            autoFocus
            accessibilityLabel={t('Search people')}
            placeholder={t('Name')}
            value={query}
            onChangeText={setQuery}
          />
          <Card>
            <AppText weight="semi" accessibilityRole="header" className="pb-1 text-lg">
              {t('People')}
            </AppText>
            {people.length === 0 && (
              <AppText tone="muted" className="py-2 text-base">
                {t('Nobody with that name.')}
              </AppText>
            )}
            {people.map((person) => (
              <PersonRow key={person.key} person={person} />
            ))}
          </Card>
        </>
      )}
      <Card>
        <View className="flex-row gap-4">
          <Total label={t('Owed to you')} cents={sumLeft(loans, 'lent')} />
          <Total label={t('You owe')} cents={sumLeft(loans, 'borrowed')} />
        </View>
      </Card>
      {!searching && loans.length === 0 && (
        <AppText tone="muted" className="px-2 text-base">
          {t(
            'Keep track of money you lent or borrowed. Lent money lowers your balance until it is paid back, and it never counts as spending.'
          )}
        </AppText>
      )}
      {open.map((loan) => (
        <LoanCard key={loan.id} loan={loan} />
      ))}
      {settled.length > 0 && (
        <AppText weight="semi" accessibilityRole="header" className="px-2 pt-2 text-base">
          {t('Paid back')}
        </AppText>
      )}
      {settled.map((loan) => (
        <LoanCard key={loan.id} loan={loan} />
      ))}
    </Page>
  );
}

function PersonRow({ person }: { person: Person }) {
  const money = useMoney();
  const net = person.netCents;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t('Shows everything with this person')}
      onPress={() => router.push({ pathname: '/loan/person', params: { name: person.name } })}
      className="flex-row items-center gap-3 py-2.5 active:opacity-60">
      <View className="flex-1 gap-0.5">
        <AppText weight="semi" numberOfLines={1} className="text-base">
          {person.name}
        </AppText>
        <AppText tone="muted" numberOfLines={1} className="text-sm">
          {t('{count} loans', { count: person.loans.length })}
          {' · '}
          {net > 0 ? t('Owes you') : net < 0 ? t('You owe') : t('Even')}
        </AppText>
      </View>
      <AppText weight="semi" tone={net > 0 ? 'positive' : net < 0 ? 'negative' : 'muted'} className="text-base">
        {money(Math.abs(net))}
      </AppText>
    </Pressable>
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
  if (loan.leftCents === 0) return t('Paid back');
  if (!loan.dueAt) return t('Since {date}', { date: shortDate(loan.occurredAt) });
  const left = daysBetween(new Date(), loan.dueAt);
  if (left < 0) return t('{days} late', { days: days(-left) });
  return left === 0 ? t('Due today') : t('Due in {days}', { days: days(left) });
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
            {loan.direction === 'lent' ? t('You lent') : t('You borrowed')} · {dueText(loan)}
          </AppText>
        </View>
        <AppText weight="semi" className="text-base">
          {money(loan.leftCents > 0 ? loan.leftCents : loan.amountCents)}
        </AppText>
      </View>
    </PressableCard>
  );
}
