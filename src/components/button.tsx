import { Pressable } from 'react-native';

import { cn } from '@/lib/cn';

import { AppText } from './app-text';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  className?: string;
};

export function Button({ label, onPress, variant = 'primary', disabled, className }: Props) {
  // Disabled buttons stay readable, since their label can say what is missing.
  const primary = variant === 'primary' && !disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={cn(
        'h-14 items-center justify-center rounded-2xl px-5 active:opacity-70',
        primary ? 'bg-accent' : 'bg-raised',
        className
      )}>
      <AppText weight="semi" tone={disabled ? 'muted' : primary ? 'onAccent' : variant === 'danger' ? 'negative' : 'content'} className="text-base">
        {label}
      </AppText>
    </Pressable>
  );
}
