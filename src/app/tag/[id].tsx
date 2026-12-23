import { router, useLocalSearchParams } from 'expo-router';
import Pencil from 'lucide-react-native/icons/pencil';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { breakdownRows, openTransactions, toSlices } from '@/components/breakdown';
import { Donut, RankBars } from '@/components/charts';
import { Chip } from '@/components/chip';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { TextLink } from '@/components/section';
import { Segmented } from '@/components/segmented';
import { TagSheet } from '@/components/tag-sheet';
import { TransactionRow } from '@/components/transaction-row';
import { getTags } from '@/db/labels';
import { getTransactions } from '@/db/queries';
import type { Kind } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { emptyFilter, type Filter } from '@/lib/filter';
import { t } from '@/lib/i18n';
import { periodRange } from '@/lib/period';
import { sumAbsolute } from '@/lib/stats';

type Span = 'all' | 'year' | 'month';

/** Shown before "See all": enough to recognise what the tag is about. */
const LIST_LIMIT = 20;

/** Everything with one tag: where the money went, and the transactions themselves. */
export default function TagScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [span, setSpan] = useState<Span>('all');
  const [picked, setPicked] = useState<Kind | null>(null);
  const [editing, setEditing] = useState(false);

  const range = span === 'all' ? undefined : periodRange(span);
  const base: Filter = { ...emptyFilter, tagIds: [id], from: range?.from, to: range?.to };
  const data = useDbQuery(async () => ({ tags: await getTags(), items: await getTransactions(base) }), [id, span]);

  const tag = data?.tags.find((candidate) => candidate.id === id);
  // Also right after deleting it, while the screen goes back.
  if (!data || !tag) return <View className="flex-1 bg-bg" />;

  const hasSpending = data.items.some((item) => item.category.kind === 'expense');
  const hasIncome = data.items.some((item) => item.category.kind === 'income');
  // Spending first; income only when there is nothing else, unless chosen.
  const kind: Kind = picked ?? (hasSpending || !hasIncome ? 'expense' : 'income');
  const filter: Filter = { ...base, kind };
  const items = data.items.filter((item) => item.category.kind === kind);
  const rows = breakdownRows('category', items, filter, data.tags);
  const total = sumAbsolute(items);

  return (
    <Page
      title={`#${tag.name}`}
      actions={<IconButton label={t('Edit tag')} Icon={Pencil} onPress={() => setEditing(true)} />}>
      <View className="flex-row flex-wrap gap-2">
        <Chip label={t('All time')} selected={span === 'all'} onPress={() => setSpan('all')} />
        <Chip label={t('This year')} selected={span === 'year'} onPress={() => setSpan('year')} />
        <Chip label={t('This month')} selected={span === 'month'} onPress={() => setSpan('month')} />
      </View>
      {hasSpending && hasIncome && (
        <Segmented
          options={[
            { value: 'expense', label: t('Spending') },
            { value: 'income', label: t('Income') },
          ]}
          value={kind}
          onChange={setPicked}
        />
      )}
      {items.length === 0 ? (
        <Card>
          <AppText tone="muted" className="text-base">
            {t('Nothing here.')}
          </AppText>
        </Card>
      ) : (
        <>
          <Card>
            <Donut slices={toSlices(rows)} total={total} />
            <View className="pt-4">
              <RankBars rows={rows} total={total} />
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
      {editing && (
        <TagSheet
          tag={tag}
          onClose={() => setEditing(false)}
          onChange={(change) => {
            if ('deleted' in change) router.back();
            else if (change.id !== id) router.setParams({ id: String(change.id) });
          }}
        />
      )}
    </Page>
  );
}
