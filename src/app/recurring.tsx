import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { CategoryIcon } from '@/components/category-icon';
import { AmountInput } from '@/components/form-screen';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { getRecurring, setRecurringAmount, stopRecurring, type Recurring } from '@/db/recurring';
import { useDbQuery } from '@/db/use-db-query';
import { confirmDestructive } from '@/lib/confirm';
import { shortDate } from '@/lib/dates';
import { amountInput, parseAmount, useMoney } from '@/lib/money';

const every = { week: 'Every week', month: 'Every month', year: 'Every year' } as const;

/** Transactions that come back on their own, like rent, a salary or a subscription. */
export default function RecurringScreen() {
  const money = useMoney();
  const rules = useDbQuery(getRecurring);
  const [editing, setEditing] = useState<Recurring | null>(null);

  return (
    <Page title="Recurring">
      <AppText tone="muted" className="text-sm">
        To add one, create a transaction and choose Repeat under Advanced options.
      </AppText>
      {rules && rules.length === 0 && (
        <Card>
          <AppText tone="muted" className="text-base">
            Nothing repeats yet. Rent, salary and subscriptions are good candidates.
          </AppText>
        </Card>
      )}
      {rules && rules.length > 0 && (
        <Card>
          {rules.map((rule) => (
            <Pressable
              key={rule.id}
              accessibilityRole="button"
              accessibilityHint="Change the amount or stop it"
              onPress={() => setEditing(rule)}
              className="flex-row items-center gap-3 py-3 active:opacity-60">
              <CategoryIcon icon={rule.category.icon} color={rule.category.color} />
              <View className="flex-1 gap-0.5">
                <AppText weight="semi" numberOfLines={1} className="text-base">
                  {rule.place ?? rule.category.name}
                </AppText>
                <AppText tone="muted" numberOfLines={1} className="text-sm">
                  {every[rule.interval]} · next on {shortDate(rule.nextAt)}
                </AppText>
              </View>
              <AppText weight="semi" tone={rule.amountCents > 0 ? 'positive' : 'content'} className="text-base">
                {money(rule.amountCents, { sign: true })}
              </AppText>
            </Pressable>
          ))}
        </Card>
      )}
      <Sheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.place ?? editing?.category.name ?? ''}>
        {editing && <EditRecurring rule={editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </Page>
  );
}

function EditRecurring({ rule, onDone }: { rule: Recurring; onDone: () => void }) {
  const [amount, setAmount] = useState(amountInput(Math.abs(rule.amountCents)));
  const cents = parseAmount(amount);
  return (
    <View className="gap-3 px-5">
      <AppText tone="muted" className="text-sm">
        {every[rule.interval]}. A new amount applies from {shortDate(rule.nextAt)} on. Ones already added stay as they
        are.
      </AppText>
      <AmountInput value={amount} onChangeText={setAmount} />
      <Button
        label={cents === null ? 'Enter an amount' : 'Save amount'}
        disabled={cents === null}
        onPress={() => {
          if (cents === null) return;
          setRecurringAmount(rule.id, rule.amountCents < 0 ? -cents : cents);
          onDone();
        }}
      />
      <Button
        variant="danger"
        label="Stop repeating"
        onPress={() =>
          confirmDestructive({
            title: 'Stop repeating?',
            message: 'No new ones are added. The ones already added stay.',
            action: 'Stop',
            onConfirm: () => {
              stopRecurring(rule.id);
              onDone();
            },
          })
        }
      />
    </View>
  );
}
