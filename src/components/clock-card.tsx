import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { clockIn, clockOut, getActiveEntry, getWorkEntries } from '@/db/work';
import { useDbQuery } from '@/db/use-db-query';
import { addDays, startOfDay, timeLabel } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { hoursText, isWorkday, usualShift, workedMinutes } from '@/lib/work';
import { syncWorkReminders } from '@/lib/work-reminders';

import { AppText } from './app-text';
import { Button } from './button';
import { Card } from './screen';
import { TextLink } from './section';

/** Ticks every 20 seconds, so a running shift counts up on screen. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Whether you're at work, for how long, and one button to clock in or out. */
export function ClockCard({ showLink }: { showLink?: boolean }) {
  const now = useNow();
  const work = useSettings((s) => s.work);
  const data = useDbQuery(async () => {
    const today = startOfDay(new Date());
    return { active: getActiveEntry(), today: getWorkEntries({ from: today, to: addDays(today, 1) }) };
  });
  if (!data) return null;
  const { active, today } = data;
  const todayMinutes = today.reduce((sum, entry) => sum + workedMinutes(entry, now), 0);

  const toggle = () => {
    if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (active) clockOut();
    else clockIn();
    syncWorkReminders().catch(() => {});
  };

  const plannedEnd = active?.endedAt;
  const usual = isWorkday(now, work) ? usualShift(now, work) : null;

  return (
    <Card>
      <View className="flex-row items-center justify-between pb-1">
        <AppText tone="muted" className="text-sm">
          {active ? t('At work') : t('Not at work')}
        </AppText>
        {showLink && <TextLink label={t('Work hours')} onPress={() => router.push('/work')} />}
      </View>
      <AppText weight="strong" className="text-4xl">
        {active ? hoursText(workedMinutes(active, now)) : hoursText(todayMinutes)}
      </AppText>
      <AppText tone="muted" className="pb-4 pt-1 text-sm">
        {active
          ? plannedEnd
            ? t('Since {start} · until {end}', { start: timeLabel(active.startedAt), end: timeLabel(plannedEnd) })
            : t('Since {start}', { start: timeLabel(active.startedAt) })
          : todayMinutes > 0
            ? t('Worked today')
            : usual
              ? t('Usual hours today: {start} – {end}', {
                  start: timeLabel(usual.startedAt),
                  end: timeLabel(usual.endedAt),
                })
              : t('Nothing worked today')}
      </AppText>
      <Button
        label={active ? t('Clock out') : t('Clock in')}
        variant={active ? 'secondary' : 'primary'}
        onPress={toggle}
      />
    </Card>
  );
}
