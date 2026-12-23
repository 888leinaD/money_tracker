import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { getCategories } from '@/db/labels';
import type { ItemInput } from '@/db/queries';
import type { Kind } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { t } from '@/lib/i18n';
import { amountInput, parseAmount, useMoney } from '@/lib/money';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { CategoryPicker } from './category-picker';
import { CategoryIcon } from './category-icon';
import { Field } from './field';
import { AmountInput } from './form-screen';
import { Section } from './section';
import { Sheet } from './sheet';

/** An item read off a receipt goes in the transaction's category until the user picks another. */
export const SAME_CATEGORY = 0;

type Props = {
  kind: Kind;
  /** The whole transaction, or null while no amount is entered. */
  totalCents: number | null;
  /** Where the part not covered by items stays, and items with SAME_CATEGORY go. */
  mainCategoryId: number | null;
  mainCategoryName: string | null;
  items: ItemInput[];
  onChange: (items: ItemInput[]) => void;
};

/**
 * Splits one transaction into items, each with its own category: the beer, the chips and the water
 * on one receipt. Whatever the items don't cover stays in the transaction's category.
 */
export function ItemsEditor({ kind, totalCents, mainCategoryId, mainCategoryName, items, onChange }: Props) {
  const money = useMoney();
  const { colors } = useTheme();
  const categories = useDbQuery(() => getCategories(kind), [kind]) ?? [];
  // The index being edited, 'new', or null when the sheet is closed.
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const inItems = items.reduce((sum, item) => sum + item.amountCents, 0);
  const rest = (totalCents ?? 0) - inItems;

  return (
    <Section title={t('Items')} action={{ label: t('Add item'), onPress: () => setEditing('new') }}>
      {items.length === 0 ? (
        <AppText tone="muted" className="text-sm">
          {t('Bought several things at once? Add them as items to put each one in its own category.')}
        </AppText>
      ) : (
        <View className="rounded-2xl border border-line bg-surface px-4">
          {items.map((item, index) => {
            const categoryId = item.categoryId === SAME_CATEGORY ? mainCategoryId : item.categoryId;
            const category = categories.find((c) => c.id === categoryId);
            return (
              <Pressable
                key={index}
                accessibilityRole="button"
                accessibilityLabel={t('Edit item {name}', { name: item.name })}
                onPress={() => setEditing(index)}
                className="flex-row items-center gap-3 border-b border-line py-3 active:opacity-60">
                {category && <CategoryIcon icon={category.icon} color={category.color} />}
                <View className="flex-1">
                  <AppText weight="medium" numberOfLines={1} className="text-base">
                    {item.name}
                  </AppText>
                  <AppText tone="muted" numberOfLines={1} className="text-sm">
                    {category?.name ?? t('Same as the transaction')}
                  </AppText>
                </View>
                <AppText weight="semi" className="text-base">
                  {money(item.amountCents)}
                </AppText>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => setEditing('new')}
            className="flex-row items-center gap-3 py-3 active:opacity-60">
            <Plus color={colors.accent} size={20} />
            <AppText weight="medium" tone="accent" className="flex-1 text-base">
              {t('Add item')}
            </AppText>
          </Pressable>
        </View>
      )}
      {items.length > 0 && totalCents !== null && (
        <AppText tone={rest < 0 ? 'negative' : 'muted'} className="text-sm">
          {rest < 0
            ? t('The items add up to {amount} more than the amount.', { amount: money(-rest) })
            : rest === 0
              ? t('The items cover the whole amount.')
              : mainCategoryName
                ? t('{amount} is not in an item and stays in {name}.', { amount: money(rest), name: mainCategoryName })
                : t('{amount} is not in an item and stays in the category above.', { amount: money(rest) })}
        </AppText>
      )}
      <Sheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? t('New item') : t('Edit item')}>
        {editing !== null && (
          <ItemForm
            kind={kind}
            initial={editing === 'new' ? undefined : items[editing]}
            onSave={(item) => {
              onChange(editing === 'new' ? [...items, item] : items.map((old, i) => (i === editing ? item : old)));
              setEditing(null);
            }}
            onDelete={
              editing === 'new'
                ? undefined
                : () => {
                    onChange(items.filter((_, i) => i !== editing));
                    setEditing(null);
                  }
            }
          />
        )}
      </Sheet>
    </Section>
  );
}

type FormProps = {
  kind: Kind;
  initial?: ItemInput;
  onSave: (item: ItemInput) => void;
  onDelete?: () => void;
};

function ItemForm({ kind, initial, onSave, onDelete }: FormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [amount, setAmount] = useState(initial ? amountInput(initial.amountCents) : '');
  const [categoryId, setCategoryId] = useState<number | null>(initial?.categoryId ?? null);
  const cents = parseAmount(amount);
  const missing = !name.trim()
    ? t('Enter a name')
    : cents === null
      ? t('Enter an amount')
      : categoryId === null
        ? t('Pick a category')
        : null;

  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1 }}>
        <View className="gap-5 px-5 pb-2">
          <Field
            accessibilityLabel={t('Item name')}
            placeholder={t('e.g. Beer')}
            autoFocus={!initial}
            value={name}
            onChangeText={setName}
          />
          <AmountInput value={amount} onChangeText={setAmount} />
          <CategoryPicker
            title={t('Category')}
            kind={kind}
            selectedIds={categoryId === null ? [] : [categoryId]}
            onToggle={setCategoryId}
          />
          {categoryId === SAME_CATEGORY && (
            <AppText tone="muted" className="text-sm">
              {t('Same category as the transaction until you pick one.')}
            </AppText>
          )}
        </View>
      </ScrollView>
      <View className="gap-3 px-5 pt-3">
        <Button
          label={missing ?? (initial ? t('Save item') : t('Add item'))}
          disabled={Boolean(missing)}
          onPress={() => {
            if (cents !== null && categoryId !== null) onSave({ name: name.trim(), amountCents: cents, categoryId });
          }}
        />
        {onDelete && <Button variant="danger" label={t('Remove item')} onPress={onDelete} />}
      </View>
    </>
  );
}
