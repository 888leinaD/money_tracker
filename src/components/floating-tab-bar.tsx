import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import Camera from 'lucide-react-native/icons/camera';
import ChartPie from 'lucide-react-native/icons/chart-pie';
import House from 'lucide-react-native/icons/house';
import Plus from 'lucide-react-native/icons/plus';
import Target from 'lucide-react-native/icons/target';
import User from 'lucide-react-native/icons/user';
import { Fragment, useState } from 'react';
import { Alert, Animated, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/lib/i18n';
import { startReading } from '@/lib/read-receipt';
import { takeReceiptPhoto } from '@/lib/receipt-photo';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';

const BAR_HEIGHT = 68;
const CAMERA_SIZE = 56;
const CAMERA_GAP = 12;
const PADDING = 6;
const SLOTS = 5;

const tabs = (): Record<string, { label: string; Icon: typeof House }> => ({
  index: { label: t('Home'), Icon: House },
  analysis: { label: t('Analysis'), Icon: ChartPie },
  budgets: { label: t('Budgets'), Icon: Target },
  profile: { label: t('Profile'), Icon: User },
});

const bottomGap = (inset: number) => Math.max(inset, 14);

export function useTabBarSpace() {
  // Leaves room for the camera button too, so the last card can scroll out from under it.
  return bottomGap(useSafeAreaInsets().bottom) + BAR_HEIGHT + CAMERA_SIZE + CAMERA_GAP + 16;
}

const tick = () => {
  if (Platform.OS !== 'web') void Haptics.selectionAsync();
};

// The add button sits in the middle slot, so later tabs move over by one.
const slotOf = (index: number) => (index < 2 ? index : index + 1);

export function FloatingTabBar({ state, emitter, navigateToTab, position }: MaterialTopTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();

  const barWidth = Math.min(window.width - 32, 440);
  const slotWidth = (barWidth - PADDING * 2 - 2) / SLOTS;

  // The highlight follows the pages as they are swiped, not only once a tab is chosen.
  const indexes = state.routes.map((_, index) => index);
  const highlightX =
    indexes.length > 1
      ? position.interpolate({
          inputRange: indexes,
          outputRange: indexes.map((index) => slotOf(index) * slotWidth),
          extrapolate: 'clamp',
        })
      : 0;

  return (
    <>
      <CameraButton right={(window.width - barWidth) / 2} bottom={bottomGap(insets.bottom) + BAR_HEIGHT + CAMERA_GAP} />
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
              { transform: [{ translateX: highlightX }] },
            ]}
          />
          {state.routes.map((route, index) => {
            const tab = tabs()[route.name];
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
                      accessibilityLabel={t('Add transaction')}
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
    </>
  );
}

/** Takes a receipt photo, saves it in the gallery and starts a transaction with it, filled in as it is read. */
function CameraButton({ right, bottom }: { right: number; bottom: number }) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);

  const takePhoto = async () => {
    if (busy) return;
    tick();
    setBusy(true);
    try {
      const result = await takeReceiptPhoto();
      if (result.status === 'no-camera') {
        Alert.alert(
          t('No camera access'),
          t('Allow Bloceq to use the camera in your phone settings to take receipt photos.')
        );
      } else if (result.status === 'saved') {
        router.push({
          pathname: '/add',
          params: {
            photoUri: result.photo.uri,
            reading: startReading(result.pages),
            ...(result.photo.id ? { photoId: result.photo.id } : {}),
          },
        });
      }
    } catch {
      Alert.alert(t('Could not take the photo'), t('Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('Take a receipt photo')}
      accessibilityState={{ busy }}
      onPress={takePhoto}
      className="items-center justify-center rounded-full bg-accent active:opacity-80"
      style={{
        position: 'absolute',
        right,
        bottom,
        width: CAMERA_SIZE,
        height: CAMERA_SIZE,
        boxShadow: '0px 6px 18px rgba(0, 0, 0, 0.24)',
      }}>
      <Camera color={colors['on-accent']} size={24} strokeWidth={2.25} />
    </Pressable>
  );
}
