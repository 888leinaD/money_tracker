import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Space to leave under a button at the bottom of a KeyboardAvoidingView.
 * While the keyboard is open it covers the system bar, and on Android the safe area can even grow
 * by the keyboard's height, which would leave a hole above it.
 */
export function useBottomGap() {
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return keyboardOpen ? 16 : Math.max(insets.bottom, 16);
}
