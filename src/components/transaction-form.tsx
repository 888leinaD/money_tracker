import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Star from 'lucide-react-native/icons/star';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { addFavorite, usePickedFavorite } from '@/db/favorites';

import { getCategories } from '@/db/labels';
import { type ItemInput, type TransactionInput, type TransactionItem, usualCategory } from '@/db/queries';
import type { Interval, Kind } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { addDays, isToday, shortDate } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { forgetReading, useReadings } from '@/lib/read-receipt';
import type { Photo } from '@/lib/receipt-photo';
import { everyLabel, occurrence } from '@/lib/repeat';
import { amountInput, parseAmount, useMoney } from '@/lib/money';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { CategoryPicker } from './category-picker';
import { DateTimeButton } from './date-time-button';
import { ItemsEditor, SAME_CATEGORY } from './items-editor';
import { ReceiptPhoto } from './receipt-photo';
import { ReceiptStatus } from './receipt-status';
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
  /** Opened from Recurring: starts with this repeat chosen and Advanced options open. */
  initialRepeat?: Interval | null;
  /** The receipt photo being read (see read-receipt). What it finds fills in the empty fields. */
  readingId?: string;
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
  initialRepeat = null,
  readingId,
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
  const [advancedOpen, setAdvancedOpen] = useState(initialRepeat !== null);
  const [items, setItems] = useState<ItemInput[]>(
    () => initial?.items.map(({ name, amountCents, categoryId }) => ({ name, amountCents, categoryId })) ?? []
  );
  const [repeat, setRepeat] = useState<Interval | null>(initialRepeat);
  const [photo, setPhoto] = useState<Photo | null>(() =>
    initial?.photoUri ? { id: initial.photoId, uri: initial.photoUri } : initialPhoto
  );
  const money = useMoney();
  const categories = useDbQuery(() => getCategories(kind), [kind]) ?? [];
  const categoryName = categories.find((c) => c.id === categoryId)?.name ?? null;

  const reading = useReadings((all) => (readingId ? all[readingId] : undefined));
  const receipt = reading?.status === 'done' ? reading.receipt : null;
  const [usedReceipt, setUsedReceipt] = useState<typeof receipt>(null);
  // Once the receipt is read, it fills in the empty fields. Anything already entered stays.
  if (receipt && receipt !== usedReceipt) {
    setUsedReceipt(receipt);
    const { totalCents, shop, issuedAt, items: bought } = receipt;
    if (totalCents && !amount) setAmount(amountInput(totalCents));
    if (shop && !place) setPlace(shop);
    if (issuedAt && !pickedDate) setPickedDate(issuedAt);
    // A receipt is money out. Someone who switched to Income meant something else. The category is
    // the one used most at this shop before.
    if (kind === 'expense') {
      const usual = shop && categoryId === null ? usualCategory(shop, kind) : null;
      if (usual !== null) setCategoryId(usual);
      if (bought && bought.length > 1 && items.length === 0) {
        setItems(bought.map(({ name, cents }) => ({ name, amountCents: cents, categoryId: SAME_CATEGORY })));
      }
    }
  }
  useEffect(() => () => void (readingId && forgetReading(readingId)), [readingId]);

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
    Alert.alert(t('Saved as a favourite'), t('Find it under Favourites next time you add a transaction.'));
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
        items: items.map((item) => (item.categoryId === SAME_CATEGORY ? { ...item, categoryId } : item)),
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
          ? t('Enter an amount')
          : categoryId === null
            ? t('Pick a category')
            : inItems > cents
              ? t('Items are more than the amount')
              : null
      }
      onSave={save}>
      <Segmented
        options={[
          { value: 'expense', label: t('Expense') },
          { value: 'income', label: t('Income') },
        ]}
        value={kind}
        onChange={changeKind}
      />
      {reading && <ReceiptStatus reading={reading} />}
      {!initial && (
        <View className="flex-row items-center justify-between">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/favorites')}
            className="h-11 flex-row items-center gap-2 rounded-full bg-raised px-4 active:opacity-70">
            <Star color={colors.accent} size={18} />
            <AppText weight="medium" className="text-base">
              {t('Favourites')}
            </AppText>
          </Pressable>
          {categoryId !== null && <TextLink label={t('Save as favourite')} onPress={saveFavorite} />}
        </View>
      )}
      {/* The keyboard opens only when the amount is tapped. */}
      <AmountInput value={amount} onChangeText={setAmount} />
      <CategoryPicker
        title={t('Category')}
        kind={kind}
        selectedIds={categoryId === null ? [] : [categoryId]}
        onToggle={setCategoryId}
      />
      <Section title={t('Place')}>
        <Field
          accessibilityLabel={t('Place')}
          placeholder={kind === 'expense' ? t('Where did you spend it?') : t('Where did it come from?')}
          value={place}
          onChangeText={setPlace}
        />
      </Section>
      <TagPicker
        title={t('Tags')}
        isSelected={(tag) => selectedTags.includes(tag.name)}
        onToggle={(tag) => toggleTag(tag.name)}
        unsaved={selectedTags}
        onToggleUnsaved={toggleTag}
      />
      <ItemsEditor
        kind={kind}
        totalCents={cents}
        mainCategoryId={categoryId}
        mainCategoryName={categoryName}
        items={items}
        onChange={setItems}
      />
      <ReceiptPhoto photo={photo} onChange={setPhoto} />
      <Section title={t('Date')}>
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
            {t('Advanced options')}
          </AppText>
          <AdvancedIcon color={colors.muted} size={20} />
        </Pressable>
        {advancedOpen && (
          <>
            <FormRow label={t('Time')}>
              <DateTimeButton mode="time" value={date} onChange={setPickedDate} />
            </FormRow>
            <Field accessibilityLabel={t('Note')} placeholder={t('Add a note')} value={note} onChangeText={setNote} />
            {!initial && (
              <Section title={t('Repeat')}>
                <Segmented
                  options={[
                    { value: 'never', label: t('Never') },
                    { value: 'week', label: t('Weekly') },
                    { value: 'month', label: t('Monthly') },
                    { value: 'year', label: t('Yearly') },
                  ]}
                  value={repeat ?? 'never'}
                  onChange={(next) => setRepeat(next === 'never' ? null : next)}
                />
                {repeat && (
                  <AppText tone="muted" className="text-sm">
                    {t('Added again on {date}. {every} after that, until you stop it under Recurring in the menu.', {
                      date: shortDate(occurrence(date, repeat, 1)),
                      every: everyLabel(repeat),
                    })}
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
            {everyLabel(initial.recurring.interval)}
          </AppText>
          <AppText tone="muted" className="text-sm">
            {t('Changes here apply to this one only. The next one is added on {date} for {amount}.', {
              date: shortDate(
                occurrence(initial.recurring.startsAt, initial.recurring.interval, initial.recurring.count)
              ),
              amount: money(Math.abs(initial.recurring.amountCents)),
            })}
          </AppText>
          <TextLink label={t('Manage repeats')} onPress={() => router.push('/recurring')} />
        </View>
      )}
      {onDelete && <Button variant="danger" label={t('Delete transaction')} onPress={onDelete} />}
    </FormScreen>
  );
}
