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
import { BackHandler, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { menuProgress, menuWidth, moveMenu, openMenu, settleMenu, useSideMenu } from '@/lib/side-menu-store';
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
    label: t('Backup and export'),
    detail: t('Backup file and CSV for Excel'),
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
  const reduceMotion = useReducedMotion();
  return <IconButton label={t('Menu')} Icon={Menu} onPress={() => openMenu(true, reduceMotion)} />;
}

/**
 * Swiping right on Home pulls the menu out as far as the finger goes; letting go finishes the
 * movement either way. Only rightward swipes: leftward ones belong to the tabs.
 */
export function useMenuPull(enabled: boolean) {
  const width = menuWidth(useWindowDimensions().width);
  const reduceMotion = useReducedMotion();
  return usePanGesture({
    enabled,
    activeOffsetX: [-10000, PULL_START],
    failOffsetX: [-12, 10000],
    failOffsetY: [-16, 16],
    onUpdate: (event) => {
      'worklet';
      menuProgress.value = Math.min(Math.max((event.translationX - PULL_START) / width, 0), 1);
    },
    onDeactivate: (event) => {
      'worklet';
      moveMenu(settleMenu(event.velocityX), reduceMotion);
    },
  });
}

/** How far a finger moves before the pull starts, so a slightly sideways scroll doesn't open it. */
const PULL_START = 16;

/**
 * Drawn once, above everything, near the root. Rolls out from the left and holds everything
 * that is not in the bottom bar. When closed it lets every touch through and is hidden from
 * screen readers.
 */
export function SideMenuHost() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const open = useSideMenu((s) => s.open);
  const width = menuWidth(useWindowDimensions().width);
  // Work hours is only listed once it is turned on in Settings.
  const workEnabled = useSettings((s) => s.work.enabled);

  useEffect(() => {
    if (!open) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      openMenu(false, reduceMotion);
      return true;
    });
    return () => subscription.remove();
  }, [open, reduceMotion]);

  const close = (href?: Href) => {
    openMenu(false, reduceMotion);
    // The menu slides away over the new screen.
    if (href) router.navigate(href);
  };

  // Dragging it back follows the finger too, in both directions until let go.
  const drag = usePanGesture({
    enabled: open,
    activeOffsetX: [-12, 12],
    failOffsetY: [-16, 16],
    onUpdate: (event) => {
      'worklet';
      menuProgress.value = Math.min(Math.max(1 + event.translationX / width, 0), 1);
    },
    onDeactivate: (event) => {
      'worklet';
      moveMenu(settleMenu(event.velocityX), reduceMotion);
    },
  });

  const backdrop = useAnimatedStyle(() => ({ opacity: menuProgress.value }));
  // A little further than its width, so the shadow is gone too when closed.
  const panel = useAnimatedStyle(() => ({ transform: [{ translateX: (menuProgress.value - 1) * (width + 32) }] }));

  return (
    <GestureDetector gesture={drag}>
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents={open ? 'auto' : 'none'}
        accessibilityViewIsModal={open}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }, backdrop]}>
          <Pressable accessibilityLabel={t('Close menu')} onPress={() => close()} style={{ flex: 1 }} />
        </Animated.View>
        <Animated.View
          style={[
            {
              width,
              flex: 1,
              backgroundColor: theme.colors.surface,
              borderTopRightRadius: 28,
              borderBottomRightRadius: 28,
              boxShadow: '8px 0px 28px rgba(0, 0, 0, 0.25)',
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
      </View>
    </GestureDetector>
  );
}
