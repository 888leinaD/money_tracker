import { Redirect, router, useLocalSearchParams } from 'expo-router';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { DateTimeButton } from '@/components/date-time-button';
import { Field } from '@/components/field';
import { AmountInput, closeForm, FormRow, FormScreen } from '@/components/form-screen';
import { Section } from '@/components/section';
import { Segmented } from '@/components/segmented';
import { deleteLoan, getLoan, getLoans, personKey, personNames, saveLoan } from '@/db/loans';
import { useDbQuery } from '@/db/use-db-query';
import type { LoanDirection } from '@/db/schema';
import { confirmDestructive } from '@/lib/confirm';
import { addDays } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { allowLoanReminders, syncLoanReminders } from '@/lib/loan-reminders';
import { amountInput, parseAmount, useMoney } from '@/lib/money';
import { fold } from '@/lib/text';
import { useTheme } from '@/theme/theme';

export default function EditLoanScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ id?: string; person?: string }>();
  const id = params.id ? Number(params.id) : null;
  const [loan] = useState(() => (id === null ? undefined : getLoan(id)));

  const [direction, setDirection] = useState<LoanDirection>(loan?.direction ?? 'lent');
  const [amount, setAmount] = useState(loan ? amountInput(loan.amountCents) : '');
  const [person, setPerson] = useState(loan?.person ?? params.person ?? '');
  const names = useDbQuery(async () => personNames(await getLoans())) ?? [];
  const [occurredAt, setOccurredAt] = useState(loan?.occurredAt ?? new Date());
  const [dueAt, setDueAt] = useState<Date | null>(loan?.dueAt ?? null);
  const [note, setNote] = useState(loan?.note ?? '');
  const [repay, setRepay] = useState(loan?.repayCents != null ? amountInput(loan.repayCents) : '');
  const [moreOpen, setMoreOpen] = useState(loan?.repayCents != null);
  const money = useMoney();
  const cents = parseAmount(amount);
  // Empty means the same as what was lent.
  const repayCents = repay.trim() ? parseAmount(repay) : null;
  const repayInvalid = repay.trim() !== '' && repayCents === null;
  const extra = cents !== null && repayCents !== null ? repayCents - cents : 0;
  const MoreIcon = moreOpen ? ChevronUp : ChevronDown;
  // People you had loans with before, matching what is typed so far.
  const typed = fold(person.trim());
  const suggestions = names
    .filter((name) => personKey(name) !== typed && (!typed || fold(name).includes(typed)))
    .slice(0, 6);

  if (id !== null && !loan) return <Redirect href="/lending" />;

  return (
    <FormScreen
      heading={loan ? t('Edit loan') : t('New loan')}
      saveLabel={loan ? t('Save changes') : t('Save loan')}
      missing={
        cents === null
          ? t('Enter an amount')
          : !person.trim()
            ? t('Enter a person')
            : repayInvalid
              ? t('Check the amount to give back')
              : null
      }
      onSave={() => {
        if (cents === null) return;
        saveLoan(id, {
          direction,
          person: person.trim(),
          amountCents: cents,
          repayCents: repayCents === cents ? null : repayCents,
          occurredAt,
          dueAt,
          note: note.trim() || null,
        });
        // A due date is a reason to ask for notifications; without one there is nothing to remind.
        void (dueAt ? allowLoanReminders() : Promise.resolve(false)).finally(() => syncLoanReminders().catch(() => {}));
        closeForm();
      }}>
      <Segmented
        options={[
          { value: 'lent', label: t('I lent') },
          { value: 'borrowed', label: t('I borrowed') },
        ]}
        value={direction}
        onChange={setDirection}
      />
      <AmountInput autoFocus={!loan} value={amount} onChangeText={setAmount} />
      <Section title={direction === 'lent' ? t('Who did you lend to?') : t('Who did you borrow from?')}>
        <Field accessibilityLabel={t('Person')} placeholder={t('Name')} value={person} onChangeText={setPerson} />
        {suggestions.length > 0 && (
          <View className="flex-row flex-wrap gap-2">
            {suggestions.map((name) => (
              <Chip key={name} label={name} selected={false} onPress={() => setPerson(name)} />
            ))}
          </View>
        )}
      </Section>
      <Section title={t('Dates')}>
        <FormRow label={direction === 'lent' ? t('Lent on') : t('Borrowed on')}>
          <DateTimeButton mode="date" value={occurredAt} onChange={setOccurredAt} />
        </FormRow>
        <FormRow label={t('Has a due date')}>
          <Switch
            accessibilityLabel={t('Has a due date')}
            value={dueAt !== null}
            onValueChange={(on) => setDueAt(on ? addDays(new Date(), 14) : null)}
            trackColor={{ true: colors.accent, false: colors.raised }}
            thumbColor="#FFFFFF"
          />
        </FormRow>
        {dueAt && (
          <FormRow label={t('Due on')}>
            <DateTimeButton mode="date" allowFuture value={dueAt} onChange={setDueAt} />
          </FormRow>
        )}
      </Section>
      <Section title={t('Note')}>
        <Field accessibilityLabel={t('Note')} placeholder={t('Add a note')} value={note} onChangeText={setNote} />
      </Section>
      <View className="gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: moreOpen }}
          onPress={() => setMoreOpen(!moreOpen)}
          className="h-11 flex-row items-center justify-between active:opacity-70">
          <AppText weight="semi" className="text-base">
            {t('Other options')}
          </AppText>
          <MoreIcon color={colors.muted} size={20} />
        </Pressable>
        {moreOpen && (
          <>
            <FormRow label={direction === 'lent' ? t('To get back') : t('To pay back')}>
              <View className="w-36">
                <Field
                  accessibilityLabel={direction === 'lent' ? t('To get back') : t('To pay back')}
                  placeholder={cents !== null ? amountInput(cents) : '0.00'}
                  keyboardType="decimal-pad"
                  value={repay}
                  onChangeText={setRepay}
                  style={{ textAlign: 'right' }}
                />
              </View>
            </FormRow>
            <AppText tone={repayInvalid ? 'negative' : 'muted'} className="text-sm">
              {repayInvalid
                ? t('Check the amount to give back')
                : extra > 0
                  ? direction === 'lent'
                    ? t('{amount} more than you lent', { amount: money(extra) })
                    : t('{amount} more than you borrowed', { amount: money(extra) })
                  : extra < 0
                    ? direction === 'lent'
                      ? t('{amount} less than you lent', { amount: money(-extra) })
                      : t('{amount} less than you borrowed', { amount: money(-extra) })
                    : t('Only if it is not the same amount, for example 110 back for 100. Leave empty otherwise.')}
            </AppText>
          </>
        )}
      </View>
      {id !== null && (
        <Button
          variant="danger"
          label={t('Delete loan')}
          onPress={() =>
            confirmDestructive({
              title: t('Delete this loan?'),
              message: t('Its payments are deleted too, and your balance no longer counts it.'),
              action: t('Delete'),
              onConfirm: () => {
                deleteLoan(id);
                syncLoanReminders().catch(() => {});
                router.dismissTo('/lending');
              },
            })
          }
        />
      )}
    </FormScreen>
  );
}
