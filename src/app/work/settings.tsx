import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Switch, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { DateTimeButton } from '@/components/date-time-button';
import { Field } from '@/components/field';
import { FormRow } from '@/components/form-screen';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { fillAutomaticShifts } from '@/db/work';
import { startOfDay } from '@/lib/dates';
import { amountInput, parseAmount } from '@/lib/money';
import { useSettings, type WorkSettings } from '@/lib/settings';
import { hoursText, minutesOfDay, usualMinutes } from '@/lib/work';
import { allowReminders, syncWorkReminders } from '@/lib/work-reminders';
import { useTheme } from '@/theme/theme';

// Monday first.
const weekdays = [
  { day: 1, label: 'Mon' },
  { day: 2, label: 'Tue' },
  { day: 3, label: 'Wed' },
  { day: 4, label: 'Thu' },
  { day: 5, label: 'Fri' },
  { day: 6, label: 'Sat' },
  { day: 0, label: 'Sun' },
];
const BREAKS = [0, 15, 30, 45, 60];

/** Minutes after midnight as a time today, for the time picker. */
const asTime = (minutes: number) => {
  const date = startOfDay(new Date());
  date.setHours(0, minutes);
  return date;
};

export default function WorkSettingsScreen() {
  const { colors } = useTheme();
  const work = useSettings((s) => s.work);
  const setWork = useSettings((s) => s.setWork);
  const [rate, setRate] = useState(work.hourlyRateCents === null ? '' : amountInput(work.hourlyRateCents));
  const [vacation, setVacation] = useState(String(work.vacationDaysPerYear));

  const change = (changes: Partial<WorkSettings>) => {
    setWork(changes);
    fillAutomaticShifts();
    syncWorkReminders().catch(() => {});
  };

  const chooseMode = (mode: WorkSettings['mode']) => {
    if (mode === work.mode) return;
    // Automatic mode starts today. It never fills in the past by itself.
    change({ mode, filledUntil: mode === 'auto' ? startOfDay(new Date()).getTime() : work.filledUntil });
  };

  const toggleReminders = async (on: boolean) => {
    if (on && !(await allowReminders())) {
      Alert.alert(
        'Notifications are off',
        'Allow notifications for Money Tracker in your phone settings to get reminders.'
      );
      return;
    }
    change({ reminders: on });
  };

  const toggleDay = (day: number) =>
    change({ days: work.days.includes(day) ? work.days.filter((d) => d !== day) : [...work.days, day] });

  return (
    <Page title="Work settings">
      <Card>
        <AppText weight="semi" className="pb-3 text-lg">
          How hours are tracked
        </AppText>
        <Segmented
          options={[
            { value: 'manual', label: 'Clock in and out' },
            { value: 'auto', label: 'Automatic' },
          ]}
          value={work.mode}
          onChange={chooseMode}
        />
        <AppText tone="muted" className="pt-3 text-sm">
          {work.mode === 'auto'
            ? 'Your usual hours are filled in on each workday when it starts. Change any day afterwards, or mark it as a day off. Good for a regular job.'
            : 'Tap Clock in when you start and Clock out when you finish. Good when your hours change from day to day.'}
        </AppText>
      </Card>

      <Card>
        <AppText weight="semi" className="pb-3 text-lg">
          Usual hours
        </AppText>
        <View className="flex-row flex-wrap gap-2 pb-4">
          {weekdays.map(({ day, label }) => (
            <Chip key={day} label={label} selected={work.days.includes(day)} onPress={() => toggleDay(day)} />
          ))}
        </View>
        <View className="gap-3">
          <FormRow label="Start">
            <DateTimeButton
              mode="time"
              value={asTime(work.start)}
              onChange={(date) => change({ start: minutesOfDay(date) })}
            />
          </FormRow>
          <FormRow label="End">
            <DateTimeButton
              mode="time"
              value={asTime(work.end)}
              onChange={(date) => change({ end: minutesOfDay(date) })}
            />
          </FormRow>
        </View>
        <AppText weight="medium" className="pb-2 pt-4 text-base">
          Unpaid break
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          {BREAKS.map((value) => (
            <Chip
              key={value}
              label={value === 0 ? 'None' : `${value} min`}
              selected={work.breakMinutes === value}
              onPress={() => change({ breakMinutes: value })}
            />
          ))}
        </View>
        <AppText tone="muted" className="pt-3 text-sm">
          A usual day is {hoursText(usualMinutes(work))}
          {work.days.length > 0 ? `, ${hoursText(usualMinutes(work) * work.days.length)} a week` : ''}. The break comes
          off shifts of six hours or more.
        </AppText>
      </Card>

      {work.mode === 'manual' && (
        <Card>
          <FormRow label="Reminders">
            <Switch
              accessibilityLabel="Reminders"
              value={work.reminders}
              onValueChange={toggleReminders}
              trackColor={{ true: colors.accent, false: colors.raised }}
              thumbColor="#FFFFFF"
            />
          </FormRow>
          <AppText tone="muted" className="pt-3 text-sm">
            A notification if you haven&apos;t clocked in 10 minutes after your usual start, or are still clocked in 15
            minutes after your usual end. Not on days off.
          </AppText>
        </Card>
      )}

      <Card>
        <AppText weight="semi" className="pb-3 text-lg">
          Extras
        </AppText>
        <AppText className="pb-2 text-base">Hourly pay (optional)</AppText>
        <Field
          accessibilityLabel="Hourly pay"
          placeholder="e.g. 12.50"
          keyboardType="decimal-pad"
          value={rate}
          onChangeText={setRate}
          onBlur={() => change({ hourlyRateCents: parseAmount(rate) })}
        />
        <AppText tone="muted" className="pb-4 pt-1 text-sm">
          Shows what the month&apos;s hours earned. Leave empty to hide it.
        </AppText>
        <AppText className="pb-2 text-base">Vacation days per year</AppText>
        <Field
          accessibilityLabel="Vacation days per year"
          keyboardType="number-pad"
          value={vacation}
          onChangeText={setVacation}
          onBlur={() => {
            const days = Math.min(Math.max(Number.parseInt(vacation, 10) || 0, 0), 365);
            setVacation(String(days));
            change({ vacationDaysPerYear: days });
          }}
        />
      </Card>

      <Button
        variant="danger"
        label="Turn off work hours"
        onPress={() => {
          change({ enabled: false });
          router.dismissTo('/profile');
        }}
      />
      <AppText tone="muted" className="px-2 text-sm">
        Turning it off hides it and stops reminders. Your hours are kept for when you turn it back on.
      </AppText>
    </Page>
  );
}
