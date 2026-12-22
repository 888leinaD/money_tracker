import { router, type Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import ArrowDownUp from 'lucide-react-native/icons/arrow-down-up';
import Briefcase from 'lucide-react-native/icons/briefcase';
import Goal from 'lucide-react-native/icons/goal';
import HandCoins from 'lucide-react-native/icons/hand-coins';
import List from 'lucide-react-native/icons/list';
import Menu from 'lucide-react-native/icons/menu';
import Repeat from 'lucide-react-native/icons/repeat';
import Settings from 'lucide-react-native/icons/settings';
import Shapes from 'lucide-react-native/icons/shapes';
import Tag from 'lucide-react-native/icons/tag';
import { useEffect } from 'react';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { useSideMenu } from '@/lib/side-menu-store';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { IconButton } from './icon-button';

const items = (): { label: string; detail: string; Icon: LucideIcon; href: Href }[] => [
  {
    label: t('Transactions'),
    detail: t('Search and filter everything'),
    Icon: List,
    href: '/transactions',
  },
  {
    label: t('Lending'),
    detail: t('Who owes whom'),
    Icon: HandCoins,
    href: '/lending',
  },
  { label: t('Goals'), detail: t('Save up for something'), Icon: Goal, href: '/goals' },
  { label: t('Work hours'), detail: t('Clock in and out, overtime'), Icon: Briefcase, href: '/work' },
  { label: t('Recurring'), detail: t('Rent, salary, subscriptions'), Icon: Repeat, href: '/recurring' },
  {
    label: t('Categories'),
    detail: t('Names, icons and colours'),
    Icon: Shapes,
    href: '/categories',
  },
  {
    label: t('Tags'),
    detail: t('Rename, merge and delete'),
    Icon: Tag,
    href: '/tags',
  },
  {
    label: t('Import and export'),
    detail: t('CSV files for Excel and Sheets'),
    Icon: ArrowDownUp,
    href: '/data',
  },
  {
    label: t('Settings'),
    detail: t('Currency, language and appearance'),
    Icon: Settings,
    href: '/profile',
  },
];

export function MenuButton() {
  const setOpen = useSideMenu((s) => s.setOpen);
  return <IconButton label={t('Menu')} Icon={Menu} onPress={() => setOpen(true)} />;
}

/** Drawn once, near the root. Opened by the menu button or by swiping right on Home. */
export function SideMenuHost() {
  const { open, setOpen } = useSideMenu();
  return open ? <SideMenu onClosed={() => setOpen(false)} /> : null;
}

/** Rolls out from the left and holds everything that is not in the bottom bar. */
function SideMenu({ onClosed }: { onClosed: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const width = Math.min(useWindowDimensions().width * 0.8, 340);
  // Work hours is only listed once it is turned on in Settings.
  const workEnabled = useSettings((s) => s.work.enabled);
  const duration = reduceMotion ? 0 : 220;
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withTiming(1, { duration }));
  }, [duration, progress]);

  const close = (href?: Href) => {
    progress.set(withTiming(0, { duration }));
    setTimeout(() => {
      onClosed();
      if (href) router.navigate(href);
    }, duration);
  };

  // Swiping left closes it again.
  const swipe = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-20, 20],
    failOffsetY: [-16, 16],
    onDeactivate: (event) => {
      if (!event.canceled && (event.translationX < -60 || event.velocityX < -600)) close();
    },
  });

  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value }));
  const panel = useAnimatedStyle(() => ({
    transform: [{ translateX: (progress.value - 1) * width }],
  }));

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => close()}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={[{ flex: 1 }, theme.vars]}>
          <Animated.View
            style={[
              {
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
              },
              backdrop,
            ]}>
            <Pressable accessibilityLabel={t('Close menu')} onPress={() => close()} style={{ flex: 1 }} />
          </Animated.View>
          <GestureDetector gesture={swipe}>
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
              <ScrollView
                contentContainerStyle={{
                  paddingTop: insets.top + 24,
                  paddingBottom: insets.bottom + 24,
                }}>
                <AppText weight="strong" accessibilityRole="header" className="px-6 pb-4 text-2xl">
                  Bloceq
                </AppText>
                {items()
                  .filter((item) => item.href !== '/work' || workEnabled)
                  .map(({ label, detail, Icon, href }) => (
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
          </GestureDetector>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
