import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import ChartPie from 'lucide-react-native/icons/chart-pie';
import House from 'lucide-react-native/icons/house';
import Plus from 'lucide-react-native/icons/plus';
import Target from 'lucide-react-native/icons/target';
import User from 'lucide-react-native/icons/user';
import { Fragment, useEffect } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';

const BAR_HEIGHT = 68;
const PADDING = 6;
const SLOTS = 5;

const tabs: Record<string, { label: string; Icon: typeof House }> = {
  index: { label: 'Home', Icon: House },
  insights: { label: 'Insights', Icon: ChartPie },
  budgets: { label: 'Budgets', Icon: Target },
  profile: { label: 'Profile', Icon: User },
};

const bottomGap = (inset: number) => Math.max(inset, 14);

export function useTabBarSpace() {
  return bottomGap(useSafeAreaInsets().bottom) + BAR_HEIGHT + 24;
}

const tick = () => {
  if (Platform.OS !== 'web') void Haptics.selectionAsync();
};

export function FloatingTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const barWidth = Math.min(window.width - 32, 440);
  const slotWidth = (barWidth - PADDING * 2 - 2) / SLOTS;
  // The add button sits in the middle slot, so later tabs move over by one.
  const slot = state.index < 2 ? state.index : state.index + 1;

  const x = useSharedValue(slot * slotWidth);
  useEffect(() => {
    const target = slot * slotWidth;
    x.value = reduceMotion ? target : withSpring(target, { damping: 22, stiffness: 240 });
  }, [slot, slotWidth, reduceMotion, x]);
  const highlight = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: bottomGap(insets.bottom), alignItems: 'center' }}>
      <View
        className="flex-row items-center rounded-full border border-line bg-surface"
        style={{
          width: barWidth,
          height: BAR_HEIGHT,
          padding: PADDING,
          boxShadow: '0px 10px 28px rgba(0, 0, 0, 0.28)',
        }}>
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: PADDING,
              top: PADDING,
              bottom: PADDING,
              width: slotWidth,
              borderRadius: 999,
              backgroundColor: `${colors.accent}24`,
            },
            highlight,
          ]}
        />
        {state.routes.map((route, index) => {
          const tab = tabs[route.name];
          if (!tab) return null;
          const focused = state.index === index;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (focused || event.defaultPrevented) return;
            tick();
            navigateToTab(route.key);
          };
          return (
            <Fragment key={route.key}>
              {index === 2 && (
                <View className="flex-1 items-center">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Add transaction"
                    onPress={() => {
                      tick();
                      router.push('/add');
                    }}
                    className="h-14 w-14 items-center justify-center rounded-full bg-accent active:opacity-80">
                    <Plus color={colors['on-accent']} size={26} strokeWidth={2.5} />
                  </Pressable>
                </View>
              )}
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={tab.label}
                onPress={onPress}
                className="h-full flex-1 items-center justify-center gap-1">
                <tab.Icon color={focused ? colors.accent : colors.muted} size={22} />
                <AppText
                  weight="medium"
                  tone={focused ? 'accent' : 'muted'}
                  maxFontSizeMultiplier={1.2}
                  numberOfLines={1}
                  className="text-[11px]">
                  {tab.label}
                </AppText>
              </Pressable>
            </Fragment>
          );
        })}
      </View>
    </View>
  );
}
