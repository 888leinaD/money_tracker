import { usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { GestureDetector } from 'react-native-gesture-handler';

import { useMenuPull } from './side-menu';

/**
 * Swiping between tabs is done by the tab pager, which follows the finger. Home has no tab to
 * its left, so swiping right there pulls out the side menu instead, which also follows the finger.
 */
export function TabSwipe({ children }: { children: ReactNode }) {
  const onHome = usePathname() === '/';
  const pull = useMenuPull(onHome);
  return <GestureDetector gesture={pull}>{children}</GestureDetector>;
}
