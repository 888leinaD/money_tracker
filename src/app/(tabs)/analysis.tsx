import { useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BudgetProgress } from '@/components/budget-card';
import { breakdownRows, openBreakdown, openTransactions, type BreakdownBy } from '@/components/breakdown';
import { RankBars, TimeBars } from '@/components/charts';
import { DateRangeFields } from '@/components/date-range-fields';
import { FilterBar } from '@/components/filter-bar';
import type { LabelFilter } from '@/components/filter-fields';
import { Card, Screen } from '@/components/screen';
import { TextLink } from '@/components/section';
import { Segmented } from '@/components/segmented';
import { Stepper } from '@/components/stepper';
import { budgetFilter, getBudget, type Budget } from '@/db/budgets';
import { getTags } from '@/db/labels';
import { getTransactions } from '@/db/queries';
import type { Kind } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { addDays } from '@/lib/dates';
import { emptyFilter, encodeFilter, type Filter } from '@/lib/filter';
import { useMoney } from '@/lib/money';
import { contains, customRange, periodRange, previousRange, rangeLabel, type Period } from '@/lib/period';
import { sumAbsolute, toBuckets } from '@/lib/stats';
import { useTheme } from '@/theme/theme';

const TOP = 3;

export default function AnalysisScreen() {
  const params = useLocalSearchParams<{
    budget?: string;
    offset?: string;
    at?: string;
  }>();
  // Coming from a budget starts over with that budget's filter.
  return <Analysis key={params.at ?? ''} budgetId={params.budget} startOffset={Number(params.offset ?? 0)} />;
}

function Analysis({ budgetId, startOffset }: { budgetId?: string; startOffset: number }) {
  const money = useMoney();
  const [budget, setBudget] = useState<Budget | undefined>(() => (budgetId ? getBudget(Number(budgetId)) : undefined));
  const [labels, setLabels] = useState<LabelFilter>(() => {
    const { categoryIds, tagIds, tagMatch } = budget ? budgetFilter(budget) : emptyFilter;
    return { categoryIds, tagIds, tagMatch };
  });
  const [kind, setKind] = useState<Kind>('expense');
  const [period, setPeriod] = useState<Period>(budget?.period ?? 'month');
  const [offset, setOffset] = useState(startOffset);
  const [first, setFirst] = useState(budget?.startsAt ?? addDays(new Date(), -29));
  const [last, setLast] = useState(budget?.endsAt ?? new Date());

  const range = period === 'custom' ? customRange(first, last) : periodRange(period, offset);
  const before = previousRange(period, offset, range);
  const now = new Date();
  // While a period is still running, compare it with the same part of the one before.
  const running = contains(range, now);
  const elapsed = new Date(
    Math.min(before.from.getTime() + (now.getTime() - range.from.getTime()), before.to.getTime())
  );
  const filter: Filter = { ...labels, kind, ...range };
  const beforeFilter: Filter = {
    ...labels,
    kind,
    from: before.from,
    to: running ? elapsed : before.to,
  };

  const data = useDbQuery(
    async () => ({
      items: await getTransactions(filter),
      previous: sumAbsolute(await getTransactions(beforeFilter), labels.categoryIds),
      tags: await getTags(),
      range,
    }),
    // The exact moment is left out, otherwise every render would start a new query.
    [encodeFilter(filter), before.from.getTime()]
  );

  const chooseLabels = (next: LabelFilter) => {
    setLabels(next);
    setBudget(undefined);
  };
  const choosePeriod = (next: Period) => {
    setPeriod(next);
    setOffset(0);
    setBudget(undefined);
  };

  const label = rangeLabel(period, offset, range);
  return (
    <Screen title="Analysis">
      <Segmented
        options={[
          { value: 'expense', label: 'Spending' },
          { value: 'income', label: 'Income' },
        ]}
        value={kind}
        onChange={(next) => {
          if (next === kind) return;
          setKind(next);
          // Categories belong to one kind.
          chooseLabels({ ...labels, categoryIds: [] });
        }}
      />
      <FilterBar value={labels} kind={kind} onChange={chooseLabels} />
      <Segmented
        options={[
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
          { value: 'year', label: 'Year' },
          { value: 'custom', label: 'Custom' },
        ]}
        value={period}
        onChange={choosePeriod}
      />
      {period === 'custom' ? (
        <DateRangeFields
          first={first}
          last={last}
          onChange={(nextFirst, nextLast) => {
            setFirst(nextFirst);
            setLast(nextLast);
            setBudget(undefined);
          }}
        />
      ) : (
        <Stepper
          unit={period}
          onPrevious={() => setOffset(offset - 1)}
          onNext={offset < 0 ? () => setOffset(offset + 1) : undefined}>
          <AppText weight="medium" className="text-base">
            {label}
          </AppText>
        </Stepper>
      )}
      {data && renderResults(data)}
    </Screen>
  );

  function renderResults({ items, previous, tags, range: dataRange }: NonNullable<typeof data>) {
    const total = sumAbsolute(items, labels.categoryIds);
    const difference = total - previous;
    const unit = period === 'custom' ? 'period' : period;
    const rowsFor = (by: BreakdownBy) => breakdownRows(by, items, filter, tags);
    const categoryRows = rowsFor('category');
    const tagRows = rowsFor('tag');
    const placeRows = rowsFor('place');
    const more = (by: BreakdownBy) => () => openBreakdown(by, filter, label);

    return (
      <>
        <Card>
          <AppText tone="muted" className="text-sm">
            {kind === 'expense' ? 'Spent' : 'Received'}
          </AppText>
          <AppText weight="strong" adjustsFontSizeToFit numberOfLines={1} className="pt-1 text-4xl">
            {money(total)}
          </AppText>
          <AppText tone="muted" className="pt-1 text-sm">
            {previous === 0
              ? `Nothing to compare with in the ${unit} before`
              : `${money(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than ${
                  running ? `at this point in the ${unit} before` : `the ${unit} before`
                }`}
          </AppText>
          {budget && (
            <View className="pt-4">
              <BudgetProgress limitCents={budget.limitCents} spent={total} note={budget.name} />
            </View>
          )}
        </Card>
        {items.length === 0 ? (
          <AppText tone="muted" className="px-2 text-base">
            No {kind === 'expense' ? 'spending' : 'income'} here. Try another period or filter.
          </AppText>
        ) : (
          <>
            <ChartCard title="Over time">
              <TimeBars key={encodeFilter(filter)} buckets={toBuckets(dataRange, items, labels.categoryIds)} />
            </ChartCard>
            <ChartCard title="By category" count={categoryRows.length} onMore={more('category')}>
              <RankBars rows={categoryRows.slice(0, TOP)} total={total} />
            </ChartCard>
            {tagRows.length > 0 && (
              <ChartCard
                title="By tag"
                count={tagRows.length}
                onMore={more('tag')}
                note="A transaction with several tags counts for each of them, so these can add up to more than 100%.">
                <RankBars rows={tagRows.slice(0, TOP)} total={total} />
              </ChartCard>
            )}
            {placeRows.length > 0 && (
              <ChartCard title="Top places" count={placeRows.length} onMore={more('place')}>
                <RankBars rows={placeRows.slice(0, TOP)} total={total} />
              </ChartCard>
            )}
            <View className="items-center py-2">
              <TextLink
                label={`See ${items.length === 1 ? 'the transaction' : `all ${items.length} transactions`}`}
                onPress={() => openTransactions(filter)}
              />
            </View>
          </>
        )}
      </>
    );
  }
}

type ChartCardProps = {
  title: string;
  note?: string;
  /** How many rows there are in total. More than TOP shows "Show more". */
  count?: number;
  /** Opens the full breakdown. Makes the title tappable too. */
  onMore?: () => void;
  children: ReactNode;
};

function ChartCard({ title, note, count = 0, onMore, children }: ChartCardProps) {
  const { colors } = useTheme();
  return (
    <Card>
      <Pressable
        accessibilityRole={onMore ? 'button' : 'header'}
        disabled={!onMore}
        onPress={onMore}
        className="flex-row items-center justify-between pb-2 active:opacity-60">
        <AppText weight="semi" className="text-lg">
          {title}
        </AppText>
        {onMore && <ChevronRight color={colors.muted} size={20} />}
      </Pressable>
      {children}
      {note && (
        <AppText tone="muted" className="pt-2 text-xs">
          {note}
        </AppText>
      )}
      {onMore && count > TOP && (
        <View className="items-start pt-2">
          <TextLink label={`Show more (${count - TOP})`} onPress={onMore} />
        </View>
      )}
    </Card>
  );
}
