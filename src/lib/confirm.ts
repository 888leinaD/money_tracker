import { Alert, Platform } from 'react-native';

import { t } from './i18n';

type Options = { title: string; message: string; action: string; onConfirm: () => void };

/** Asks before doing something that cannot be undone. */
export function confirmDestructive({ title, message, action, onConfirm }: Options) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: t('Cancel'), style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}
