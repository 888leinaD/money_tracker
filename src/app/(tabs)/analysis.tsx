import { useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BudgetProgress, budgetName } from '@/components/budget-card';
import { breakdownRows, openBreakdown, openTransactions, type BreakdownBy } from '@/components/breakdown';
import { RankBars, TimeBars, type BarRow } from '@/components/charts';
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
import { t } from '@/lib/i18n';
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
      previousItems: await getTransactions(beforeFilter),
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
    <Screen title={t('Analysis')}>
      <Segmented
        options={[
          { value: 'expense', label: t('Spending') },
          { value: 'income', label: t('Income') },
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
          { value: 'week', label: t('Week') },
          { value: 'month', label: t('Month') },
          { value: 'year', label: t('Year') },
          { value: 'custom', label: t('Custom') },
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

  function renderResults({ items, previousItems, tags, range: dataRange }: NonNullable<typeof data>) {
    const total = sumAbsolute(items, labels.categoryIds);
    const previous = sumAbsolute(previousItems, labels.categoryIds);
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
            {kind === 'expense' ? t('Spent') : t('Received')}
          </AppText>
          <AppText weight="strong" adjustsFontSizeToFit numberOfLines={1} className="pt-1 text-4xl">
            {money(total)}
          </AppText>
          <AppText tone="muted" className="pt-1 text-sm">
            {previous === 0
              ? t(`Nothing to compare with in the ${unit} before`)
              : t(
                  `{money} ${difference > 0 ? 'more' : 'less'} than ${running ? 'at this point in ' : ''}the ${unit} before`,
                  { money: money(Math.abs(difference)) }
                )}
          </AppText>
          {budget && (
            <View className="pt-4">
              <BudgetProgress limitCents={budget.limitCents} spent={total} note={budgetName(budget)} />
            </View>
          )}
        </Card>
        {items.length === 0 ? (
          <AppText tone="muted" className="px-2 text-base">
            {kind === 'expense'
              ? t('No spending here. Try another period or filter.')
              : t('No income here. Try another period or filter.')}
          </AppText>
        ) : (
          <>
            <ChartCard title={t('Over time')}>
              <TimeBars key={encodeFilter(filter)} buckets={toBuckets(dataRange, items, labels.categoryIds)} />
            </ChartCard>
            <ChartCard
              title={t('By category')}
              count={categoryRows.length}
              onMore={more('category')}
              fewLabel={t('Show pie chart')}>
              <RankBars rows={categoryRows.slice(0, TOP)} total={total} />
            </ChartCard>
            <CompareCard
              kind={kind}
              now={categoryRows}
              before={breakdownRows('category', previousItems, beforeFilter, tags)}
              title={
                period === 'custom'
                  ? t('Compared with the period before')
                  : offset === 0
                    ? t(`Compared with last ${period}`)
                    : t('Compared with {period}', { period: rangeLabel(period, offset - 1, before) })
              }
              note={
                running ? t(`Up to the same point in the ${unit} before, so the two are fair to compare.`) : undefined
              }
            />
            {tagRows.length > 0 && (
              <ChartCard
                title={t('By tag')}
                count={tagRows.length}
                onMore={more('tag')}
                note={t(
                  'A transaction with several tags counts for each of them, so these can add up to more than 100%.'
                )}>
                <RankBars rows={tagRows.slice(0, TOP)} total={total} />
              </ChartCard>
            )}
            {placeRows.length > 0 && (
              <ChartCard title={t('Top places')} count={placeRows.length} onMore={more('place')}>
                <RankBars rows={placeRows.slice(0, TOP)} total={total} />
              </ChartCard>
            )}
            <View className="items-center py-2">
              <TextLink
                label={t('See all {count} transactions', { count: items.length })}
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
  /** A link shown even when there are TOP rows or fewer, for a screen worth opening anyway. */
  fewLabel?: string;
  children: ReactNode;
};

function ChartCard({ title, note, count = 0, onMore, fewLabel, children }: ChartCardProps) {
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
      {onMore && (count > TOP || fewLabel) && (
        <View className="items-start pt-2">
          <TextLink
            label={count > TOP ? t('Show more ({count})', { count: count - TOP }) : fewLabel!}
            onPress={onMore}
          />
        </View>
      )}
    </Card>
  );
}

type CompareProps = {
  kind: Kind;
  now: BarRow[];
  before: BarRow[];
  title: string;
  note?: string;
};

/** Each category against the period before. More spending is shown as bad, more income as good. */
function CompareCard({ kind, now, before, title, note }: CompareProps) {
  const money = useMoney();
  const [all, setAll] = useState(false);
  const earlier = new Map(before.map((row) => [row.key, row]));
  const rows = [
    ...now.map((row) => ({ row, nowCents: row.cents, beforeCents: earlier.get(row.key)?.cents ?? 0 })),
    // Categories with nothing this time still show how much they dropped.
    ...before
      .filter((row) => !now.some((each) => each.key === row.key))
      .map((row) => ({ row, nowCents: 0, beforeCents: row.cents })),
  ];
  if (rows.length === 0) return null;
  const shown = all ? rows : rows.slice(0, TOP + 2);

  return (
    <Card>
      <AppText weight="semi" accessibilityRole="header" className="pb-3 text-lg">
        {title}
      </AppText>
      {shown.map(({ row, nowCents, beforeCents }) => {
        const change = nowCents - beforeCents;
        const good = kind === 'expense' ? change < 0 : change > 0;
        const percent = beforeCents > 0 ? Math.round((Math.abs(change) / beforeCents) * 100) : null;
        return (
          <Pressable
            key={row.key}
            accessibilityRole="button"
            onPress={row.onPress}
            className="flex-row items-center gap-3 py-2 active:opacity-60">
            {row.icon}
            <View className="flex-1">
              <AppText weight="medium" numberOfLines={1} className="text-base">
                {row.label}
              </AppText>
              <AppText tone="muted" className="text-sm">
                {t('{now} now · {before} before', { now: money(nowCents), before: money(beforeCents) })}
              </AppText>
            </View>
            <AppText weight="semi" tone={change === 0 ? 'muted' : good ? 'positive' : 'negative'} className="text-sm">
              {change === 0
                ? t('Same')
                : `${change > 0 ? '+' : '−'}${money(Math.abs(change))}${percent !== null ? ` (${percent}%)` : ''}`}
            </AppText>
          </Pressable>
        );
      })}
      {note && (
        <AppText tone="muted" className="pt-2 text-xs">
          {note}
        </AppText>
      )}
      {rows.length > TOP + 2 && (
        <View className="items-start pt-2">
          <TextLink
            label={all ? t('Show less') : t('Show more ({count})', { count: rows.length - TOP - 2 })}
            onPress={() => setAll(!all)}
          />
        </View>
      )}
    </Card>
  );
}
