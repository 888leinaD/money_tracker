import type { ReactNode } from 'react';
import { Pressable, ScrollView, View, type PressableProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './app-text';
import { useTabBarSpace } from './floating-tab-bar';
import { MenuButton } from './side-menu';
import { TabSwipe } from './tab-swipe';

type Props = {
  title: string;
  eyebrow?: string;
  actions?: ReactNode;
  children: ReactNode;
};

/** Scrolling page for a tab. Leaves room so the floating tab bar never covers the last item. */
export function Screen({ title, eyebrow, actions, children }: Props) {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  return (
    <TabSwipe>
      <ScrollView
        className="flex-1 bg-bg"
        // On the scroll view itself, so content never slides under the status bar.
        style={{ marginTop: insets.top }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: 12, paddingBottom: tabBarSpace }}>
        <View className="w-full max-w-xl gap-4 self-center px-5">
          <View className="min-h-12 flex-row items-center gap-3">
            <MenuButton />
            <View className="flex-1">
              {eyebrow && (
                <AppText tone="muted" className="text-sm">
                  {eyebrow}
                </AppText>
              )}
              <AppText weight="strong" accessibilityRole="header" numberOfLines={1} className="text-2xl">
                {title}
              </AppText>
            </View>
            {actions}
          </View>
          {children}
        </View>
      </ScrollView>
    </TabSwipe>
  );
}

const card = 'rounded-3xl border border-line bg-surface p-5';

export function Card({ children }: { children: ReactNode }) {
  return <View className={card}>{children}</View>;
}

export function PressableCard({ children, ...props }: Omit<PressableProps, 'children'> & { children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" {...props} className={`${card} active:opacity-70`}>
      {children}
    </Pressable>
  );
}
