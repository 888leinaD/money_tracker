import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { TransactionInput, TransactionItem } from '@/db/queries';
import type { Kind } from '@/db/schema';
import { addDays, isToday } from '@/lib/dates';
import { amountInput, parseAmount } from '@/lib/money';
import { normalizeTag } from '@/lib/text';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { CategoryPicker } from './category-picker';
import { DateTimeButton } from './date-time-button';
import { Field } from './field';
import { AmountInput, FormRow, FormScreen } from './form-screen';
import { Section } from './section';
import { Segmented } from './segmented';
import { Stepper } from './stepper';
import { TagPicker } from './tag-picker';

type Props = {
  heading: string;
  saveLabel: string;
  initialKind?: Kind;
  /** The transaction being edited. Leave out to create a new one. */
  initial?: TransactionItem;
  onSave: (input: TransactionInput) => void;
  onDelete?: () => void;
};

export function TransactionForm({ heading, saveLabel, initialKind = 'expense', initial, onSave, onDelete }: Props) {
  const { colors } = useTheme();
  const [kind, setKind] = useState<Kind>(initial?.category.kind ?? initialKind);
  const [amount, setAmount] = useState(initial ? amountInput(Math.abs(initial.amountCents)) : '');
  const [place, setPlace] = useState(initial?.place ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(initial?.categoryId ?? null);
  // Null means "the moment it is saved", which is the default for a new transaction.
  const [pickedDate, setPickedDate] = useState<Date | null>(initial?.occurredAt ?? null);
  const [selectedTags, setSelectedTags] = useState<string[]>(initial?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const date = pickedDate ?? new Date();
  const cents = parseAmount(amount);
  const AdvancedIcon = advancedOpen ? ChevronUp : ChevronDown;

  const changeKind = (next: Kind) => {
    if (next === kind) return;
    setKind(next);
    setCategoryId(null);
  };

  const toggleTag = (name: string) =>
    setSelectedTags((all) => (all.includes(name) ? all.filter((t) => t !== name) : [...all, name]));

  const commitTagInput = () => {
    const tag = normalizeTag(tagInput);
    if (tag) setSelectedTags((all) => [...new Set([...all, tag])]);
    setTagInput('');
  };

  const save = () => {
    if (cents === null || categoryId === null) return;
    onSave({
      place: place.trim() || null,
      note: note.trim() || null,
      amountCents: kind === 'expense' ? -cents : cents,
      categoryId,
      occurredAt: pickedDate ?? new Date(),
      // Includes a tag that was typed but not confirmed yet.
      tags: [...selectedTags, tagInput],
    });
  };

  return (
    <FormScreen
      heading={heading}
      saveLabel={saveLabel}
      missing={cents === null ? 'Enter an amount' : categoryId === null ? 'Pick a category' : null}
      onSave={save}>
      <Segmented
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
        ]}
        value={kind}
        onChange={changeKind}
      />
      <AmountInput autoFocus={!initial} value={amount} onChangeText={setAmount} />
      <CategoryPicker
        title="Category"
        kind={kind}
        selectedIds={categoryId === null ? [] : [categoryId]}
        onToggle={setCategoryId}
      />
      <Section title="Place">
        <Field
          accessibilityLabel="Place"
          placeholder={kind === 'expense' ? 'Where did you spend it?' : 'Where did it come from?'}
          value={place}
          onChangeText={setPlace}
        />
      </Section>
      <View className="gap-3">
        <TagPicker
          title="Tags"
          isSelected={(tag) => selectedTags.includes(tag.name)}
          onToggle={(tag) => toggleTag(tag.name)}
          unsaved={selectedTags}
          onToggleUnsaved={toggleTag}
        />
        <Field
          accessibilityLabel="New tag"
          placeholder="Type a new tag and press enter"
          autoCapitalize="none"
          value={tagInput}
          onChangeText={setTagInput}
          onSubmitEditing={commitTagInput}
          submitBehavior="submit"
        />
      </View>
      <Section title="Date">
        <Stepper
          unit="day"
          onPrevious={() => setPickedDate(addDays(date, -1))}
          onNext={isToday(date) ? undefined : () => setPickedDate(addDays(date, 1))}>
          <DateTimeButton mode="date" value={date} onChange={setPickedDate} />
        </Stepper>
      </Section>
      <View className="gap-4">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: advancedOpen }}
          onPress={() => setAdvancedOpen(!advancedOpen)}
          className="h-11 flex-row items-center justify-between active:opacity-70">
          <AppText weight="semi" className="text-base">
            Advanced options
          </AppText>
          <AdvancedIcon color={colors.muted} size={20} />
        </Pressable>
        {advancedOpen && (
          <>
            <FormRow label="Time">
              <DateTimeButton mode="time" value={date} onChange={setPickedDate} />
            </FormRow>
            <Field accessibilityLabel="Note" placeholder="Add a note" value={note} onChangeText={setNote} />
          </>
        )}
      </View>
      {onDelete && <Button variant="danger" label="Delete transaction" onPress={onDelete} />}
    </FormScreen>
  );
}
