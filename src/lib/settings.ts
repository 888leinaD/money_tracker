import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemePreference = 'system' | 'light' | 'dark';

type Settings = {
  theme: ThemePreference;
  currency: string;
  /** Only read once, to turn it into the default budget. See moveOldBudget. */
  monthlyBudgetCents: number | null;
  setTheme: (theme: ThemePreference) => void;
  setCurrency: (currency: string) => void;
  setMonthlyBudget: (cents: number | null) => void;
};

/** Small preferences, saved on the device. Financial records belong in the database. */
export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      theme: 'system',
      currency: 'EUR',
      monthlyBudgetCents: null,
      setTheme: (theme) => set({ theme }),
      setCurrency: (currency) => set({ currency }),
      setMonthlyBudget: (monthlyBudgetCents) => set({ monthlyBudgetCents }),
    }),
    {
      name: 'settings',
      version: 1,
      // Version 0 saved USD on every device, before there was any way to choose a currency.
      migrate: (saved) => ({ ...(saved as Settings), currency: 'EUR' }),
      storage: createJSONStorage(() => ({
        getItem: (key) => Storage.getItemSync(key),
        setItem: (key, value) => Storage.setItemSync(key, value),
        removeItem: (key) => void Storage.removeItemSync(key),
      })),
    }
  )
);
