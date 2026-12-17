import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';

import { AppText } from './app-text';

type Props<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** One choice out of a few. */
export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View className="flex-row rounded-2xl bg-raised p-1">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={cn('h-11 flex-1 items-center justify-center rounded-xl', selected && 'bg-surface')}>
            <AppText weight="medium" tone={selected ? 'content' : 'muted'} numberOfLines={1} className="text-sm">
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
