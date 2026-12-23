import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert, Switch, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Card, Screen } from '@/components/screen';
import { deleteAllTransactions } from '@/db/queries';
import { addSampleData } from '@/db/seed';
import { authenticate, canUseAppLock } from '@/lib/app-lock';
import { confirmDestructive } from '@/lib/confirm';
import { languageNames, t, type Language } from '@/lib/i18n';
import { useSettings, type LanguageSetting, type ThemePreference } from '@/lib/settings';
import { syncLoanReminders } from '@/lib/loan-reminders';
import { syncWorkReminders } from '@/lib/work-reminders';
import { useTheme } from '@/theme/theme';
import { TextLink } from '@/components/section';

const themes = (): { value: ThemePreference; label: string }[] => [
  { value: 'system', label: t('System') },
  { value: 'light', label: t('Light') },
  { value: 'dark', label: t('Dark') },
];

/** Shown as chips. Changing it only changes the symbol: amounts are not converted. */
const currencies = ['EUR', 'USD', 'GBP', 'CHF', 'CZK', 'PLN', 'HUF', 'RON', 'SEK', 'NOK', 'DKK'];

const confirmDelete = () =>
  confirmDestructive({
    title: t('Delete all transactions?'),
    message: t(
      'Every transaction on this device will be gone. Categories, tags, budgets and loans stay. This cannot be undone.'
    ),
    action: t('Delete all'),
    onConfirm: deleteAllTransactions,
  });

export default function ProfileScreen() {
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const currency = useSettings((s) => s.currency);
  const setCurrency = useSettings((s) => s.setCurrency);
  const language = useSettings((s) => s.language);
  const setLanguage = useSettings((s) => s.setLanguage);
  const workEnabled = useSettings((s) => s.work.enabled);
  const setWork = useSettings((s) => s.setWork);
  const appLock = useSettings((s) => s.appLock);
  const setAppLock = useSettings((s) => s.setAppLock);
  const receiptLookup = useSettings((s) => s.receiptLookup);
  const setReceiptLookup = useSettings((s) => s.setReceiptLookup);
  const { colors } = useTheme();

  const chooseLanguage = (next: LanguageSetting) => {
    if (next === language) return;
    setLanguage(next);
    syncWorkReminders().catch(() => {});
    syncLoanReminders().catch(() => {});
    // The whole app is redrawn in the new language, which starts it over on Home. Come back here.
    setTimeout(() => router.navigate('/profile'), 0);
  };

  const toggleWork = (on: boolean) => {
    setWork({ enabled: on });
    syncWorkReminders().catch(() => {});
    // First stop: setting the usual hours.
    if (on) router.push('/work/settings');
  };
  // Both ways need the owner: turning it on checks the prompt works, turning it off keeps others from doing it.
  const toggleAppLock = async (on: boolean) => {
    if (on && !(await canUseAppLock())) {
      Alert.alert(
        t('No screen lock on this phone'),
        t('Set up a fingerprint, face or PIN in your phone’s settings first.')
      );
      return;
    }
    const result = await authenticate();
    if (result === 'ok' || (!on && result === 'unavailable')) setAppLock(on);
  };

  return (
    <Screen title={t('Profile')}>
      <Card>
        <AppText weight="semi" className="text-lg">
          {t('Currency')}
        </AppText>
        <AppText tone="muted" className="pb-3 pt-1 text-sm">
          {t('Changes how amounts are shown. Amounts you already entered are not converted.')}
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          {currencies.map((code) => (
            <Chip key={code} label={code} selected={currency === code} onPress={() => setCurrency(code)} />
          ))}
        </View>
      </Card>
      <Card>
        <AppText weight="semi" className="pb-3 text-lg">
          {t('Language')}
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          <Chip label={t('System')} selected={language === 'system'} onPress={() => chooseLanguage('system')} />
          {(Object.keys(languageNames) as Language[]).map((code) => (
            <Chip
              key={code}
              label={languageNames[code]}
              selected={language === code}
              onPress={() => chooseLanguage(code)}
            />
          ))}
        </View>
      </Card>
      <Card>
        <AppText weight="semi" className="pb-3 text-lg">
          {t('Appearance')}
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          {themes().map(({ value, label }) => (
            <Chip key={value} label={label} selected={theme === value} onPress={() => setTheme(value)} />
          ))}
        </View>
      </Card>
      <Card>
        <View className="flex-row items-center justify-between gap-3">
          <AppText weight="semi" className="flex-1 text-lg">
            {t('Work hours')}
          </AppText>
          <Switch
            accessibilityLabel={t('Work hours')}
            value={workEnabled}
            onValueChange={toggleWork}
            trackColor={{ true: colors.accent, false: colors.raised }}
            thumbColor="#FFFFFF"
          />
        </View>
        <AppText tone="muted" className="pt-1 text-sm">
          {t('Track when you work: clock in and out, overtime, vacation and sick days, with reminders if you forget.')}
        </AppText>
        {workEnabled && (
          <View className="flex-row gap-5 pt-3">
            <TextLink label={t('Open work hours')} onPress={() => router.push('/work')} />
            <TextLink label={t('Work settings')} onPress={() => router.push('/work/settings')} />
          </View>
        )}
      </Card>
      <Card>
        <View className="flex-row items-center justify-between gap-3">
          <AppText weight="semi" className="flex-1 text-lg">
            {t('App lock')}
          </AppText>
          <Switch
            accessibilityLabel={t('App lock')}
            value={appLock}
            onValueChange={(on) => void toggleAppLock(on)}
            trackColor={{ true: colors.accent, false: colors.raised }}
            thumbColor="#FFFFFF"
          />
        </View>
        <AppText tone="muted" className="pt-1 text-sm">
          {t(
            'Asks for your fingerprint, face or phone PIN when you open Bloceq, and when you come back after more than a minute.'
          )}
        </AppText>
      </Card>
      <Card>
        <View className="flex-row items-center justify-between gap-3">
          <AppText weight="semi" className="flex-1 text-lg">
            {t('Look up Slovak receipts')}
          </AppText>
          <Switch
            accessibilityLabel={t('Look up Slovak receipts')}
            value={receiptLookup === true}
            onValueChange={setReceiptLookup}
            trackColor={{ true: colors.accent, false: colors.raised }}
            thumbColor="#FFFFFF"
          />
        </View>
        <AppText tone="muted" className="pt-1 text-sm">
          {t(
            'Receipts from Slovak shops have an eKasa QR code. Bloceq sends only that code to the Financial Administration and gets back the shop, the total and every item. When it is off, the photo is read on your phone only.'
          )}
        </AppText>
      </Card>
      <Card>
        <AppText weight="semi" className="text-lg">
          {t('Your data')}
        </AppText>
        <AppText tone="muted" className="pt-1 text-base">
          {t('Everything you enter is stored on this device only.')}
        </AppText>
      </Card>
      {__DEV__ && (
        <Card>
          <AppText weight="semi" className="pb-3 text-lg">
            {t('Developer tools')}
          </AppText>
          <Button variant="secondary" label={t('Add sample data')} onPress={addSampleData} />
          <Button className="mt-3" variant="secondary" label={t('Delete all transactions')} onPress={confirmDelete} />
        </Card>
      )}
      <AppText tone="muted" className="pt-2 text-center text-sm">
        Bloceq {Constants.expoConfig?.version ?? ''} · {t('Made by Dafob')}
      </AppText>
    </Screen>
  );
}
