import { router, usePathname, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { useSideMenu } from '@/lib/side-menu-store';

/** The bottom bar's tabs, left to right. */
const tabOrder: Href[] = ['/', '/analysis', '/budgets', '/profile'];

/**
 * Swiping sideways moves to the next or previous tab. On Home, which has no tab to its left,
 * it opens the side menu instead, which slides in from that side.
 */
export function TabSwipe({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const openMenu = useSideMenu((s) => s.setOpen);
  const gesture = usePanGesture({
    runOnJS: true,
    // Only clearly sideways swipes: a little vertical movement first lets the page scroll instead.
    activeOffsetX: [-24, 24],
    failOffsetY: [-16, 16],
    onDeactivate: (event) => {
      if (event.canceled) return;
      const far = Math.abs(event.translationX) > 80 || Math.abs(event.velocityX) > 700;
      if (!far) return;
      const index = tabOrder.indexOf(pathname as Href);
      if (index === -1) return;
      // A finger moving right reveals what is on the left.
      const next = index + (event.translationX < 0 ? 1 : -1);
      if (next < 0) openMenu(true);
      else if (next < tabOrder.length) router.navigate(tabOrder[next]);
    },
  });
  return <GestureDetector gesture={gesture}>{children}</GestureDetector>;
}
