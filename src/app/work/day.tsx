import { useLocalSearchParams } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { WorkEntrySheet } from '@/components/work-entry-sheet';
import type { DayOffType, WorkEntry } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { getDaysOff, getWorkEntries, setDayOff } from '@/db/work';
import { addDays, dayLabel, startOfDay, timeLabel } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { dayOffKinds, dayOffLabel, hoursText, workedMinutes } from '@/lib/work';
import { syncWorkReminders } from '@/lib/work-reminders';

export default function WorkDayScreen() {
  const params = useLocalSearchParams<{ day?: string }>();
  const day = startOfDay(params.day ? new Date(Number(params.day)) : new Date());
  const [editing, setEditing] = useState<WorkEntry | 'new' | null>(null);
  const data = useDbQuery(async () => {
    const range = { from: day, to: addDays(day, 1) };
    return { entries: getWorkEntries(range), off: getDaysOff(range)[0] };
  }, [day.getTime()]);
  if (!data) return <View className="flex-1 bg-bg" />;
  const { entries, off } = data;
  const now = new Date();
  const total = entries.reduce((sum, entry) => sum + workedMinutes(entry, now), 0);

  const chooseOff = (type: DayOffType | null) => {
    setDayOff(day, type);
    syncWorkReminders().catch(() => {});
  };

  return (
    <Page
      title={dayLabel(day)}
      actions={<IconButton label={t('Add hours')} Icon={Plus} onPress={() => setEditing('new')} />}>
      <Card>
        <AppText tone="muted" className="text-sm">
          {t('Worked')}
        </AppText>
        <AppText weight="strong" className="pt-1 text-4xl">
          {hoursText(total)}
        </AppText>
        {entries.length === 0 && (
          <AppText tone="muted" className="pt-1 text-sm">
            {off ? dayOffLabel(off.type) : t('Nothing clocked on this day.')}
          </AppText>
        )}
      </Card>

      {entries.length > 0 && (
        <Card>
          <AppText weight="semi" accessibilityRole="header" className="pb-1 text-lg">
            {t('Hours')}
          </AppText>
          {entries.map((entry) => (
            <Pressable
              key={entry.id}
              accessibilityRole="button"
              accessibilityHint={t('Edit these hours')}
              onPress={() => setEditing(entry)}
              className="flex-row items-center gap-3 py-2 active:opacity-60">
              <View className="flex-1">
                <AppText weight="medium" className="text-base">
                  {timeLabel(entry.startedAt)} – {entry.endedAt ? timeLabel(entry.endedAt) : t('still at work')}
                </AppText>
                <AppText tone="muted" numberOfLines={1} className="text-sm">
                  {[
                    entry.breakMinutes > 0 && t('{count} min break', { count: entry.breakMinutes }),
                    entry.isAutomatic && t('Usual hours'),
                    entry.note,
                  ]
                    .filter(Boolean)
                    .join(' · ') || t('Tap to edit')}
                </AppText>
              </View>
              <AppText weight="semi" className="text-base">
                {hoursText(workedMinutes(entry, now))}
              </AppText>
            </Pressable>
          ))}
        </Card>
      )}

      <Button variant="secondary" label={t('Add hours')} onPress={() => setEditing('new')} />

      <Card>
        <AppText weight="semi" accessibilityRole="header" className="text-lg">
          {t('Day off')}
        </AppText>
        <AppText tone="muted" className="pb-3 pt-1 text-sm">
          {t("A day off doesn't count against your usual hours. Usual hours filled in automatically are removed.")}
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          <Chip label={t('Not off')} selected={!off} onPress={() => chooseOff(null)} />
          {dayOffKinds.map((type) => (
            <Chip key={type} label={dayOffLabel(type)} selected={off?.type === type} onPress={() => chooseOff(type)} />
          ))}
        </View>
      </Card>

      {editing && (
        <WorkEntrySheet entry={editing === 'new' ? undefined : editing} day={day} onClose={() => setEditing(null)} />
      )}
    </Page>
  );
}
