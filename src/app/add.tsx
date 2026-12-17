import { useLocalSearchParams } from 'expo-router';

import { closeForm } from '@/components/form-screen';
import { TransactionForm } from '@/components/transaction-form';
import { addTransactions } from '@/db/queries';
import { addRecurring } from '@/db/recurring';

export default function AddScreen() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  return (
    <TransactionForm
      heading="New transaction"
      saveLabel="Save transaction"
      initialKind={kind === 'income' ? 'income' : 'expense'}
      onSave={(input, repeat) => {
        if (repeat) addRecurring(input, repeat);
        else addTransactions([input]);
        closeForm();
      }}
    />
  );
}
