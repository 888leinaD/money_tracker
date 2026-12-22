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
import { t } from '@/lib/i18n';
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
      heading={goal ? t('Edit goal') : t('New goal')}
      saveLabel={goal ? t('Save changes') : t('Save goal')}
      missing={!name.trim() ? t('Enter a name') : cents === null ? t('Enter how much you need') : null}
      onSave={() => {
        if (cents === null) return;
        saveGoal(id, { name: name.trim(), targetCents: cents, dueAt });
        closeForm();
      }}>
      <Section title={t('What are you saving for?')}>
        <Field
          accessibilityLabel={t('Goal name')}
          placeholder={t('e.g. Vacation')}
          value={name}
          onChangeText={setName}
        />
      </Section>
      <Section title={t('How much do you need?')}>
        <AmountInput value={amount} onChangeText={setAmount} />
      </Section>
      <Section title={t('Date')}>
        <FormRow label={t('Has a date')}>
          <Switch
            accessibilityLabel={t('Has a date')}
            value={dueAt !== null}
            onValueChange={(on) => setDueAt(on ? addDays(new Date(), 90) : null)}
            trackColor={{ true: colors.accent, false: colors.raised }}
            thumbColor="#FFFFFF"
          />
        </FormRow>
        {dueAt && (
          <FormRow label={t('Reach it by')}>
            <DateTimeButton mode="date" allowFuture value={dueAt} onChange={setDueAt} />
          </FormRow>
        )}
      </Section>
      {id !== null && (
        <Button
          variant="danger"
          label={t('Delete goal')}
          onPress={() =>
            confirmDestructive({
              title: t('Delete this goal?'),
              message: t('Its history is deleted too. Your balance does not change.'),
              action: t('Delete'),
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
