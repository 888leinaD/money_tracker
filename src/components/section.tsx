import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from './app-text';

type Props = { title: string; action?: { label: string; onPress: () => void }; children: ReactNode };

/** A titled block, with an optional link on the right of the title. */
export function Section({ title, action, children }: Props) {
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <AppText weight="semi" accessibilityRole="header" className="text-base">
          {title}
        </AppText>
        {action && <TextLink {...action} />}
      </View>
      {children}
    </View>
  );
}

export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={12} onPress={onPress} className="active:opacity-60">
      <AppText weight="medium" tone="accent" className="text-sm">
        {label}
      </AppText>
    </Pressable>
  );
}
