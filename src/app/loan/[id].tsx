import { Redirect, router, useLocalSearchParams } from 'expo-router';
import Pencil from 'lucide-react-native/icons/pencil';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { DateTimeButton } from '@/components/date-time-button';
import { Field } from '@/components/field';
import { AmountInput, FormRow } from '@/components/form-screen';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { TextLink } from '@/components/section';
import { Sheet } from '@/components/sheet';
import { addLoanPayment, deleteLoanPayment, getLoan, updateLoanPayment, type Loan } from '@/db/loans';
import { useDbQuery } from '@/db/use-db-query';
import { confirmDestructive } from '@/lib/confirm';
import { dayLabel, days, daysBetween, shortDate } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { syncLoanReminders } from '@/lib/loan-reminders';
import { amountInput, parseAmount, useMoney } from '@/lib/money';

type Payment = Loan['payments'][number];

/** A paid-back loan needs no reminder, and a deleted payment may bring one back. */
const resync = () => void syncLoanReminders().catch(() => {});

export default function LoanScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const money = useMoney();
  // `null` is a new payment.
  const [editing, setEditing] = useState<Payment | null | undefined>(undefined);
  const data = useDbQuery(async () => ({ loan: getLoan(id) }), [id]);

  if (!data) return <View className="flex-1 bg-bg" />;
  const { loan } = data;
  if (!loan) return <Redirect href="/lending" />;
  const lent = loan.direction === 'lent';
  const dueIn = loan.dueAt ? daysBetween(new Date(), loan.dueAt) : null;

  const markPaid = () => {
    addLoanPayment(loan.id, { amountCents: loan.leftCents, occurredAt: new Date(), note: null });
    resync();
  };

  return (
    <Page
      title={loan.person}
      actions={
        <IconButton
          label={t('Edit loan')}
          Icon={Pencil}
          onPress={() => router.push({ pathname: '/loan/edit', params: { id } })}
        />
      }>
      <Card>
        <AppText tone="muted" className="text-sm">
          {loan.leftCents === 0 ? t('Paid back') : lent ? t('Still owed to you') : t('You still owe')}
        </AppText>
        <AppText weight="strong" adjustsFontSizeToFit numberOfLines={1} className="pb-4 pt-1 text-4xl">
          {money(loan.leftCents === 0 ? loan.backCents : loan.leftCents)}
        </AppText>
        <View className="h-3 overflow-hidden rounded-full bg-raised">
          <View
            className="h-full rounded-full bg-positive"
            style={{ width: `${Math.min(loan.paidCents / loan.backCents, 1) * 100}%` }}
          />
        </View>
        <AppText tone="muted" className="pt-3 text-sm">
          {t('{paid} of {total} paid back', { paid: money(loan.paidCents), total: money(loan.backCents) })}
        </AppText>
        {loan.leftCents > 0 && (
          <View className="gap-3 pt-5">
            <Button label={t('Mark as paid back')} onPress={markPaid} />
            <Button variant="secondary" label={t('Add payment')} onPress={() => setEditing(null)} />
          </View>
        )}
      </Card>
      <Card>
        <Detail label={lent ? t('You lent') : t('You borrowed')} value={money(loan.amountCents)} />
        {loan.repayCents !== null && (
          <Detail
            label={lent ? t('To get back') : t('To pay back')}
            value={money(loan.repayCents)}
            extra={money(loan.repayCents - loan.amountCents, { sign: true })}
          />
        )}
        <Detail label={lent ? t('Lent on') : t('Borrowed on')} value={shortDate(loan.occurredAt)} />
        {loan.dueAt && (
          <Detail
            label={t('Due on')}
            value={shortDate(loan.dueAt)}
            extra={
              loan.leftCents === 0 || dueIn === null
                ? undefined
                : dueIn < 0
                  ? t('{days} late', { days: days(-dueIn) })
                  : dueIn === 0
                    ? t('Due today')
                    : t('Due in {days}', { days: days(dueIn) })
            }
            late={loan.leftCents > 0 && dueIn !== null && dueIn < 0}
          />
        )}
        <Detail label={lent ? t('You got back') : t('You paid back')} value={money(loan.paidCents)} />
        <Detail label={t('Left to pay back')} value={money(loan.leftCents)} />
        <Detail label={t('Payments')} value={String(loan.payments.length)} />
        {loan.note && (
          <AppText tone="muted" className="pt-3 text-base">
            {loan.note}
          </AppText>
        )}
        <View className="pt-3">
          <TextLink
            label={t('Everything with {name}', { name: loan.person })}
            onPress={() => router.push({ pathname: '/loan/person', params: { name: loan.person } })}
          />
        </View>
      </Card>
      {loan.payments.length > 0 && (
        <Card>
          <AppText weight="semi" accessibilityRole="header" className="pb-2 text-lg">
            {t('Payments')}
          </AppText>
          {loan.payments.map((payment) => (
            <Pressable
              key={payment.id}
              accessibilityRole="button"
              accessibilityHint={t('Change the amount, date or note')}
              onPress={() => setEditing(payment)}
              className="flex-row items-center gap-3 py-2 active:opacity-60">
              <View className="flex-1 gap-0.5">
                <AppText tone="muted" className="text-sm">
                  {dayLabel(payment.occurredAt)}
                </AppText>
                {payment.note && (
                  <AppText numberOfLines={2} className="text-sm">
                    {payment.note}
                  </AppText>
                )}
              </View>
              <AppText weight="semi" tone="positive" className="text-base">
                {money(payment.amountCents)}
              </AppText>
            </Pressable>
          ))}
        </Card>
      )}
      {editing !== undefined && <PaymentSheet loan={loan} payment={editing} onClose={() => setEditing(undefined)} />}
    </Page>
  );
}

function Detail({ label, value, extra, late }: { label: string; value: string; extra?: string; late?: boolean }) {
  return (
    <View className="flex-row items-baseline justify-between gap-3 py-1.5">
      <AppText tone="muted" className="text-base">
        {label}
      </AppText>
      <AppText weight="medium" className="flex-shrink text-right text-base">
        {value}
        {extra && (
          <AppText tone={late ? 'negative' : 'muted'} className="text-sm">
            {'  '}
            {extra}
          </AppText>
        )}
      </AppText>
    </View>
  );
}

/** A new payment starts with everything that is left, so paying back in full is one tap. */
function PaymentSheet({ loan, payment, onClose }: { loan: Loan; payment: Payment | null; onClose: () => void }) {
  const money = useMoney();
  const [amount, setAmount] = useState(amountInput(payment?.amountCents ?? loan.leftCents));
  const [date, setDate] = useState(payment?.occurredAt ?? new Date());
  const [note, setNote] = useState(payment?.note ?? '');
  const cents = parseAmount(amount);
  // Editing a payment frees up its own amount.
  const room = loan.leftCents + (payment?.amountCents ?? 0);
  const tooMuch = cents !== null && cents > room;

  const save = () => {
    if (cents === null) return;
    const input = { amountCents: cents, occurredAt: date, note: note.trim() || null };
    if (payment) updateLoanPayment(payment.id, input);
    else addLoanPayment(loan.id, input);
    resync();
    onClose();
  };

  return (
    <Sheet visible onClose={onClose} title={payment ? t('Edit payment') : t('Add payment')}>
      <View className="gap-3 px-5">
        <AmountInput value={amount} onChangeText={setAmount} />
        <FormRow label={t('Paid on')}>
          <DateTimeButton mode="date" value={date} onChange={setDate} />
        </FormRow>
        <Field accessibilityLabel={t('Note')} placeholder={t('Add a note')} value={note} onChangeText={setNote} />
        <Button
          label={cents === null ? t('Enter an amount') : tooMuch ? t('More than what is left') : t('Save payment')}
          disabled={cents === null || tooMuch}
          onPress={save}
        />
        {payment && (
          <Button
            variant="danger"
            label={t('Delete payment')}
            onPress={() =>
              confirmDestructive({
                title: t('Delete this payment?'),
                message: t('{amount} will count as not paid back.', { amount: money(payment.amountCents) }),
                action: t('Delete'),
                onConfirm: () => {
                  deleteLoanPayment(payment.id);
                  resync();
                  onClose();
                },
              })
            }
          />
        )}
      </View>
    </Sheet>
  );
}
