// English is the key itself. Only texts with a {count} need an entry here, for their singular.
import type { Dictionary } from '@/lib/i18n';

export const en: Dictionary = {
  'Add {count} transactions?': { one: 'Add {count} transaction?', other: 'Add {count} transactions?' },
  'Added {count} transactions.': { one: 'Added {count} transaction.', other: 'Added {count} transactions.' },
  'See all {count} transactions': { one: 'See the transaction', other: 'See all {count} transactions' },
  'Vacation: {used} of {count} days used in {year}, {left} left': {
    one: 'Vacation: {used} of {count} day used in {year}, {left} left',
    other: 'Vacation: {used} of {count} days used in {year}, {left} left',
  },
  '{count} days': { one: '{count} day', other: '{count} days' },
  '{count} items': { one: '{count} item', other: '{count} items' },
  '{count} lines can’t be read and will be skipped (line {lines}).': {
    one: '{count} line can’t be read and will be skipped (line {lines}).',
    other: '{count} lines can’t be read and will be skipped (lines {lines}).',
  },
  '{count} transactions': { one: '{count} transaction', other: '{count} transactions' },
  '{count} transactions you already have will be skipped.': {
    one: '{count} transaction you already have will be skipped.',
    other: '{count} transactions you already have will be skipped.',
  },
  '{count} loans': { one: '{count} loan', other: '{count} loans' },
};
