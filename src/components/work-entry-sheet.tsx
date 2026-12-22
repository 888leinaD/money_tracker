import { useState } from 'react';
import { ScrollView, Switch, View } from 'react-native';

import type { WorkEntry } from '@/db/schema';
import { deleteWorkEntry, saveWorkEntry } from '@/db/work';
import { confirmDestructive } from '@/lib/confirm';
import { addDays, startOfDay } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { hoursText, isWorkday, usualShift, workedMinutes } from '@/lib/work';
import { syncWorkReminders } from '@/lib/work-reminders';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { Chip } from './chip';
import { DateTimeButton } from './date-time-button';
import { Field } from './field';
import { FormRow } from './form-screen';
import { Section } from './section';
import { Sheet } from './sheet';

const BREAKS = [0, 15, 30, 45, 60];

/** Puts the time of `time` on the day of `day`. */
const onDay = (day: Date, time: Date) => {
  const result = startOfDay(day);
  result.setHours(time.getHours(), time.getMinutes());
  return result;
};

type Props = {
  /** The shift to edit. Leave out to add one on `day`. */
  entry?: WorkEntry;
  day: Date;
  onClose: () => void;
};

export function WorkEntrySheet({ entry, day, onClose }: Props) {
  const { colors } = useTheme();
  const work = useSettings((s) => s.work);
  const usual = usualShift(day, work);
  const [date, setDate] = useState(startOfDay(entry?.startedAt ?? day));
  const [start, setStart] = useState(entry?.startedAt ?? usual.startedAt);
  const [end, setEnd] = useState(entry?.endedAt ?? (entry ? new Date() : usual.endedAt));
  const [running, setRunning] = useState(entry ? entry.endedAt === null : false);
  const [breakMinutes, setBreakMinutes] = useState(
    entry?.breakMinutes ?? (isWorkday(day, work) ? work.breakMinutes : 0)
  );
  const [note, setNote] = useState(entry?.note ?? '');

  const startedAt = onDay(date, start);
  let endedAt: Date | null = running ? null : onDay(date, end);
  // An end before the start is the next morning, for night shifts.
  if (endedAt && endedAt <= startedAt) endedAt = addDays(endedAt, 1);
  const future = startedAt > new Date();
  const minutes = workedMinutes({ startedAt, endedAt, breakMinutes });

  const save = () => {
    saveWorkEntry(entry?.id ?? null, { startedAt, endedAt, breakMinutes, note: note.trim() || null });
    syncWorkReminders().catch(() => {});
    onClose();
  };

  return (
    <Sheet
      visible
      onClose={onClose}
      title={entry ? t('Edit hours') : t('Add hours')}
      footer={
        <Button
          label={future ? t('Starts in the future') : t('Save {hours}', { hours: hoursText(minutes) })}
          disabled={future}
          onPress={save}
        />
      }>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-3 px-5 pb-2">
        <FormRow label={t('Day')}>
          <DateTimeButton mode="date" value={date} onChange={setDate} />
        </FormRow>
        <FormRow label={t('Started')}>
          <DateTimeButton mode="time" value={start} onChange={setStart} />
        </FormRow>
        <FormRow label={t('Still at work')}>
          <Switch
            accessibilityLabel={t('Still at work')}
            value={running}
            onValueChange={setRunning}
            trackColor={{ true: colors.accent, false: colors.raised }}
            thumbColor="#FFFFFF"
          />
        </FormRow>
        {!running && (
          <FormRow label={t('Finished')}>
            <DateTimeButton mode="time" value={end} onChange={setEnd} />
          </FormRow>
        )}
        {endedAt && endedAt.getDate() !== startedAt.getDate() && (
          <AppText tone="muted" className="text-sm">
            {t('Finishes the next day.')}
          </AppText>
        )}
        <Section title={t('Unpaid break')}>
          <View className="flex-row flex-wrap gap-2">
            {BREAKS.map((value) => (
              <Chip
                key={value}
                label={value === 0 ? t('None') : t('{count} min', { count: value })}
                selected={breakMinutes === value}
                onPress={() => setBreakMinutes(value)}
              />
            ))}
          </View>
        </Section>
        <Field accessibilityLabel={t('Note')} placeholder={t('Add a note')} value={note} onChangeText={setNote} />
        {entry && (
          <Button
            variant="danger"
            label={t('Delete these hours')}
            onPress={() =>
              confirmDestructive({
                title: t('Delete these hours?'),
                message: t('This cannot be undone.'),
                action: t('Delete'),
                onConfirm: () => {
                  deleteWorkEntry(entry.id);
                  syncWorkReminders().catch(() => {});
                  onClose();
                },
              })
            }
          />
        )}
      </ScrollView>
    </Sheet>
  );
}
