import { useLocalSearchParams } from 'expo-router';

import { closeForm } from '@/components/form-screen';
import { TransactionForm } from '@/components/transaction-form';
import { addTransactions } from '@/db/queries';
import { addRecurring } from '@/db/recurring';
import type { Interval } from '@/db/schema';
import { t } from '@/lib/i18n';

export default function AddScreen() {
  const { kind, photoId, photoUri, repeat } = useLocalSearchParams<{
    kind?: string;
    photoId?: string;
    photoUri?: string;
    repeat?: Interval;
  }>();
  const initialRepeat = repeat === 'week' || repeat === 'month' || repeat === 'year' ? repeat : null;
  return (
    <TransactionForm
      heading={initialRepeat ? t('New recurring transaction') : t('New transaction')}
      initialRepeat={initialRepeat}
      saveLabel={t('Save transaction')}
      initialKind={kind === 'income' ? 'income' : 'expense'}
      initialPhoto={photoUri ? { id: photoId ?? null, uri: photoUri } : null}
      onSave={(input, repeat) => {
        if (repeat) addRecurring(input, repeat);
        else addTransactions([input]);
        closeForm();
      }}
    />
  );
}
