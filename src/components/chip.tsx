import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { cn } from '@/lib/cn';

import { AppText } from './app-text';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: ReactNode;
  accessibilityLabel?: string;
};

export function Chip({ label, selected, onPress, icon, accessibilityLabel = label }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn(
        'h-11 flex-row items-center gap-2 rounded-full border px-4 active:opacity-70',
        selected ? 'border-accent bg-accent/15' : 'border-line bg-surface'
      )}>
      {icon}
      <AppText weight="medium" tone={selected ? 'accent' : 'content'} className="text-sm">
        {label}
      </AppText>
    </Pressable>
  );
}
