import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { cn } from '@/lib/cn';
import { t } from '@/lib/i18n';
import { useMoney } from '@/lib/money';
import { niceCeiling, type Bucket } from '@/lib/stats';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';

const PLOT_HEIGHT = 150;
const AXIS_WIDTH = 44;

/** Short axis labels: "€50", "€1.5k". */
function useCompactMoney() {
  const money = useMoney();
  return (cents: number) =>
    cents >= 100_000
      ? `${money(0).replace(/[\d.,]+/, '')}${+(cents / 100_000).toFixed(1)}k`
      : money(cents).replace(/\.00$/, '');
}

type TimeBarsProps = {
  buckets: Bucket[];
  /** How a value reads, money by default. `cents` then holds whatever is counted, like minutes. */
  format?: (value: number) => string;
  /** Short form for the axis. */
  axisFormat?: (value: number) => string;
  /** Replaces "Average per day" while no bar is picked. */
  summary?: string;
};

/** Amounts over time. Tapping a bar shows its exact amount above the chart. */
export function TimeBars({ buckets, format, axisFormat, summary }: TimeBarsProps) {
  const defaultMoney = useMoney();
  const defaultCompact = useCompactMoney();
  const money = format ?? ((value: number) => defaultMoney(value));
  const compactMoney = axisFormat ?? defaultCompact;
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
        {!shown && summary ? (
          summary
        ) : (
          <>
            {shown ? shown.title : t(`Average per ${buckets[0]?.unit ?? 'day'}`)}
            {' · '}
            <AppText weight="semi" className="text-sm">
              {money(shown ? shown.cents : Math.round(average))}
            </AppText>
          </>
        )}
      </AppText>
      <View className="flex-row">
        {/* The axis has its own column, so the first bars never sit under its labels. */}
        <View style={{ width: AXIS_WIDTH, height: PLOT_HEIGHT }}>
          {[top, top / 2].map((value, index) => (
            <AppText
              key={value}
              tone="muted"
              numberOfLines={1}
              className="text-right text-[11px]"
              style={{
                position: 'absolute',
                right: 6,
                top: (index * PLOT_HEIGHT) / 2 - 7,
              }}>
              {compactMoney(value)}
            </AppText>
          ))}
        </View>
        <View className="flex-1 border-b border-line" style={{ height: PLOT_HEIGHT }}>
          {[0, 1].map((index) => (
            <View
              key={index}
              pointerEvents="none"
              className="border-t border-line"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: (index * PLOT_HEIGHT) / 2,
              }}
            />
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
                    style={{
                      maxWidth: 24,
                      height: Math.max((bucket.cents / top) * PLOT_HEIGHT, 3),
                    }}
                  />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      <View className="flex-row pt-2" style={{ paddingLeft: AXIS_WIDTH }}>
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

export type BarRow = {
  key: string;
  label: string;
  cents: number;
  icon?: ReactNode;
  onPress: () => void;
};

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
          accessibilityHint={t('Shows these transactions')}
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

export type Slice = {
  key: string;
  label: string;
  cents: number;
  color: string;
};

const DONUT_SIZE = 220;
const DONUT_THICKNESS = 30;

/**
 * Shares of a whole, clockwise from the top, largest first, in the same order as the list below it.
 * Tapping a slice names it in the middle, so identity never rests on colour alone.
 */
export function Donut({ slices, total }: { slices: Slice[]; total: number }) {
  const money = useMoney();
  const { colors } = useTheme();
  const [selected, setSelected] = useState<string | null>(null);
  const radius = (DONUT_SIZE - DONUT_THICKNESS) / 2;
  const circumference = 2 * Math.PI * radius;
  // A thin gap in the surface colour keeps neighbours apart, even when two categories share a colour.
  const gap = slices.length > 1 ? 2 : 0;
  const shown = slices.find((slice) => slice.key === selected);

  // Where each slice starts along the ring.
  const starts = slices.map((_, index) =>
    slices.slice(0, index).reduce((sum, slice) => sum + (slice.cents / total) * circumference, 0)
  );
  return (
    <View className="items-center">
      <View style={{ width: DONUT_SIZE, height: DONUT_SIZE }}>
        <Svg width={DONUT_SIZE} height={DONUT_SIZE}>
          {/* Rotated inside the drawing, not as a view, so taps still land on the right slice. */}
          <G rotation={-90} origin={`${DONUT_SIZE / 2}, ${DONUT_SIZE / 2}`}>
            {slices.map((slice, index) => {
              const length = (slice.cents / total) * circumference;
              const offset = starts[index];
              return (
                <Circle
                  key={slice.key}
                  cx={DONUT_SIZE / 2}
                  cy={DONUT_SIZE / 2}
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={DONUT_THICKNESS}
                  strokeDasharray={[Math.max(length - gap, 0.5), circumference]}
                  strokeDashoffset={-offset}
                  opacity={shown && shown.key !== slice.key ? 0.3 : 1}
                  onPress={() => setSelected(selected === slice.key ? null : slice.key)}
                />
              );
            })}
            {slices.length === 0 && (
              <Circle
                cx={DONUT_SIZE / 2}
                cy={DONUT_SIZE / 2}
                r={radius}
                fill="none"
                stroke={colors.line}
                strokeWidth={DONUT_THICKNESS}
              />
            )}
          </G>
        </Svg>
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center px-12">
          <AppText tone="muted" numberOfLines={1} className="text-sm">
            {shown ? shown.label : t('Total')}
          </AppText>
          <AppText weight="strong" adjustsFontSizeToFit numberOfLines={1} className="text-2xl">
            {money(shown ? shown.cents : total)}
          </AppText>
          {shown && (
            <AppText tone="muted" className="text-sm">
              {Math.round((shown.cents / total) * 100)}%
            </AppText>
          )}
        </View>
      </View>
      <AppText tone="muted" className="pt-3 text-xs">
        {t('Tap a slice to see what it is')}
      </AppText>
    </View>
  );
}
