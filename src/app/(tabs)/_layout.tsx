import { Tabs } from 'expo-router';
import type { BottomTabNavigationOptions } from 'expo-router/js-tabs';
import { Dimensions, Easing } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { FloatingTabBar } from '@/components/floating-tab-bar';
import { useTheme } from '@/theme/theme';

/** The next tab slides in from the right and the previous one from the left, like turning pages. */
const slide: NonNullable<BottomTabNavigationOptions['sceneStyleInterpolator']> = ({ current }) => {
  const width = Dimensions.get('window').width;
  return {
    sceneStyle: {
      transform: [
        { translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-width, 0, width] }) },
      ],
    },
  };
};

export default function TabsLayout() {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        ...(reduceMotion
          ? { animation: 'fade' }
          : {
              sceneStyleInterpolator: slide,
              transitionSpec: {
                animation: 'timing',
                config: { duration: 260, easing: Easing.out(Easing.cubic) },
              },
            }),
      }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="analysis" />
      <Tabs.Screen name="budgets" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
