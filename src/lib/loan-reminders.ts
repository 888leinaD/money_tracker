import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { getLoans } from '@/db/loans';

import { startOfDay } from './dates';
import { t } from './i18n';
import { formatMoney } from './money';
import { useSettings } from './settings';

const PREFIX = 'loan-';
const CHANNEL = 'loans';
/** Reminders come in the morning of the due day. */
const REMIND_HOUR = 9;

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: t('Loan reminders'),
    importance: AndroidImportance.HIGH,
  });
}

/** Asked when a loan gets a due date. Returns whether reminders are allowed. */
export async function allowLoanReminders() {
  if (Platform.OS === 'web') return false;
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Plans a reminder on the due day of every loan that isn't paid back.
 * Safe to call often: it replaces every loan reminder it planned before.
 */
export async function syncLoanReminders(now = new Date()) {
  if (Platform.OS === 'web') return;
  const planned = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    planned
      .filter((request) => request.identifier.startsWith(PREFIX))
      .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier))
  );
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  await ensureChannel();

  const { currency } = useSettings.getState();
  const loans = await getLoans();
  await Promise.all(
    loans
      .filter((loan) => loan.leftCents > 0 && loan.dueAt)
      .map((loan) => {
        const date = startOfDay(loan.dueAt!);
        date.setHours(REMIND_HOUR);
        if (date <= now) return null;
        const amount = formatMoney(loan.leftCents, currency);
        const lent = loan.direction === 'lent';
        return Notifications.scheduleNotificationAsync({
          identifier: `${PREFIX}${loan.id}`,
          content: {
            title: lent
              ? t('{name} should pay you back today', { name: loan.person })
              : t('Pay back {name} today', { name: loan.person }),
            body: lent ? t('{amount} is still owed to you.', { amount }) : t('You still owe {amount}.', { amount }),
            data: { url: `/loan/${loan.id}` },
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
        });
      })
  );
}
