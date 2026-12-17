import { router, type Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import HandCoins from 'lucide-react-native/icons/hand-coins';
import List from 'lucide-react-native/icons/list';
import Menu from 'lucide-react-native/icons/menu';
import Settings from 'lucide-react-native/icons/settings';
import Shapes from 'lucide-react-native/icons/shapes';
import Tag from 'lucide-react-native/icons/tag';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { IconButton } from './icon-button';

const items: { label: string; detail: string; Icon: LucideIcon; href: Href }[] = [
  { label: 'Transactions', detail: 'Search and filter everything', Icon: List, href: '/transactions' },
  { label: 'Lending', detail: 'Who owes whom', Icon: HandCoins, href: '/lending' },
  { label: 'Categories', detail: 'Names, icons and colours', Icon: Shapes, href: '/categories' },
  { label: 'Tags', detail: 'Rename, merge and delete', Icon: Tag, href: '/tags' },
  { label: 'Settings', detail: 'Appearance and data', Icon: Settings, href: '/profile' },
];

export function MenuButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton label="Menu" Icon={Menu} onPress={() => setOpen(true)} />
      {open && <SideMenu onClosed={() => setOpen(false)} />}
    </>
  );
}

/** Rolls out from the left and holds everything that is not in the bottom bar. */
function SideMenu({ onClosed }: { onClosed: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const width = Math.min(useWindowDimensions().width * 0.8, 340);
  const duration = reduceMotion ? 0 : 220;
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration });
  }, [duration, progress]);

  const close = (href?: Href) => {
    progress.value = withTiming(0, { duration });
    setTimeout(() => {
      onClosed();
      if (href) router.navigate(href);
    }, duration);
  };

  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateX: (progress.value - 1) * width }] }));

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => close()}>
      <View style={[{ flex: 1 }, theme.vars]}>
        <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)' }, backdrop]}>
          <Pressable accessibilityLabel="Close menu" onPress={() => close()} style={{ flex: 1 }} />
        </Animated.View>
        <Animated.View
          style={[
            {
              width,
              flex: 1,
              backgroundColor: theme.colors.surface,
              borderTopRightRadius: 28,
              borderBottomRightRadius: 28,
            },
            panel,
          ]}>
          <ScrollView contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}>
            <AppText weight="strong" accessibilityRole="header" className="px-6 pb-4 text-2xl">
              Money Tracker
            </AppText>
            {items.map(({ label, detail, Icon, href }) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={() => close(href)}
                className="mx-3 flex-row items-center gap-4 rounded-2xl px-3 py-3 active:bg-raised">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-raised">
                  <Icon color={theme.colors.accent} size={20} />
                </View>
                <View className="flex-1">
                  <AppText weight="semi" className="text-base">
                    {label}
                  </AppText>
                  <AppText tone="muted" className="text-sm">
                    {detail}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
