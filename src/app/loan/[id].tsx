import { Redirect, router, useLocalSearchParams } from 'expo-router';
import Pencil from 'lucide-react-native/icons/pencil';
import Trash from 'lucide-react-native/icons/trash-2';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { DateTimeButton } from '@/components/date-time-button';
import { AmountInput, FormRow } from '@/components/form-screen';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { addLoanPayment, deleteLoanPayment, getLoan, type Loan } from '@/db/loans';
import { useDbQuery } from '@/db/use-db-query';
import { confirmDestructive } from '@/lib/confirm';
import { dayLabel, shortDate } from '@/lib/dates';
import { amountInput, parseAmount, useMoney } from '@/lib/money';

export default function LoanScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const money = useMoney();
  const [paying, setPaying] = useState(false);
  const data = useDbQuery(async () => ({ loan: getLoan(id) }), [id]);

  if (!data) return <View className="flex-1 bg-bg" />;
  const { loan } = data;
  if (!loan) return <Redirect href="/lending" />;

  return (
    <Page
      title={loan.person}
      actions={
        <IconButton
          label="Edit loan"
          Icon={Pencil}
          onPress={() => router.push({ pathname: '/loan/edit', params: { id } })}
        />
      }>
      <Card>
        <AppText tone="muted" className="text-sm">
          {loan.leftCents === 0 ? 'Paid back' : loan.direction === 'lent' ? 'Still owed to you' : 'You still owe'}
        </AppText>
        <AppText weight="strong" adjustsFontSizeToFit numberOfLines={1} className="pb-4 pt-1 text-4xl">
          {money(loan.leftCents)}
        </AppText>
        <View className="h-3 overflow-hidden rounded-full bg-raised">
          <View
            className="h-full rounded-full bg-positive"
            style={{ width: `${Math.min(loan.paidCents / loan.amountCents, 1) * 100}%` }}
          />
        </View>
        <AppText tone="muted" className="pt-3 text-sm">
          {money(loan.paidCents)} of {money(loan.amountCents)} paid back
        </AppText>
        {loan.leftCents > 0 && <Button className="mt-5" label="Add payment" onPress={() => setPaying(true)} />}
      </Card>
      <Card>
        <AppText className="text-base">
          {loan.direction === 'lent' ? 'Lent on' : 'Borrowed on'} {shortDate(loan.occurredAt)}
        </AppText>
        {loan.dueAt && <AppText className="pt-1 text-base">Due on {shortDate(loan.dueAt)}</AppText>}
        {loan.note && (
          <AppText tone="muted" className="pt-1 text-base">
            {loan.note}
          </AppText>
        )}
      </Card>
      {loan.payments.length > 0 && (
        <Card>
          <AppText weight="semi" accessibilityRole="header" className="pb-2 text-lg">
            Payments
          </AppText>
          {loan.payments.map((payment) => (
            <View key={payment.id} className="flex-row items-center gap-3 py-1">
              <View className="flex-1">
                <AppText weight="medium" className="text-base">
                  {money(payment.amountCents)}
                </AppText>
                <AppText tone="muted" className="text-sm">
                  {dayLabel(payment.occurredAt)}
                </AppText>
              </View>
              <IconButton
                label="Delete payment"
                Icon={Trash}
                onPress={() =>
                  confirmDestructive({
                    title: 'Delete this payment?',
                    message: `${money(payment.amountCents)} will count as not paid back.`,
                    action: 'Delete',
                    onConfirm: () => deleteLoanPayment(payment.id),
                  })
                }
              />
            </View>
          ))}
        </Card>
      )}
      {paying && <PaymentSheet loan={loan} onClose={() => setPaying(false)} />}
    </Page>
  );
}

/** Starts with everything that is left, so paying back in full is one tap. */
function PaymentSheet({ loan, onClose }: { loan: Loan; onClose: () => void }) {
  const [amount, setAmount] = useState(amountInput(loan.leftCents));
  const [date, setDate] = useState(new Date());
  const cents = parseAmount(amount);
  const tooMuch = cents !== null && cents > loan.leftCents;

  return (
    <Sheet visible onClose={onClose} title="Add payment">
      <View className="gap-3 px-5">
        <AmountInput value={amount} onChangeText={setAmount} />
        <FormRow label="Paid on">
          <DateTimeButton mode="date" value={date} onChange={setDate} />
        </FormRow>
        <Button
          label={cents === null ? 'Enter an amount' : tooMuch ? 'More than what is left' : 'Save payment'}
          disabled={cents === null || tooMuch}
          onPress={() => {
            if (cents === null) return;
            addLoanPayment(loan.id, cents, date);
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}
