import X from 'lucide-react-native/icons/x';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/lib/i18n';
import { useBottomGap } from '@/lib/use-bottom-gap';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { IconButton } from './icon-button';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Stays in view below the content. */
  footer?: ReactNode;
  /** Keeps one height, so a list that shrinks while searching doesn't move the search field. */
  tall?: boolean;
};

/** A layer that slides up over the current screen. */
export function Sheet({ visible, onClose, title, children, footer, tall }: Props) {
  const insets = useSafeAreaInsets();
  const bottomGap = useBottomGap();
  const theme = useTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={[{ flex: 1, justifyContent: 'flex-end' }, theme.vars]}>
        <Pressable
          accessibilityLabel={t('Close')}
          onPress={onClose}
          style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
        />
        <View
          className="w-full max-w-xl self-center rounded-t-3xl border border-line bg-bg"
          style={{ [tall ? 'height' : 'maxHeight']: '85%', marginTop: insets.top, paddingBottom: bottomGap }}>
          <View className="flex-row items-center justify-between px-5 py-4">
            <AppText weight="strong" accessibilityRole="header" className="flex-1 text-xl">
              {title}
            </AppText>
            <IconButton label={t('Close')} Icon={X} onPress={onClose} />
          </View>
          {children}
          {footer && <View className="px-5 pt-3">{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
