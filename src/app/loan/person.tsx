import { router, useLocalSearchParams } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { getLoans, groupByPerson, personKey } from '@/db/loans';
import { useDbQuery } from '@/db/use-db-query';
import { dayLabel } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { useMoney } from '@/lib/money';

type Event = {
  key: string;
  loanId: number;
  at: Date;
  title: string;
  note: string | null;
  cents: number;
  /** Money that came to you. */
  incoming: boolean;
};

/** Everything lent to and borrowed from one person, with totals and the full history. */
export default function PersonScreen() {
  const name = useLocalSearchParams<{ name: string }>().name ?? '';
  const money = useMoney();
  const person = useDbQuery(
    async () => groupByPerson(await getLoans()).find((p) => p.key === personKey(name)) ?? null,
    [name]
  );

  if (person === undefined) return <View className="flex-1 bg-bg" />;

  const events: Event[] = (person?.loans ?? [])
    .flatMap((loan) => {
      const lent = loan.direction === 'lent';
      return [
        {
          key: `loan-${loan.id}`,
          loanId: loan.id,
          at: loan.occurredAt,
          title: lent ? t('You lent') : t('You borrowed'),
          note: loan.note,
          cents: loan.amountCents,
          incoming: !lent,
        },
        ...loan.payments.map((payment) => ({
          key: `payment-${payment.id}`,
          loanId: loan.id,
          at: payment.occurredAt,
          title: lent ? t('Paid you back') : t('You paid back'),
          note: payment.note,
          cents: payment.amountCents,
          incoming: lent,
        })),
      ];
    })
    .sort((a, b) => b.at.getTime() - a.at.getTime());

  const title = person?.name ?? name;
  const net = person?.netCents ?? 0;

  return (
    <Page
      title={title}
      actions={
        <IconButton
          label={t('New loan with {name}', { name: title })}
          Icon={Plus}
          onPress={() => router.push({ pathname: '/loan/edit', params: { person: title } })}
        />
      }>
      <Card>
        <AppText tone="muted" className="text-sm">
          {net > 0
            ? t('{name} owes you', { name: title })
            : net < 0
              ? t('You owe {name}', { name: title })
              : t('You are even')}
        </AppText>
        <AppText
          weight="strong"
          tone={net > 0 ? 'positive' : net < 0 ? 'negative' : 'content'}
          adjustsFontSizeToFit
          numberOfLines={1}
          className="pt-1 text-4xl">
          {money(Math.abs(net))}
        </AppText>
      </Card>
      {person && (
        <View className="flex-row gap-4">
          <Totals title={t('You lent')} total={person.lentCents} back={person.gotBackCents} backLabel={t('Got back')} />
          <Totals
            title={t('You borrowed')}
            total={person.borrowedCents}
            back={person.paidBackCents}
            backLabel={t('Paid back')}
          />
        </View>
      )}
      <Card>
        <AppText weight="semi" accessibilityRole="header" className="pb-2 text-lg">
          {t('History')}
        </AppText>
        {events.length === 0 && (
          <AppText tone="muted" className="text-base">
            {t('Nothing here.')}
          </AppText>
        )}
        {events.map((event) => (
          <Pressable
            key={event.key}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/loan/[id]', params: { id: event.loanId } })}
            className="flex-row items-center gap-3 py-2.5 active:opacity-60">
            <View className="flex-1 gap-0.5">
              <AppText weight="medium" className="text-base">
                {event.title}
              </AppText>
              <AppText tone="muted" numberOfLines={2} className="text-sm">
                {dayLabel(event.at)}
                {event.note ? ` · ${event.note}` : ''}
              </AppText>
            </View>
            <AppText weight="semi" tone={event.incoming ? 'positive' : 'content'} className="text-base">
              {money(event.incoming ? event.cents : -event.cents, { sign: true })}
            </AppText>
          </Pressable>
        ))}
      </Card>
    </Page>
  );
}

function Totals({ title, total, back, backLabel }: { title: string; total: number; back: number; backLabel: string }) {
  const money = useMoney();
  return (
    <View className="flex-1 gap-1 rounded-3xl border border-line bg-surface p-5">
      <AppText tone="muted" className="text-sm">
        {title}
      </AppText>
      <AppText weight="strong" adjustsFontSizeToFit numberOfLines={1} className="text-xl">
        {money(total)}
      </AppText>
      <AppText tone="muted" numberOfLines={1} className="text-sm">
        {backLabel}: {money(back)}
      </AppText>
    </View>
  );
}
