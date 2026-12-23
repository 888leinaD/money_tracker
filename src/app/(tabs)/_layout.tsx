import { TopTabs } from 'expo-router/js-top-tabs';
import { useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { FloatingTabBar } from '@/components/floating-tab-bar';
import { useTheme } from '@/theme/theme';

/**
 * The tabs sit side by side like pages: swiping moves them with the finger, and letting go
 * finishes the turn. Tapping a tab in the bar turns to it.
 */
export default function TabsLayout() {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  return (
    <TopTabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      tabBarPosition="bottom"
      initialLayout={{ width }}
      overScrollMode="never"
      style={{ backgroundColor: colors.bg }}
      screenOptions={{
        sceneStyle: { backgroundColor: colors.bg },
        animationEnabled: !reduceMotion,
        // The tabs next to the one shown must be drawn already, so they can slide in with the finger.
        lazy: false,
      }}>
      <TopTabs.Screen name="index" />
      <TopTabs.Screen name="analysis" />
      <TopTabs.Screen name="budgets" />
      <TopTabs.Screen name="profile" />
    </TopTabs>
  );
}
