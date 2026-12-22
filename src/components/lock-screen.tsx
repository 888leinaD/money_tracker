import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { unlock } from '@/lib/app-lock';
import { t } from '@/lib/i18n';

import { AppText } from './app-text';
import { Button } from './button';

/** Covers the whole app until the phone confirms who is holding it. */
export function LockScreen() {
  // Ask straight away; the button is for after a cancelled prompt.
  useEffect(() => {
    void unlock();
  }, []);

  return (
    <View
      style={StyleSheet.absoluteFill}
      className="items-center justify-center gap-6 bg-bg px-8"
      accessibilityViewIsModal
      importantForAccessibility="yes">
      <Image
        source={require('../../assets/icon.png')}
        accessibilityIgnoresInvertColors
        style={{ width: 96, height: 96, borderRadius: 22 }}
      />
      <AppText weight="semi" className="text-center text-xl">
        {t('Bloceq is locked')}
      </AppText>
      <Button label={t('Unlock')} onPress={() => void unlock()} className="self-stretch" />
    </View>
  );
}
