import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch } from 'react-native';

import { Button } from '@/components/button';
import { DateTimeButton } from '@/components/date-time-button';
import { Field } from '@/components/field';
import { AmountInput, closeForm, FormRow, FormScreen } from '@/components/form-screen';
import { Section } from '@/components/section';
import { deleteGoal, getGoal, saveGoal } from '@/db/goals';
import { confirmDestructive } from '@/lib/confirm';
import { addDays } from '@/lib/dates';
import { amountInput, parseAmount } from '@/lib/money';
import { useTheme } from '@/theme/theme';

export default function EditGoalScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const [goal] = useState(() => (id === null ? undefined : getGoal(id)));

  const [name, setName] = useState(goal?.name ?? '');
  const [amount, setAmount] = useState(goal ? amountInput(goal.targetCents) : '');
  const [dueAt, setDueAt] = useState<Date | null>(goal?.dueAt ?? null);
  const cents = parseAmount(amount);

  if (id !== null && !goal) return <Redirect href="/goals" />;

  return (
    <FormScreen
      heading={goal ? 'Edit goal' : 'New goal'}
      saveLabel={goal ? 'Save changes' : 'Save goal'}
      missing={!name.trim() ? 'Enter a name' : cents === null ? 'Enter how much you need' : null}
      onSave={() => {
        if (cents === null) return;
        saveGoal(id, { name: name.trim(), targetCents: cents, dueAt });
        closeForm();
      }}>
      <Section title="What are you saving for?">
        <Field accessibilityLabel="Goal name" placeholder="e.g. Vacation" value={name} onChangeText={setName} />
      </Section>
      <Section title="How much do you need?">
        <AmountInput value={amount} onChangeText={setAmount} />
      </Section>
      <Section title="Date">
        <FormRow label="Has a date">
          <Switch
            accessibilityLabel="Has a date"
            value={dueAt !== null}
            onValueChange={(on) => setDueAt(on ? addDays(new Date(), 90) : null)}
            trackColor={{ true: colors.accent, false: colors.raised }}
            thumbColor="#FFFFFF"
          />
        </FormRow>
        {dueAt && (
          <FormRow label="Reach it by">
            <DateTimeButton mode="date" allowFuture value={dueAt} onChange={setDueAt} />
          </FormRow>
        )}
      </Section>
      {id !== null && (
        <Button
          variant="danger"
          label="Delete goal"
          onPress={() =>
            confirmDestructive({
              title: 'Delete this goal?',
              message: 'Its history is deleted too. Your balance does not change.',
              action: 'Delete',
              onConfirm: () => {
                deleteGoal(id);
                router.dismissTo('/goals');
              },
            })
          }
        />
      )}
    </FormScreen>
  );
}
