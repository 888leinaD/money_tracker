import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemePreference = 'system' | 'light' | 'dark';
export type LanguageSetting = 'system' | 'en' | 'sk' | 'cs' | 'de' | 'pl';

/** The work hours tracker. Off until the user turns it on. */
export type WorkSettings = {
  enabled: boolean;
  /** Automatic fills in the usual hours on workdays. Manual means clocking in and out. */
  mode: 'auto' | 'manual';
  /** Weekdays worked, 0 is Sunday. */
  days: number[];
  /** Minutes after midnight. An end before the start means the shift ends the next day. */
  start: number;
  end: number;
  /** Usual unpaid break, taken off shifts of six hours or more. */
  breakMinutes: number;
  /** Reminders to clock in and out, in manual mode. */
  reminders: boolean;
  hourlyRateCents: number | null;
  vacationDaysPerYear: number;
  /** Automatic mode has filled in every day before this one (midnight, ms). */
  filledUntil: number | null;
};

export const defaultWork: WorkSettings = {
  enabled: false,
  mode: 'manual',
  days: [1, 2, 3, 4, 5],
  start: 8 * 60,
  end: 16 * 60 + 30,
  breakMinutes: 30,
  reminders: true,
  hourlyRateCents: null,
  vacationDaysPerYear: 25,
  filledUntil: null,
};

type Settings = {
  theme: ThemePreference;
  currency: string;
  /** 'system' follows the phone's language. */
  language: LanguageSetting;
  work: WorkSettings;
  /** Ask for fingerprint, face or the phone's PIN when the app opens. */
  appLock: boolean;
  /**
   * Look up Slovak eKasa receipts at the Financial Administration by the code in their QR code.
   * Null until the user is first asked, which happens the first time a receipt has such a code.
   */
  receiptLookup: boolean | null;
  /** Only read once, to turn it into the default budget. See moveOldBudget. */
  monthlyBudgetCents: number | null;
  setTheme: (theme: ThemePreference) => void;
  setCurrency: (currency: string) => void;
  setLanguage: (language: LanguageSetting) => void;
  setWork: (changes: Partial<WorkSettings>) => void;
  setAppLock: (on: boolean) => void;
  setReceiptLookup: (on: boolean) => void;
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
      language: 'system',
      setLanguage: (language) => set({ language }),
      work: defaultWork,
      setWork: (changes) => set((state) => ({ work: { ...state.work, ...changes } })),
      appLock: false,
      setAppLock: (appLock) => set({ appLock }),
      receiptLookup: null,
      setReceiptLookup: (receiptLookup) => set({ receiptLookup }),
      setMonthlyBudget: (monthlyBudgetCents) => set({ monthlyBudgetCents }),
    }),
    {
      name: 'settings',
      version: 1,
      // Work settings added in a later version still get their defaults on older devices.
      merge: (saved, current) => {
        const stored = saved as Partial<Settings> | undefined;
        return { ...current, ...stored, work: { ...current.work, ...stored?.work } };
      },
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
