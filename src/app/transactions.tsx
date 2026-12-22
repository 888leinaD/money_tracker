import { router, useLocalSearchParams } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import { useMemo, useState } from 'react';
import { SectionList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { DateRangeFields } from '@/components/date-range-fields';
import { Field } from '@/components/field';
import { FilterBar } from '@/components/filter-bar';
import { IconButton } from '@/components/icon-button';
import { PageHeader } from '@/components/page';
import { TextLink } from '@/components/section';
import { Segmented } from '@/components/segmented';
import { TransactionRow } from '@/components/transaction-row';
import { getTransactions, type TransactionItem } from '@/db/queries';
import { useDbQuery } from '@/db/use-db-query';
import { addDays, dayLabel } from '@/lib/dates';
import { decodeFilter, encodeFilter, type Filter } from '@/lib/filter';
import { t } from '@/lib/i18n';
import { useMoney } from '@/lib/money';
import { customRange } from '@/lib/period';
import { fold } from '@/lib/text';

function groupByDay(items: TransactionItem[]) {
  const days: { title: string; data: TransactionItem[] }[] = [];
  for (const item of items) {
    const title = dayLabel(item.occurredAt);
    const last = days.at(-1);
    if (last?.title === title) last.data.push(item);
    else days.push({ title, data: [item] });
  }
  return days;
}

/** Every transaction, with search, dates and the shared category and tag filter. */
export default function TransactionsScreen() {
  const params = useLocalSearchParams<{ filter?: string; q?: string }>();
  const insets = useSafeAreaInsets();
  const money = useMoney();
  const [filter, setFilter] = useState<Filter>(() => decodeFilter(params.filter));
  const [query, setQuery] = useState(params.q ?? '');
  const items = useDbQuery(() => getTransactions(filter), [encodeFilter(filter)]);

  const found = useMemo(() => {
    const text = fold(query);
    if (!items || !text) return items ?? [];
    return items.filter((item) =>
      fold([item.place, item.note, item.category.name, ...item.tags].join(' ')).includes(text)
    );
  }, [items, query]);
  const sections = useMemo(() => groupByDay(found), [found]);
  const total = found.reduce((sum, item) => sum + item.amountCents, 0);

  return (
    <View className="flex-1 bg-bg">
      <PageHeader
        title={t('Transactions')}
        actions={<IconButton label={t('Add transaction')} Icon={Plus} onPress={() => router.push('/add')} />}
      />
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        className="w-full max-w-xl self-center"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
        renderItem={({ item }) => <TransactionRow item={item} hideDay />}
        renderSectionHeader={({ section }) => (
          <View className="flex-row justify-between pb-1 pt-5">
            <AppText weight="semi" tone="muted" className="text-sm">
              {section.title}
            </AppText>
            <AppText tone="muted" className="text-sm">
              {money(
                section.data.reduce((sum, item) => sum + item.amountCents, 0),
                { sign: true }
              )}
            </AppText>
          </View>
        )}
        ListHeaderComponent={
          <View className="gap-3">
            <Field
              accessibilityLabel={t('Search transactions')}
              placeholder={t('Search place, note, category or tag')}
              autoCorrect={false}
              value={query}
              onChangeText={setQuery}
            />
            <FilterBar value={filter} kind={filter.kind} onChange={(labels) => setFilter({ ...filter, ...labels })} />
            <Segmented
              options={[
                { value: 'all', label: t('All') },
                { value: 'expense', label: t('Expenses') },
                { value: 'income', label: t('Income') },
              ]}
              value={filter.kind ?? 'all'}
              onChange={(kind) =>
                setFilter({
                  ...filter,
                  kind: kind === 'all' ? undefined : kind,
                  // Categories belong to one kind, so they would hide everything after a switch.
                  categoryIds: kind === 'all' ? filter.categoryIds : [],
                })
              }
            />
            <View className="flex-row items-center justify-between">
              <AppText tone="muted" className="text-sm">
                {filter.from ? t('Only these dates') : t('All dates')}
              </AppText>
              <TextLink
                label={filter.from ? t('Show all dates') : t('Choose dates')}
                onPress={() =>
                  setFilter({
                    ...filter,
                    ...(filter.from
                      ? { from: undefined, to: undefined }
                      : customRange(addDays(new Date(), -29), new Date())),
                  })
                }
              />
            </View>
            {filter.from && filter.to && (
              <DateRangeFields
                first={filter.from}
                last={addDays(filter.to, -1)}
                onChange={(first, last) => setFilter({ ...filter, ...customRange(first, last) })}
              />
            )}
            <AppText tone="muted" className="text-sm">
              {t('{count} transactions', { count: found.length })} · {money(total, { sign: true })}
            </AppText>
          </View>
        }
        ListEmptyComponent={
          items && (
            <AppText tone="muted" className="py-6 text-base">
              {t('No transactions match.')}
            </AppText>
          )
        }
      />
    </View>
  );
}
