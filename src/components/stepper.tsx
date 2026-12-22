import type { LucideIcon } from 'lucide-react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';
import { t } from '@/lib/i18n';
import { useTheme } from '@/theme/theme';

type Props = {
  unit: string;
  onPrevious: () => void;
  /** Leave out when there is nothing further ahead. */
  onNext?: () => void;
  children: ReactNode;
};

/** Moves back and forth between days or periods. */
export function Stepper({ unit, onPrevious, onNext, children }: Props) {
  return (
    <View className="flex-row items-center justify-between rounded-2xl border border-line bg-surface p-1.5">
      <Arrow label={t(`Previous ${unit}`)} Icon={ChevronLeft} onPress={onPrevious} />
      {children}
      <Arrow label={t(`Next ${unit}`)} Icon={ChevronRight} onPress={onNext} />
    </View>
  );
}

function Arrow({ label, Icon, onPress }: { label: string; Icon: LucideIcon; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      className={cn(
        'h-11 w-11 items-center justify-center rounded-xl bg-raised active:opacity-70',
        !onPress && 'opacity-30'
      )}>
      <Icon color={colors.content} size={20} />
    </Pressable>
  );
}
