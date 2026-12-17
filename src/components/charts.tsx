import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';
import { useMoney } from '@/lib/money';
import { niceCeiling, type Bucket } from '@/lib/stats';

import { AppText } from './app-text';

const PLOT_HEIGHT = 150;

/** Amounts over time. Tapping a bar shows its exact amount above the chart. */
export function TimeBars({ buckets }: { buckets: Bucket[] }) {
  const money = useMoney();
  const [selected, setSelected] = useState<number | null>(null);
  const top = niceCeiling(Math.max(...buckets.map((bucket) => bucket.cents)));
  const now = new Date();
  // Days that are still to come would pull the average down.
  const past = buckets.filter((bucket) => bucket.from <= now);
  const average = past.reduce((sum, bucket) => sum + bucket.cents, 0) / Math.max(past.length, 1);
  const shown = selected === null ? undefined : buckets[selected];
  const labelEvery = Math.ceil(buckets.length / (buckets[0]?.unit === 'month' ? 12 : 7));

  return (
    <View>
      <AppText tone="muted" className="pb-4 text-sm">
        {shown ? shown.title : `Average per ${buckets[0]?.unit}`}
        {' · '}
        <AppText weight="semi" className="text-sm">
          {money(shown ? shown.cents : Math.round(average))}
        </AppText>
      </AppText>
      <View className="border-b border-line" style={{ height: PLOT_HEIGHT }}>
        {[top, top / 2].map((value, index) => (
          <View
            key={value}
            pointerEvents="none"
            className="border-t border-line"
            style={{ position: 'absolute', left: 0, right: 0, top: (index * PLOT_HEIGHT) / 2 }}>
            <AppText tone="muted" className="text-[11px]">
              {money(value).replace(/\.00$/, '')}
            </AppText>
          </View>
        ))}
        <View className="flex-1 flex-row items-end">
          {buckets.map((bucket, index) => (
            <Pressable
              key={bucket.from.getTime()}
              accessibilityRole="button"
              accessibilityLabel={`${bucket.title}, ${money(bucket.cents)}`}
              accessibilityState={{ selected: selected === index }}
              onPress={() => setSelected(selected === index ? null : index)}
              className="h-full flex-1 items-center justify-end px-px">
              {bucket.cents > 0 && (
                <View
                  className={cn('w-full rounded-t bg-accent', shown && selected !== index && 'opacity-40')}
                  style={{ maxWidth: 24, height: Math.max((bucket.cents / top) * PLOT_HEIGHT, 3) }}
                />
              )}
            </Pressable>
          ))}
        </View>
      </View>
      <View className="flex-row pt-2">
        {buckets.map((bucket, index) => (
          <View key={bucket.from.getTime()} className="flex-1 items-center">
            {index % labelEvery === 0 && (
              // Wider than its bar, so a label is never cut off when the bars are thin.
              <AppText tone="muted" numberOfLines={1} className="w-12 text-center text-[11px]">
                {bucket.label}
              </AppText>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

export type BarRow = { key: string; label: string; cents: number; icon?: ReactNode; onPress: () => void };

/** Compares amounts, largest first. Bars are drawn against the largest one. */
export function RankBars({ rows, total }: { rows: BarRow[]; total: number }) {
  const money = useMoney();
  const largest = rows[0]?.cents ?? 1;
  return (
    <View>
      {rows.map((row) => (
        <Pressable
          key={row.key}
          accessibilityRole="button"
          accessibilityHint="Shows these transactions"
          onPress={row.onPress}
          className="flex-row items-center gap-3 py-2.5 active:opacity-60">
          {row.icon}
          <View className="flex-1 gap-1.5">
            <View className="flex-row justify-between gap-3">
              <AppText weight="medium" numberOfLines={1} className="flex-1 text-sm">
                {row.label}
              </AppText>
              <AppText className="text-sm">
                {money(row.cents)}
                <AppText tone="muted" className="text-sm">
                  {'  '}
                  {Math.round((row.cents / total) * 100)}%
                </AppText>
              </AppText>
            </View>
            <View
              className="h-2 rounded-r bg-accent"
              style={{ width: `${Math.max((row.cents / largest) * 100, 1)}%` }}
            />
          </View>
        </Pressable>
      ))}
    </View>
  );
}
