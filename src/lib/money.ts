import { currentLocale } from './i18n';
import { useSettings } from './settings';

/** All amounts are whole cents, so sums never pick up floating point errors. */
export function formatMoney(cents: number, currency: string, options: { sign?: boolean } = {}) {
  // "|| 0" turns negative zero into zero, which would otherwise read "-€0.00".
  const text = new Intl.NumberFormat(currentLocale(), { style: 'currency', currency }).format(cents / 100 || 0);
  // Added by hand because Android formats zero as "+$0.00" with signDisplay: 'exceptZero'.
  return options.sign && cents > 0 ? `+${text}` : text;
}

export function useMoney() {
  const currency = useSettings((s) => s.currency);
  return (cents: number, options?: { sign?: boolean }) => formatMoney(cents, currency, options);
}

/** Accepts "12", "12.5" and "12,50". Returns null unless it is a valid amount above zero. */
export function parseAmount(input: string): number | null {
  const match = /^(\d{1,9})(?:[.,](\d{0,2}))?$/.exec(input.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return cents > 0 ? cents : null;
}

/** Fills an amount field from saved cents: 1250 becomes "12.50". */
export const amountInput = (cents: number) => (cents / 100).toFixed(2);
