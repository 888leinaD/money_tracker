import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import SettingsIcon from 'lucide-react-native/icons/settings';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { TimeBars } from '@/components/charts';
import { ClockCard } from '@/components/clock-card';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { TextLink } from '@/components/section';
import { Stepper } from '@/components/stepper';
import { WorkEntrySheet } from '@/components/work-entry-sheet';
import type { DayOff, WorkEntry } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { getDaysOff, getWorkEntries } from '@/db/work';
import { toCsv } from '@/lib/csv';
import { addDays, dayLabel, startOfDay, timeLabel } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { useMoney } from '@/lib/money';
import { periodRange, rangeLabel } from '@/lib/period';
import { useSettings } from '@/lib/settings';
import type { Bucket } from '@/lib/stats';
import {
  clockText,
  dayOffKinds,
  dayOffLabel,
  hoursText,
  isWorkday,
  usualMinutes,
  workedMinutes,
  workStats,
  type WorkStats,
} from '@/lib/work';

const shortHours = (minutes: number) => `${+(minutes / 60).toFixed(1)}h`;

export default function WorkScreen() {
  const money = useMoney();
  const work = useSettings((s) => s.work);
  const [offset, setOffset] = useState(0);
  const [adding, setAdding] = useState(false);
  const range = periodRange('month', offset);
  const before = periodRange('month', offset - 1);
  const year = { from: new Date(range.from.getFullYear(), 0, 1), to: new Date(range.from.getFullYear() + 1, 0, 1) };

  const data = useDbQuery(
    async () => ({
      entries: getWorkEntries(range),
      daysOff: getDaysOff(range),
      beforeEntries: getWorkEntries(before),
      beforeDaysOff: getDaysOff(before),
      yearDaysOff: getDaysOff(year),
    }),
    [range.from.getTime()]
  );

  if (!work.enabled) {
    return (
      <Page title={t('Work hours')}>
        <AppText tone="muted" className="px-2 text-base">
          {t('Work hours is turned off. Turn it on in Settings.')}
        </AppText>
      </Page>
    );
  }
  if (!data) return <View className="flex-1 bg-bg" />;

  const now = new Date();
  const running = offset === 0;
  // While the month is still going, compare with the same part of last month.
  const beforeCut = running
    ? new Date(
        Math.min(
          addDays(before.from, Math.ceil((now.getTime() - range.from.getTime()) / 86_400_000)).getTime(),
          before.to.getTime()
        )
      )
    : before.to;
  const stats = workStats(data.entries, data.daysOff, work, range, now);
  const beforeStats = workStats(
    data.beforeEntries.filter((entry) => entry.startedAt < beforeCut),
    data.beforeDaysOff.filter((off) => off.day < beforeCut),
    work,
    { from: before.from, to: beforeCut },
    now
  );
  const overtime = stats.worked - stats.expected;
  const vacationUsed = data.yearDaysOff.filter((off) => off.type === 'vacation').length;

  return (
    <Page
      title={t('Work hours')}
      actions={
        <>
          <IconButton label={t('Add hours')} Icon={Plus} onPress={() => setAdding(true)} />
          <IconButton label={t('Work settings')} Icon={SettingsIcon} onPress={() => router.push('/work/settings')} />
        </>
      }>
      {running && <ClockCard />}
      <Stepper
        unit="month"
        onPrevious={() => setOffset(offset - 1)}
        onNext={offset < 0 ? () => setOffset(offset + 1) : undefined}>
        <AppText weight="medium" className="text-base">
          {rangeLabel('month', offset, range)}
        </AppText>
      </Stepper>

      <Card>
        <AppText tone="muted" className="text-sm">
          {t('Worked')}
        </AppText>
        <AppText weight="strong" className="pt-1 text-4xl">
          {hoursText(stats.worked)}
        </AppText>
        {stats.expected > 0 && (
          <AppText tone={overtime >= 0 ? 'positive' : 'negative'} weight="medium" className="pt-1 text-sm">
            {overtime === 0
              ? t('Exactly your usual hours')
              : overtime > 0
                ? t('{hours} overtime', { hours: hoursText(overtime) })
                : t('{hours} under your usual hours', { hours: hoursText(-overtime) })}
            <AppText tone="muted" className="text-sm">
              {' '}
              ·{' '}
              {running
                ? t('usual {hours} so far', { hours: hoursText(stats.expected) })
                : t('usual {hours}', { hours: hoursText(stats.expected) })}
            </AppText>
          </AppText>
        )}
        <View className="flex-row flex-wrap gap-x-6 gap-y-3 pt-4">
          <Stat label={t('Days worked')} value={String(stats.daysWorked)} />
          <Stat label={t('Average day')} value={stats.daysWorked ? hoursText(stats.worked / stats.daysWorked) : '–'} />
          <Stat
            label={t('Usual times')}
            value={
              stats.averageStart === null
                ? '–'
                : `${clockText(stats.averageStart)}${stats.averageEnd !== null ? ` – ${clockText(stats.averageEnd)}` : ''}`
            }
          />
          {work.hourlyRateCents !== null && (
            <Stat label={t('Earned')} value={money(Math.round((stats.worked / 60) * work.hourlyRateCents))} />
          )}
        </View>
      </Card>

      <CompareCard stats={stats} before={beforeStats} running={running} />

      {stats.perDay.size > 0 && (
        <Card>
          <AppText weight="semi" accessibilityRole="header" className="pb-2 text-lg">
            {t('Each day')}
          </AppText>
          <TimeBars
            key={range.from.getTime()}
            buckets={dayBuckets(range, stats)}
            format={hoursText}
            axisFormat={shortHours}
            summary={t('Usual day: {hours}. Tap a bar for that day.', { hours: hoursText(usualMinutes(work)) })}
          />
        </Card>
      )}

      <Card>
        <AppText weight="semi" accessibilityRole="header" className="pb-2 text-lg">
          {t('Days off')}
        </AppText>
        <AppText className="text-base">
          {t('Vacation: {used} of {count} days used in {year}, {left} left', {
            used: vacationUsed,
            count: work.vacationDaysPerYear,
            year: range.from.getFullYear(),
            left: Math.max(work.vacationDaysPerYear - vacationUsed, 0),
          })}
        </AppText>
        <AppText tone="muted" className="pt-1 text-sm">
          {t('This month:')} {dayOffKinds.map((type) => `${dayOffLabel(type)} ${stats.daysOff[type]}`).join(' · ')}
        </AppText>
        <AppText tone="muted" className="pt-2 text-xs">
          {t("Mark a day off by tapping it below. Days off don't count against your usual hours.")}
        </AppText>
      </Card>

      <DayList range={range} entries={data.entries} daysOff={data.daysOff} />

      <View className="items-center py-2">
        <TextLink
          label={t('Export this month as CSV')}
          onPress={() => exportMonth(rangeLabel('month', offset, range), data.entries, data.daysOff)}
        />
      </View>
      {adding && <WorkEntrySheet day={new Date()} onClose={() => setAdding(false)} />}
    </Page>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <AppText tone="muted" className="text-xs">
        {label}
      </AppText>
      <AppText weight="semi" className="text-base">
        {value}
      </AppText>
    </View>
  );
}

function CompareCard({ stats, before, running }: { stats: WorkStats; before: WorkStats; running: boolean }) {
  if (before.worked === 0 && before.daysWorked === 0) return null;
  const change = stats.worked - before.worked;
  const overtimeNow = stats.worked - stats.expected;
  const overtimeBefore = before.worked - before.expected;
  return (
    <Card>
      <AppText weight="semi" accessibilityRole="header" className="pb-2 text-lg">
        {t('Compared with last month')}
      </AppText>
      <Row label={t('Worked')} now={hoursText(stats.worked)} before={hoursText(before.worked)} change={change} />
      <Row label={t('Days worked')} now={String(stats.daysWorked)} before={String(before.daysWorked)} />
      <Row
        label={t('Overtime')}
        now={hoursText(overtimeNow)}
        before={hoursText(overtimeBefore)}
        change={overtimeNow - overtimeBefore}
      />
      <Row label={t('Sick days')} now={String(stats.daysOff.sick)} before={String(before.daysOff.sick)} />
      {running && (
        <AppText tone="muted" className="pt-2 text-xs">
          {t('Up to the same day of last month, so the two are fair to compare.')}
        </AppText>
      )}
    </Card>
  );
}

function Row({ label, now, before, change }: { label: string; now: string; before: string; change?: number }) {
  return (
    <View className="flex-row items-center gap-3 py-1.5">
      <AppText className="flex-1 text-base">{label}</AppText>
      <AppText tone="muted" className="text-sm">
        {before} →
      </AppText>
      <AppText weight="semi" className="text-base">
        {now}
      </AppText>
      {change !== undefined && change !== 0 && (
        <AppText tone="muted" className="w-16 text-right text-sm">
          {change > 0 ? '+' : '−'}
          {hoursText(Math.abs(change))}
        </AppText>
      )}
    </View>
  );
}

function dayBuckets(range: { from: Date; to: Date }, stats: WorkStats): Bucket[] {
  const buckets: Bucket[] = [];
  for (let day = range.from; day < range.to; day = addDays(day, 1)) {
    buckets.push({
      from: day,
      to: addDays(day, 1),
      unit: 'day',
      label: String(day.getDate()),
      title: dayLabel(day),
      cents: stats.perDay.get(day.getTime()) ?? 0,
    });
  }
  return buckets;
}

/** Past days with hours, a day off, or a workday with nothing clocked. Newest first. */
function DayList({
  range,
  entries,
  daysOff,
}: {
  range: { from: Date; to: Date };
  entries: WorkEntry[];
  daysOff: DayOff[];
}) {
  const work = useSettings((s) => s.work);
  const now = new Date();
  const days: Date[] = [];
  const last = range.to < now ? range.to : addDays(startOfDay(now), 1);
  for (let day = addDays(last, -1); day >= range.from; day = addDays(day, -1)) days.push(day);

  const rows = days
    .map((day) => {
      const own = entries.filter((entry) => startOfDay(entry.startedAt).getTime() === day.getTime());
      const off = daysOff.find((each) => each.day.getTime() === day.getTime());
      return { day, own, off };
    })
    .filter(({ day, own, off }) => own.length > 0 || off || isWorkday(day, work));
  if (rows.length === 0) return null;

  return (
    <Card>
      <AppText weight="semi" accessibilityRole="header" className="pb-1 text-lg">
        {t('Days')}
      </AppText>
      {rows.map(({ day, own, off }) => {
        const minutes = own.reduce((sum, entry) => sum + workedMinutes(entry, now), 0);
        const times = own
          .map((entry) => `${timeLabel(entry.startedAt)} – ${entry.endedAt ? timeLabel(entry.endedAt) : t('now')}`)
          .join(', ');
        return (
          <Pressable
            key={day.getTime()}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/work/day', params: { day: day.getTime() } })}
            className="flex-row items-center gap-3 py-2 active:opacity-60">
            <View className="flex-1">
              <AppText weight="medium" className="text-base">
                {dayLabel(day)}
              </AppText>
              <AppText tone="muted" numberOfLines={1} className="text-sm">
                {[off && dayOffLabel(off.type), times || (!off && t('Nothing clocked'))].filter(Boolean).join(' · ')}
              </AppText>
            </View>
            <AppText weight="semi" tone={minutes === 0 && !off ? 'muted' : 'content'} className="text-base">
              {minutes > 0 ? hoursText(minutes) : off ? '' : '0h'}
            </AppText>
          </Pressable>
        );
      })}
    </Card>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
const dateText = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const timeText = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

async function exportMonth(label: string, entries: WorkEntry[], daysOff: DayOff[]) {
  const now = new Date();
  const rows = [
    ...entries.map((entry) => ({
      at: entry.startedAt.getTime(),
      cells: [
        dateText(entry.startedAt),
        timeText(entry.startedAt),
        entry.endedAt ? timeText(entry.endedAt) : '',
        String(entry.breakMinutes),
        (workedMinutes(entry, now) / 60).toFixed(2),
        '',
        entry.note ?? '',
      ],
    })),
    ...daysOff.map((off) => ({
      at: off.day.getTime(),
      cells: [dateText(off.day), '', '', '', '0.00', dayOffLabel(off.type), off.note ?? ''],
    })),
  ].sort((a, b) => a.at - b.at);
  if (rows.length === 0) {
    Alert.alert(t('Nothing to export'), t('This month has no hours or days off yet.'));
    return;
  }
  try {
    const file = new File(Paths.cache, `work-hours-${label.replace(/\s+/g, '-').toLowerCase()}.csv`);
    if (file.exists) file.delete();
    file.create();
    await file.write(
      '\uFEFF' +
        toCsv([
          [t('Date'), t('Start'), t('End'), t('Break (min)'), t('Hours'), t('Day off'), t('Note')],
          ...rows.map((row) => row.cells),
        ])
    );
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: t('Save or send the CSV file'),
      UTI: 'public.comma-separated-values-text',
    });
  } catch {
    Alert.alert(t('Could not export'), t('Please try again.'));
  }
}
