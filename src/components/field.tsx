import { TextInput, type TextInputProps } from 'react-native';

import { useTheme } from '@/theme/theme';

export function Field(props: TextInputProps) {
  const { colors, isDark } = useTheme();
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      selectionColor={colors.accent}
      keyboardAppearance={isDark ? 'dark' : 'light'}
      className="h-14 rounded-2xl border border-line bg-surface px-4 font-regular text-base text-content focus:border-accent"
      {...props}
    />
  );
}
