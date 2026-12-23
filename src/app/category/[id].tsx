import { router, useLocalSearchParams } from 'expo-router';
import Pencil from 'lucide-react-native/icons/pencil';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { breakdownRows, openTransactions } from '@/components/breakdown';
import { CategoryEditor, confirmDeleteCategory } from '@/components/category-editor';
import { categoryColors } from '@/components/category-icon';
import { Donut, RankBars, type Slice } from '@/components/charts';
import { Chip } from '@/components/chip';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { TextLink } from '@/components/section';
import { Sheet } from '@/components/sheet';
import { TransactionRow } from '@/components/transaction-row';
import { getCategories, getTags } from '@/db/labels';
import { getTransactions } from '@/db/queries';
import { useDbQuery } from '@/db/use-db-query';
import { emptyFilter, type Filter } from '@/lib/filter';
import { t } from '@/lib/i18n';
import { periodRange } from '@/lib/period';
import { sumAbsolute } from '@/lib/stats';
import { fold } from '@/lib/text';

type Span = 'all' | 'year' | 'month';

/** Shown before "See all": enough to recognise what the category is about. */
const LIST_LIMIT = 20;
/** More places than this become one "Other places" slice, so the pie stays readable. */
const MAX_PLACES = 6;
/** Grey is for the rest: places beyond the top ones, and transactions without a place. */
const REST_COLOR = '#8492A6';
const placeColors = categoryColors.filter((color) => color !== REST_COLOR);

/** A place keeps its colour when the period changes, because it comes from the name, not the rank. */
function placeColor(place: string) {
  let hash = 0;
  for (const char of fold(place)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return placeColors[hash % placeColors.length];
}

/** One category: where its money went, and the transactions themselves. */
export default function CategoryScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [span, setSpan] = useState<Span>('all');
  const [editing, setEditing] = useState(false);

  const range = span === 'all' ? undefined : periodRange(span);
  const data = useDbQuery(async () => {
    const category = (await getCategories()).find((candidate) => candidate.id === id);
    if (!category) return { category: undefined, items: [], tags: [] };
    const filter: Filter = { ...emptyFilter, categoryIds: [id], kind: category.kind, from: range?.from, to: range?.to };
    return { category, filter, items: await getTransactions(filter), tags: await getTags() };
  }, [id, span]);

  // Also right after deleting it, while the screen goes back.
  if (!data?.category || !data.filter) return <View className="flex-1 bg-bg" />;
  const { category, filter, items, tags } = data;

  const total = sumAbsolute(items, [id]);
  const places = breakdownRows('place', items, filter, tags);
  const top = places.slice(0, MAX_PLACES);
  const otherPlaces = places.slice(MAX_PLACES).reduce((sum, row) => sum + row.cents, 0);
  const noPlace = total - places.reduce((sum, row) => sum + row.cents, 0);
  const slices: Slice[] = [
    ...top.map((row) => ({ key: row.key, label: row.label, cents: row.cents, color: placeColor(row.key) })),
    ...(otherPlaces > 0 ? [{ key: '~other', label: t('Other places'), cents: otherPlaces, color: REST_COLOR }] : []),
    ...(noPlace > 0 ? [{ key: '~none', label: t('No place'), cents: noPlace, color: REST_COLOR }] : []),
  ];

  return (
    <Page
      title={category.name}
      actions={<IconButton label={t('Edit category')} Icon={Pencil} onPress={() => setEditing(true)} />}>
      <View className="flex-row flex-wrap gap-2">
        <Chip label={t('All time')} selected={span === 'all'} onPress={() => setSpan('all')} />
        <Chip label={t('This year')} selected={span === 'year'} onPress={() => setSpan('year')} />
        <Chip label={t('This month')} selected={span === 'month'} onPress={() => setSpan('month')} />
      </View>
      {items.length === 0 ? (
        <Card>
          <AppText tone="muted" className="text-base">
            {t('Nothing here.')}
          </AppText>
        </Card>
      ) : (
        <>
          <Card>
            <AppText weight="semi" accessibilityRole="header" className="pb-3 text-lg">
              {t('By place')}
            </AppText>
            <Donut slices={slices} total={total} />
            <View className="pt-4">
              {places.length > 0 ? (
                <RankBars rows={places} total={total} />
              ) : (
                <AppText tone="muted" className="text-sm">
                  {t(
                    'None of these have a place yet. Add one when you enter a transaction to see where the money goes.'
                  )}
                </AppText>
              )}
              {places.length > 0 && noPlace > 0 && (
                <AppText tone="muted" className="pt-2 text-xs">
                  {t('Percentages are of everything, including transactions without a place.')}
                </AppText>
              )}
            </View>
          </Card>
          <Card>
            <AppText weight="semi" accessibilityRole="header" className="text-lg">
              {t('Transactions')}
            </AppText>
            {items.slice(0, LIST_LIMIT).map((item) => (
              <TransactionRow key={item.id} item={item} />
            ))}
            {items.length > LIST_LIMIT && (
              <View className="pt-2">
                <TextLink
                  label={t('See all {count} transactions', { count: items.length })}
                  onPress={() => openTransactions(filter)}
                />
              </View>
            )}
          </Card>
        </>
      )}
      <Sheet visible={editing} onClose={() => setEditing(false)} title={t('Edit category')}>
        {editing && (
          <CategoryEditor
            kind={category.kind}
            initial={category}
            onSaved={() => setEditing(false)}
            onDelete={
              category.isFallback
                ? undefined
                : () =>
                    confirmDeleteCategory(category, () => {
                      setEditing(false);
                      router.back();
                    })
            }
          />
        )}
      </Sheet>
    </Page>
  );
}
