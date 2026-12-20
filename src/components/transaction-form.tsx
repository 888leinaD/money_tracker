import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Star from 'lucide-react-native/icons/star';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { addFavorite, usePickedFavorite } from '@/db/favorites';

import { getCategories } from '@/db/labels';
import type { ItemInput, TransactionInput, TransactionItem } from '@/db/queries';
import type { Interval, Kind } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { addDays, isToday, shortDate } from '@/lib/dates';
import type { Photo } from '@/lib/receipt-photo';
import { occurrence } from '@/lib/repeat';
import { amountInput, parseAmount, useMoney } from '@/lib/money';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { CategoryPicker } from './category-picker';
import { DateTimeButton } from './date-time-button';
import { ItemsEditor } from './items-editor';
import { ReceiptPhoto } from './receipt-photo';
import { Field } from './field';
import { AmountInput, FormRow, FormScreen } from './form-screen';
import { Section, TextLink } from './section';
import { Segmented } from './segmented';
import { Stepper } from './stepper';
import { TagPicker } from './tag-picker';

type Props = {
  heading: string;
  saveLabel: string;
  initialKind?: Kind;
  /** The transaction being edited. Leave out to create a new one. */
  initial?: TransactionItem;
  /** A photo just taken with the camera button. */
  initialPhoto?: Photo | null;
  /** `repeat` is only offered for a new transaction. */
  onSave: (input: TransactionInput, repeat: Interval | null) => void;
  onDelete?: () => void;
};

export function TransactionForm({
  heading,
  saveLabel,
  initialKind = 'expense',
  initial,
  initialPhoto = null,
  onSave,
  onDelete,
}: Props) {
  const { colors } = useTheme();
  const [kind, setKind] = useState<Kind>(initial?.category.kind ?? initialKind);
  const [amount, setAmount] = useState(initial ? amountInput(Math.abs(initial.amountCents)) : '');
  const [place, setPlace] = useState(initial?.place ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(initial?.categoryId ?? null);
  // Null means "the moment it is saved", which is the default for a new transaction.
  const [pickedDate, setPickedDate] = useState<Date | null>(initial?.occurredAt ?? null);
  const [selectedTags, setSelectedTags] = useState<string[]>(initial?.tags ?? []);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [items, setItems] = useState<ItemInput[]>(
    () => initial?.items.map(({ name, amountCents, categoryId }) => ({ name, amountCents, categoryId })) ?? []
  );
  const [repeat, setRepeat] = useState<Interval | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(() =>
    initial?.photoUri ? { id: initial.photoId, uri: initial.photoUri } : initialPhoto
  );
  const money = useMoney();
  const categories = useDbQuery(() => getCategories(kind), [kind]) ?? [];
  const categoryName = categories.find((c) => c.id === categoryId)?.name ?? null;

  const date = pickedDate ?? new Date();
  const cents = parseAmount(amount);
  const AdvancedIcon = advancedOpen ? ChevronUp : ChevronDown;

  const changeKind = (next: Kind) => {
    if (next === kind) return;
    setKind(next);
    setCategoryId(null);
    // Item categories belong to one kind too.
    setItems([]);
  };
  // A favourite picked on the favourites screen fills the form in.
  useEffect(
    () =>
      usePickedFavorite.subscribe(({ picked, pick }) => {
        if (!picked) return;
        setKind(picked.category.kind);
        setCategoryId(picked.categoryId);
        if (picked.amountCents !== null) setAmount(amountInput(Math.abs(picked.amountCents)));
        setPlace(picked.place ?? '');
        setNote(picked.note ?? '');
        setSelectedTags(picked.tags);
        setItems([]);
        pick(null);
      }),
    []
  );

  const saveFavorite = () => {
    if (categoryId === null) return;
    addFavorite({
      place: place.trim() || null,
      note: note.trim() || null,
      amountCents: cents === null ? null : kind === 'expense' ? -cents : cents,
      categoryId,
      tags: selectedTags,
    });
    Alert.alert('Saved as a favourite', 'Find it under Favourites next time you add a transaction.');
  };

  const inItems = items.reduce((sum, item) => sum + item.amountCents, 0);

  const toggleTag = (name: string) =>
    setSelectedTags((all) => (all.includes(name) ? all.filter((t) => t !== name) : [...all, name]));

  const save = () => {
    if (cents === null || categoryId === null) return;
    onSave(
      {
        place: place.trim() || null,
        note: note.trim() || null,
        amountCents: kind === 'expense' ? -cents : cents,
        categoryId,
        occurredAt: pickedDate ?? new Date(),
        tags: selectedTags,
        items,
        photoId: photo?.id ?? null,
        photoUri: photo?.uri ?? null,
      },
      repeat
    );
  };

  return (
    <FormScreen
      heading={heading}
      saveLabel={saveLabel}
      missing={
        cents === null
          ? 'Enter an amount'
          : categoryId === null
            ? 'Pick a category'
            : inItems > cents
              ? 'Items are more than the amount'
              : null
      }
      onSave={save}>
      <Segmented
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
        ]}
        value={kind}
        onChange={changeKind}
      />
      {!initial && (
        <View className="flex-row items-center justify-between">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/favorites')}
            className="h-11 flex-row items-center gap-2 rounded-full bg-raised px-4 active:opacity-70">
            <Star color={colors.accent} size={18} />
            <AppText weight="medium" className="text-base">
              Favourites
            </AppText>
          </Pressable>
          {categoryId !== null && <TextLink label="Save as favourite" onPress={saveFavorite} />}
        </View>
      )}
      {/* The keyboard opens only when the amount is tapped. */}
      <AmountInput value={amount} onChangeText={setAmount} />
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
      <TagPicker
        title="Tags"
        isSelected={(tag) => selectedTags.includes(tag.name)}
        onToggle={(tag) => toggleTag(tag.name)}
        unsaved={selectedTags}
        onToggleUnsaved={toggleTag}
      />
      <ItemsEditor kind={kind} totalCents={cents} mainCategoryName={categoryName} items={items} onChange={setItems} />
      <ReceiptPhoto photo={photo} onChange={setPhoto} />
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
            {!initial && (
              <Section title="Repeat">
                <Segmented
                  options={[
                    { value: 'never', label: 'Never' },
                    { value: 'week', label: 'Weekly' },
                    { value: 'month', label: 'Monthly' },
                    { value: 'year', label: 'Yearly' },
                  ]}
                  value={repeat ?? 'never'}
                  onChange={(next) => setRepeat(next === 'never' ? null : next)}
                />
                {repeat && (
                  <AppText tone="muted" className="text-sm">
                    Added again on {shortDate(occurrence(date, repeat, 1))}, and every {repeat} after that. Stop it any
                    time under Recurring in the menu.
                  </AppText>
                )}
              </Section>
            )}
          </>
        )}
      </View>
      {initial?.recurring && (
        <View className="gap-2 rounded-2xl border border-line bg-surface p-4">
          <AppText weight="semi" className="text-base">
            Repeats every {initial.recurring.interval}
          </AppText>
          <AppText tone="muted" className="text-sm">
            Changes here apply to this one only. The next one is added on{' '}
            {shortDate(occurrence(initial.recurring.startsAt, initial.recurring.interval, initial.recurring.count))} for{' '}
            {money(Math.abs(initial.recurring.amountCents))}.
          </AppText>
          <TextLink label="Manage repeats" onPress={() => router.push('/recurring')} />
        </View>
      )}
      {onDelete && <Button variant="danger" label="Delete transaction" onPress={onDelete} />}
    </FormScreen>
  );
}
