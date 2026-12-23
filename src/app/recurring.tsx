import { router } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { CategoryIcon } from '@/components/category-icon';
import { Donut, type Slice } from '@/components/charts';
import { AmountInput } from '@/components/form-screen';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { Sheet } from '@/components/sheet';
import { getRecurring, setRecurringAmount, stopRecurring, type Recurring } from '@/db/recurring';
import { useDbQuery } from '@/db/use-db-query';
import { confirmDestructive } from '@/lib/confirm';
import { shortDate } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { amountInput, parseAmount, useMoney } from '@/lib/money';
import { everyLabel as every, perMonthCents } from '@/lib/repeat';

/** Transactions that come back on their own, like rent, a salary or a subscription. */
export default function RecurringScreen() {
  const money = useMoney();
  const rules = useDbQuery(getRecurring);
  const [editing, setEditing] = useState<Recurring | null>(null);
  const add = () => router.push({ pathname: '/add', params: { repeat: 'month' } });

  return (
    <Page
      title={t('Recurring')}
      actions={<IconButton label={t('New recurring transaction')} Icon={Plus} onPress={add} />}>
      {rules && rules.length === 0 && (
        <Card>
          <AppText tone="muted" className="pb-4 text-base">
            {t('Nothing repeats yet. Rent, salary and subscriptions are good candidates.')}
          </AppText>
          <Button label={t('Add recurring transaction')} onPress={add} />
        </Card>
      )}
      {rules && rules.length > 0 && <MonthlySummary rules={rules} />}
      {rules && rules.length > 0 && (
        <Card>
          {rules.map((rule) => (
            <Pressable
              key={rule.id}
              accessibilityRole="button"
              accessibilityHint={t('Change the amount or stop it')}
              onPress={() => setEditing(rule)}
              className="flex-row items-center gap-3 py-3 active:opacity-60">
              <CategoryIcon icon={rule.category.icon} color={rule.category.color} />
              <View className="flex-1 gap-0.5">
                <AppText weight="semi" numberOfLines={1} className="text-base">
                  {rule.place ?? rule.category.name}
                </AppText>
                <AppText tone="muted" numberOfLines={1} className="text-sm">
                  {every(rule.interval)} · {t('next on {date}', { date: shortDate(rule.nextAt) })}
                </AppText>
              </View>
              <View className="items-end">
                <AppText weight="semi" tone={rule.amountCents > 0 ? 'positive' : 'content'} className="text-base">
                  {money(rule.amountCents, { sign: true })}
                </AppText>
                {rule.interval !== 'month' && (
                  <AppText tone="muted" className="text-xs">
                    {t('{amount} a month', {
                      amount: money(Math.round(perMonthCents(Math.abs(rule.amountCents), rule.interval))),
                    })}
                  </AppText>
                )}
              </View>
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

/** Where the money that repeats goes each month, as a pie by category. */
function MonthlySummary({ rules }: { rules: Recurring[] }) {
  const money = useMoney();
  const monthly = (rule: Recurring) => Math.round(perMonthCents(Math.abs(rule.amountCents), rule.interval));
  const outCents = rules.filter((r) => r.amountCents < 0).reduce((sum, r) => sum + monthly(r), 0);
  const inCents = rules.filter((r) => r.amountCents > 0).reduce((sum, r) => sum + monthly(r), 0);
  const [kind, setKind] = useState<'out' | 'in'>(outCents > 0 || inCents === 0 ? 'out' : 'in');

  const byCategory = new Map<number, Slice>();
  for (const rule of rules) {
    if (kind === 'out' ? rule.amountCents >= 0 : rule.amountCents <= 0) continue;
    const slice = byCategory.get(rule.categoryId) ?? {
      key: String(rule.categoryId),
      label: rule.category.name,
      color: rule.category.color,
      cents: 0,
    };
    slice.cents += monthly(rule);
    byCategory.set(rule.categoryId, slice);
  }
  const slices = [...byCategory.values()].sort((a, b) => b.cents - a.cents);
  const total = kind === 'out' ? outCents : inCents;

  return (
    <Card>
      <AppText tone="muted" className="text-sm">
        {t('Every month on average')}
      </AppText>
      <View className="flex-row gap-4 pb-4 pt-1">
        <View className="flex-1">
          <AppText weight="strong" numberOfLines={1} adjustsFontSizeToFit className="text-2xl">
            {money(-outCents, { sign: true })}
          </AppText>
          <AppText tone="muted" className="text-sm">
            {t('Goes out')}
          </AppText>
        </View>
        <View className="flex-1">
          <AppText weight="strong" tone="positive" numberOfLines={1} adjustsFontSizeToFit className="text-2xl">
            {money(inCents, { sign: true })}
          </AppText>
          <AppText tone="muted" className="text-sm">
            {t('Comes in')}
          </AppText>
        </View>
      </View>
      {outCents > 0 && inCents > 0 && (
        <View className="pb-4">
          <Segmented
            options={[
              { value: 'out', label: t('Spending') },
              { value: 'in', label: t('Income') },
            ]}
            value={kind}
            onChange={setKind}
          />
        </View>
      )}
      <Donut slices={slices} total={total} />
      <View className="pt-4">
        {slices.map((slice) => (
          <View key={slice.key} className="flex-row items-center gap-3 py-1.5">
            <View className="h-3 w-3 rounded-full" style={{ backgroundColor: slice.color }} />
            <AppText weight="medium" numberOfLines={1} className="flex-1 text-sm">
              {slice.label}
            </AppText>
            <AppText className="text-sm">
              {money(slice.cents)}
              <AppText tone="muted" className="text-sm">
                {'  '}
                {Math.round((slice.cents / total) * 100)}%
              </AppText>
            </AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

function EditRecurring({ rule, onDone }: { rule: Recurring; onDone: () => void }) {
  const [amount, setAmount] = useState(amountInput(Math.abs(rule.amountCents)));
  const cents = parseAmount(amount);
  return (
    <View className="gap-3 px-5">
      <AppText tone="muted" className="text-sm">
        {every(rule.interval)}.{' '}
        {t('A new amount applies from {date} on. Ones already added stay as they are.', {
          date: shortDate(rule.nextAt),
        })}
      </AppText>
      <AmountInput value={amount} onChangeText={setAmount} />
      <Button
        label={cents === null ? t('Enter an amount') : t('Save amount')}
        disabled={cents === null}
        onPress={() => {
          if (cents === null) return;
          setRecurringAmount(rule.id, rule.amountCents < 0 ? -cents : cents);
          onDone();
        }}
      />
      <Button
        variant="danger"
        label={t('Stop repeating')}
        onPress={() =>
          confirmDestructive({
            title: t('Stop repeating?'),
            message: t('No new ones are added. The ones already added stay.'),
            action: t('Stop'),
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
