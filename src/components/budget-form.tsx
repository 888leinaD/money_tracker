import { useState } from 'react';

import type { Budget, BudgetInput } from '@/db/budgets';
import { addDays } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { amountInput, parseAmount } from '@/lib/money';
import type { Period } from '@/lib/period';

import { AppText } from './app-text';
import { Button } from './button';
import { DateRangeFields } from './date-range-fields';
import { Field } from './field';
import { FilterFields, type LabelFilter } from './filter-fields';
import { AmountInput, FormScreen } from './form-screen';
import { Section } from './section';
import { Segmented } from './segmented';

const periods = (): { value: Period; label: string }[] => [
  { value: 'week', label: t('Week') },
  { value: 'month', label: t('Month') },
  { value: 'year', label: t('Year') },
  { value: 'custom', label: t('Custom') },
];

type Props = {
  isDefault: boolean;
  /** The budget being edited. Leave out to create a new one. */
  initial?: Budget;
  onSave: (input: BudgetInput) => void;
  onDelete?: () => void;
};

/** The default budget only has a limit. Every other budget needs a category or a tag. */
export function BudgetForm({ isDefault, initial, onSave, onDelete }: Props) {
  const [limit, setLimit] = useState(initial ? amountInput(initial.limitCents) : '');
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [period, setPeriod] = useState<Period>(initial?.period ?? 'month');
  const [startsAt, setStartsAt] = useState(initial?.startsAt ?? new Date());
  const [endsAt, setEndsAt] = useState(initial?.endsAt ?? addDays(new Date(), 6));
  const [labels, setLabels] = useState<LabelFilter>({
    categoryIds: initial?.categories.map((category) => category.id) ?? [],
    tagIds: initial?.tags.map((tag) => tag.id) ?? [],
    tagMatch: initial?.tagMatch ?? 'any',
  });

  const cents = parseAmount(limit);
  const findMissing = () => {
    if (cents === null) return t('Enter a limit');
    if (isDefault) return null;
    if (!name.trim()) return t('Enter a name');
    if (labels.categoryIds.length + labels.tagIds.length === 0) return t('Pick a category or a tag');
    return null;
  };
  const missing = findMissing();

  const save = () => {
    if (cents === null || missing) return;
    const custom = !isDefault && period === 'custom';
    onSave({
      name: isDefault ? 'Monthly budget' : name.trim(),
      description: description.trim() || null,
      limitCents: cents,
      period: isDefault ? 'month' : period,
      startsAt: custom ? startsAt : null,
      endsAt: custom ? endsAt : null,
      isDefault,
      ...(isDefault ? { categoryIds: [], tagIds: [], tagMatch: 'any' as const } : labels),
    });
  };

  return (
    <FormScreen
      heading={isDefault ? t('Monthly budget') : initial ? t('Edit budget') : t('New budget')}
      saveLabel={initial ? t('Save changes') : t('Create budget')}
      missing={missing}
      onSave={save}>
      <Section title={t('Limit')}>
        <AmountInput accessibilityLabel={t('Limit')} autoFocus={!initial} value={limit} onChangeText={setLimit} />
      </Section>
      {isDefault ? (
        <AppText tone="muted" className="text-base">
          {t('This is your default budget. It counts all your spending and starts again every month.')}
        </AppText>
      ) : (
        <>
          <Section title={t('Name')}>
            <Field
              accessibilityLabel={t('Budget name')}
              placeholder={t('For example: Out with friends')}
              value={name}
              onChangeText={setName}
            />
            <Field
              accessibilityLabel={t('Description')}
              placeholder={t('Description (optional)')}
              value={description}
              onChangeText={setDescription}
            />
          </Section>
          <Section title={t('Period')}>
            <Segmented options={periods()} value={period} onChange={setPeriod} />
            {period === 'custom' && (
              <DateRangeFields
                first={startsAt}
                last={endsAt}
                onChange={(first, last) => {
                  setStartsAt(first);
                  setEndsAt(last);
                }}
              />
            )}
          </Section>
          <FilterFields kind="expense" value={labels} onChange={setLabels} />
        </>
      )}
      {onDelete && (
        <Button
          variant="danger"
          label={isDefault ? t('Remove monthly budget') : t('Delete budget')}
          onPress={onDelete}
        />
      )}
    </FormScreen>
  );
}
