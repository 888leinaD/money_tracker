import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch } from 'react-native';

import { Button } from '@/components/button';
import { DateTimeButton } from '@/components/date-time-button';
import { Field } from '@/components/field';
import { AmountInput, closeForm, FormRow, FormScreen } from '@/components/form-screen';
import { Section } from '@/components/section';
import { Segmented } from '@/components/segmented';
import { deleteLoan, getLoan, saveLoan } from '@/db/loans';
import type { LoanDirection } from '@/db/schema';
import { confirmDestructive } from '@/lib/confirm';
import { addDays } from '@/lib/dates';
import { amountInput, parseAmount } from '@/lib/money';
import { useTheme } from '@/theme/theme';

export default function EditLoanScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const [loan] = useState(() => (id === null ? undefined : getLoan(id)));

  const [direction, setDirection] = useState<LoanDirection>(loan?.direction ?? 'lent');
  const [amount, setAmount] = useState(loan ? amountInput(loan.amountCents) : '');
  const [person, setPerson] = useState(loan?.person ?? '');
  const [occurredAt, setOccurredAt] = useState(loan?.occurredAt ?? new Date());
  const [dueAt, setDueAt] = useState<Date | null>(loan?.dueAt ?? null);
  const [note, setNote] = useState(loan?.note ?? '');
  const cents = parseAmount(amount);

  if (id !== null && !loan) return <Redirect href="/lending" />;

  return (
    <FormScreen
      heading={loan ? 'Edit loan' : 'New loan'}
      saveLabel={loan ? 'Save changes' : 'Save loan'}
      missing={cents === null ? 'Enter an amount' : !person.trim() ? 'Enter a person' : null}
      onSave={() => {
        if (cents === null) return;
        saveLoan(id, {
          direction,
          person: person.trim(),
          amountCents: cents,
          occurredAt,
          dueAt,
          note: note.trim() || null,
        });
        closeForm();
      }}>
      <Segmented
        options={[
          { value: 'lent', label: 'I lent' },
          { value: 'borrowed', label: 'I borrowed' },
        ]}
        value={direction}
        onChange={setDirection}
      />
      <AmountInput autoFocus={!loan} value={amount} onChangeText={setAmount} />
      <Section title={direction === 'lent' ? 'Who did you lend to?' : 'Who did you borrow from?'}>
        <Field accessibilityLabel="Person" placeholder="Name" value={person} onChangeText={setPerson} />
      </Section>
      <Section title="Dates">
        <FormRow label={direction === 'lent' ? 'Lent on' : 'Borrowed on'}>
          <DateTimeButton mode="date" value={occurredAt} onChange={setOccurredAt} />
        </FormRow>
        <FormRow label="Has a due date">
          <Switch
            accessibilityLabel="Has a due date"
            value={dueAt !== null}
            onValueChange={(on) => setDueAt(on ? addDays(new Date(), 14) : null)}
            trackColor={{ true: colors.accent, false: colors.raised }}
            thumbColor="#FFFFFF"
          />
        </FormRow>
        {dueAt && (
          <FormRow label="Due on">
            <DateTimeButton mode="date" allowFuture value={dueAt} onChange={setDueAt} />
          </FormRow>
        )}
      </Section>
      <Section title="Note">
        <Field accessibilityLabel="Note" placeholder="Add a note" value={note} onChangeText={setNote} />
      </Section>
      {id !== null && (
        <Button
          variant="danger"
          label="Delete loan"
          onPress={() =>
            confirmDestructive({
              title: 'Delete this loan?',
              message: 'Its payments are deleted too, and your balance no longer counts it.',
              action: 'Delete',
              onConfirm: () => {
                deleteLoan(id);
                router.dismissTo('/lending');
              },
            })
          }
        />
      )}
    </FormScreen>
  );
}
