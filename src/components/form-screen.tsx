import { router } from 'expo-router';
import X from 'lucide-react-native/icons/x';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/lib/i18n';
import { useBottomGap } from '@/lib/use-bottom-gap';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { IconButton } from './icon-button';

export const closeForm = () => (router.canGoBack() ? router.back() : router.replace('/'));

type Props = {
  heading: string;
  saveLabel: string;
  /** What is still needed. Shown on the button instead of `saveLabel`. */
  missing?: string | null;
  onSave: () => void;
  children: ReactNode;
};

/** Frame for every form: heading, close button, and a save button that stays in view. */
export function FormScreen({ heading, saveLabel, missing, onSave, children }: Props) {
  const insets = useSafeAreaInsets();
  const bottomGap = useBottomGap();
  return (
    <KeyboardAvoidingView
      className="flex-1 bg-bg"
      style={{ paddingTop: Platform.OS === 'ios' ? 0 : insets.top }}
      behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: Platform.OS === 'ios' ? 20 : 12, paddingBottom: 24 }}>
        <View className="w-full max-w-xl gap-6 self-center px-5">
          <View className="flex-row items-center justify-between">
            <AppText weight="strong" accessibilityRole="header" className="flex-1 text-2xl">
              {heading}
            </AppText>
            <IconButton label={t('Close')} Icon={X} onPress={closeForm} />
          </View>
          {children}
        </View>
      </ScrollView>
      <View className="w-full max-w-xl self-center border-t border-line px-5 pt-3" style={{ paddingBottom: bottomGap }}>
        <Button label={missing ?? saveLabel} disabled={Boolean(missing)} onPress={onSave} />
      </View>
    </KeyboardAvoidingView>
  );
}

export function AmountInput(props: TextInputProps) {
  const { colors, isDark } = useTheme();
  return (
    <TextInput
      accessibilityLabel={t('Amount')}
      placeholder="0.00"
      placeholderTextColor={colors.muted}
      selectionColor={colors.accent}
      keyboardAppearance={isDark ? 'dark' : 'light'}
      keyboardType="decimal-pad"
      className="h-20 p-0 font-strong text-[48px] text-content web:outline-none"
      {...props}
    />
  );
}

/** A labelled row inside a form, with its control on the right. */
export function FormRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="min-h-14 flex-row items-center justify-between rounded-2xl border border-line bg-surface p-1.5 pl-4">
      <AppText className="text-base">{label}</AppText>
      {children}
    </View>
  );
}
