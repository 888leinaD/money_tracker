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
import { currentLocale, t } from '@/lib/i18n';
import { amountInput, parseAmount } from '@/lib/money';
import { useSettings, type WorkSettings } from '@/lib/settings';
import { hoursText, minutesOfDay, usualMinutes } from '@/lib/work';
import { allowReminders, syncWorkReminders } from '@/lib/work-reminders';
import { useTheme } from '@/theme/theme';

// Monday first.
const weekdays = [1, 2, 3, 4, 5, 6, 0];
/** "Mon", "Po", "Mo"… in the app's language. 7 January 2024 was a Sunday. */
const weekdayName = (day: number) =>
  new Date(2024, 0, 7 + day).toLocaleDateString(currentLocale(), { weekday: 'short' });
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
        t('Notifications are off'),
        t('Allow notifications for Bloceq in your phone settings to get reminders.')
      );
      return;
    }
    change({ reminders: on });
  };

  const toggleDay = (day: number) =>
    change({ days: work.days.includes(day) ? work.days.filter((d) => d !== day) : [...work.days, day] });

  return (
    <Page title={t('Work settings')}>
      <Card>
        <AppText weight="semi" className="pb-3 text-lg">
          {t('How hours are tracked')}
        </AppText>
        <Segmented
          options={[
            { value: 'manual', label: t('Clock in and out') },
            { value: 'auto', label: t('Automatic') },
          ]}
          value={work.mode}
          onChange={chooseMode}
        />
        <AppText tone="muted" className="pt-3 text-sm">
          {work.mode === 'auto'
            ? t(
                'Your usual hours are filled in on each workday when it starts. Change any day afterwards, or mark it as a day off. Good for a regular job.'
              )
            : t(
                'Tap Clock in when you start and Clock out when you finish. Good when your hours change from day to day.'
              )}
        </AppText>
      </Card>

      <Card>
        <AppText weight="semi" className="pb-3 text-lg">
          {t('Usual hours')}
        </AppText>
        <View className="flex-row flex-wrap gap-2 pb-4">
          {weekdays.map((day) => (
            <Chip
              key={day}
              label={weekdayName(day)}
              selected={work.days.includes(day)}
              onPress={() => toggleDay(day)}
            />
          ))}
        </View>
        <View className="gap-3">
          <FormRow label={t('Start')}>
            <DateTimeButton
              mode="time"
              value={asTime(work.start)}
              onChange={(date) => change({ start: minutesOfDay(date) })}
            />
          </FormRow>
          <FormRow label={t('End')}>
            <DateTimeButton
              mode="time"
              value={asTime(work.end)}
              onChange={(date) => change({ end: minutesOfDay(date) })}
            />
          </FormRow>
        </View>
        <AppText weight="medium" className="pb-2 pt-4 text-base">
          {t('Unpaid break')}
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          {BREAKS.map((value) => (
            <Chip
              key={value}
              label={value === 0 ? t('None') : t('{count} min', { count: value })}
              selected={work.breakMinutes === value}
              onPress={() => change({ breakMinutes: value })}
            />
          ))}
        </View>
        <AppText tone="muted" className="pt-3 text-sm">
          {work.days.length > 0
            ? t('A usual day is {day}, {week} a week.', {
                day: hoursText(usualMinutes(work)),
                week: hoursText(usualMinutes(work) * work.days.length),
              })
            : t('A usual day is {day}.', { day: hoursText(usualMinutes(work)) })}{' '}
          {t('The break comes off shifts of six hours or more.')}
        </AppText>
      </Card>

      {work.mode === 'manual' && (
        <Card>
          <FormRow label={t('Reminders')}>
            <Switch
              accessibilityLabel={t('Reminders')}
              value={work.reminders}
              onValueChange={toggleReminders}
              trackColor={{ true: colors.accent, false: colors.raised }}
              thumbColor="#FFFFFF"
            />
          </FormRow>
          <AppText tone="muted" className="pt-3 text-sm">
            {t(
              "A notification if you haven't clocked in 10 minutes after your usual start, or are still clocked in 15 minutes after your usual end. Not on days off."
            )}
          </AppText>
        </Card>
      )}

      <Card>
        <AppText weight="semi" className="pb-3 text-lg">
          {t('Extras')}
        </AppText>
        <AppText className="pb-2 text-base">{t('Hourly pay (optional)')}</AppText>
        <Field
          accessibilityLabel={t('Hourly pay')}
          placeholder={t('e.g. 12.50')}
          keyboardType="decimal-pad"
          value={rate}
          onChangeText={setRate}
          onBlur={() => change({ hourlyRateCents: parseAmount(rate) })}
        />
        <AppText tone="muted" className="pb-4 pt-1 text-sm">
          {t("Shows what the month's hours earned. Leave empty to hide it.")}
        </AppText>
        <AppText className="pb-2 text-base">{t('Vacation days per year')}</AppText>
        <Field
          accessibilityLabel={t('Vacation days per year')}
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
        label={t('Turn off work hours')}
        onPress={() => {
          change({ enabled: false });
          router.dismissTo('/profile');
        }}
      />
      <AppText tone="muted" className="px-2 text-sm">
        {t('Turning it off hides it and stops reminders. Your hours are kept for when you turn it back on.')}
      </AppText>
    </Page>
  );
}
