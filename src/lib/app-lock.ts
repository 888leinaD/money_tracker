import * as LocalAuthentication from 'expo-local-authentication';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { t } from './i18n';
import { useSettings } from './settings';

/**
 * Away for less than this, the app stays open: taking a receipt photo or sharing a file
 * leaves the app for a moment, and asking again each time would be a nuisance.
 */
const GRACE_MS = 60_000;

/** Settings are read from storage synchronously, so this is right from the first render. */
export const useAppLock = create<{ locked: boolean }>(() => ({ locked: useSettings.getState().appLock }));

let leftAt: number | null = null;

AppState.addEventListener('change', (state) => {
  if (state === 'background') {
    leftAt ??= Date.now();
  } else if (state === 'active') {
    if (leftAt !== null && Date.now() - leftAt >= GRACE_MS && useSettings.getState().appLock) {
      useAppLock.setState({ locked: true });
    }
    leftAt = null;
  }
});

/** Whether the phone has a fingerprint, face or screen lock (PIN, pattern or password) to ask for. */
export async function canUseAppLock() {
  try {
    return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

/** The phone has no way to check who is holding it. */
const unavailable = new Set(['not_enrolled', 'passcode_not_set', 'not_available']);

let prompting = false;

/** Shows the phone's own prompt. Falls back to the PIN if the fingerprint or face isn't recognised. */
export async function authenticate(): Promise<'ok' | 'failed' | 'unavailable'> {
  if (prompting) return 'failed';
  prompting = true;
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: t('Unlock Bloceq'),
      cancelLabel: t('Cancel'),
    });
    if (result.success) return 'ok';
    return unavailable.has(result.error) ? 'unavailable' : 'failed';
  } catch {
    return 'failed';
  } finally {
    prompting = false;
  }
}

export async function unlock() {
  const result = await authenticate();
  if (result === 'failed') return;
  // A lock the phone can't check, e.g. after restoring a backup on a phone without a screen lock,
  // would shut the user out of their own data, so it turns itself off.
  if (result === 'unavailable') useSettings.getState().setAppLock(false);
  useAppLock.setState({ locked: false });
}
