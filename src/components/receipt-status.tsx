import ReceiptText from 'lucide-react-native/icons/receipt-text';
import { ActivityIndicator, View } from 'react-native';

import { t } from '@/lib/i18n';
import type { Reading } from '@/lib/read-receipt';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';

/** Shows how reading the receipt photo is going, and how far to trust what it filled in. */
export function ReceiptStatus({ reading }: { reading: Reading }) {
  const { colors } = useTheme();
  const { title, detail } = describe(reading);
  return (
    <View
      accessibilityLiveRegion="polite"
      className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-4">
      {reading.status === 'reading' ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <ReceiptText color={colors.accent} size={22} />
      )}
      <View className="flex-1 gap-0.5">
        <AppText weight="semi" className="text-base">
          {title}
        </AppText>
        <AppText tone="muted" className="text-sm">
          {detail}
        </AppText>
      </View>
    </View>
  );
}

function describe(reading: Reading) {
  if (reading.status === 'reading') {
    return { title: t('Reading the receipt…'), detail: t('You can start filling it in meanwhile.') };
  }
  switch (reading.receipt?.source) {
    case 'ekasa':
      return {
        title: t('Filled in from the receipt'),
        detail: t('From the Financial Administration (eKasa), item by item.'),
      };
    case 'ekasa-offline':
      return {
        title: t('Filled in from the receipt'),
        detail: t('The amount and time come from the eKasa code on the receipt.'),
      };
    case 'photo':
      return {
        title: t('Filled in from the photo'),
        detail: t('Check the amount and the date. Reading a photo can get them wrong.'),
      };
    default:
      return {
        title: t('Could not read the receipt'),
        detail: t('Fill it in yourself. The photo stays with the transaction.'),
      };
  }
}
