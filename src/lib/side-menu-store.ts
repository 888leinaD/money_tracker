import { makeMutable, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { create } from 'zustand';

/**
 * The side menu is drawn once, so the menu button and the swipe on Home can both open it.
 * `open` is where it is heading; `menuProgress` is how far out it is right now, 0 to 1,
 * so a finger can pull it out bit by bit.
 */
export const useSideMenu = create<{ open: boolean }>(() => ({ open: false }));

export const menuProgress = makeMutable(0);

export const menuWidth = (windowWidth: number) => Math.min(windowWidth * 0.8, 340);

const SPRING = { damping: 28, stiffness: 280, overshootClamping: true };

const setOpen = (open: boolean) => useSideMenu.setState({ open });

/** Finishes the movement from wherever the menu is. Runs on the UI thread, from a gesture. */
export function moveMenu(open: boolean, reduceMotion: boolean) {
  'worklet';
  const target = open ? 1 : 0;
  menuProgress.value = reduceMotion ? withTiming(target, { duration: 0 }) : withSpring(target, SPRING);
  scheduleOnRN(setOpen, open);
}

/** Where a let-go menu ends up: a flick decides, otherwise whichever side is nearer. */
export function settleMenu(velocityX: number) {
  'worklet';
  if (velocityX > 500) return true;
  if (velocityX < -500) return false;
  return menuProgress.value > 0.5;
}

/** For buttons and the back key. */
export function openMenu(open: boolean, reduceMotion = false) {
  const target = open ? 1 : 0;
  menuProgress.value = reduceMotion ? target : withSpring(target, SPRING);
  setOpen(open);
}
