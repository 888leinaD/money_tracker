import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { useTheme } from '@/theme/theme';

type Props = { label: string; Icon: LucideIcon; onPress: () => void };

export function IconButton({ label, Icon, onPress }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-12 w-12 items-center justify-center rounded-full border border-line bg-surface active:opacity-70">
      <Icon color={colors.content} size={20} />
    </Pressable>
  );
}
