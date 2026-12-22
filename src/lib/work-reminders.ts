import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { getActiveEntry, getDaysOff, getWorkEntries } from '@/db/work';

import { t } from '@/lib/i18n';
import { addDays, startOfDay } from './dates';
import { useSettings } from './settings';
import { isWorkday, usualShift } from './work';

const PREFIX = 'work-';
const CHANNEL = 'work';
/** How long after the usual time a reminder comes. */
const GRACE_MINUTES = { in: 10, out: 15 };
/** Reminders are planned this far ahead, and planned again every time the app opens. */
const DAYS_AHEAD = 14;

/** Shows reminders that arrive while the app is open, too. */
export function setUpNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/** Asks once, when reminders are turned on. Returns whether they are allowed. */
export async function allowReminders() {
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: t('Work reminders'),
    importance: AndroidImportance.HIGH,
  });
}

const at = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60_000);

/**
 * Plans "clock in?" and "clock out?" reminders from the work settings and what was already clocked.
 * Safe to call often: it replaces every work reminder it planned before.
 */
export async function syncWorkReminders(now = new Date()) {
  if (Platform.OS === 'web') return;
  const planned = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    planned
      .filter((request) => request.identifier.startsWith(PREFIX))
      .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier))
  );

  const { work } = useSettings.getState();
  if (!work.enabled || work.mode !== 'manual' || !work.reminders) return;
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  await ensureChannel();

  const today = startOfDay(now);
  const off = new Set(getDaysOff({ from: today, to: addDays(today, DAYS_AHEAD) }).map((day) => day.day.getTime()));
  const active = getActiveEntry(now);
  const clockedToday = getWorkEntries({ from: today, to: addDays(today, 1) }).length > 0;

  const schedule = (identifier: string, date: Date, title: string, body: string) =>
    Notifications.scheduleNotificationAsync({
      identifier: PREFIX + identifier,
      content: { title, body, data: { url: '/work' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });

  const jobs: Promise<string>[] = [];
  for (let day = today; day < addDays(today, DAYS_AHEAD); day = addDays(day, 1)) {
    if (!isWorkday(day, work) || off.has(day.getTime())) continue;
    if (day.getTime() === today.getTime() && (clockedToday || active)) continue;
    const remindAt = at(usualShift(day, work).startedAt, GRACE_MINUTES.in);
    if (remindAt > now) {
      jobs.push(
        schedule(
          `in-${day.getTime()}`,
          remindAt,
          t('Did you start work?'),
          t('You usually clock in by now. Tap to clock in.')
        )
      );
    }
  }
  if (active && !active.endedAt) {
    // The usual end of the day the shift started on.
    const remindAt = at(usualShift(active.startedAt, work).endedAt, GRACE_MINUTES.out);
    if (remindAt > now) {
      jobs.push(schedule('out', remindAt, t('Still at work?'), t('You usually finish by now. Tap to clock out.')));
    }
  }
  await Promise.all(jobs);
}
