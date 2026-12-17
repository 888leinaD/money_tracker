import { create } from 'zustand';

/** The side menu is drawn once, so the menu button and the swipe on Home can both open it. */
export const useSideMenu = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
