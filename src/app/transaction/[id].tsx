import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { closeForm } from '@/components/form-screen';
import { TransactionForm } from '@/components/transaction-form';
import { deleteTransaction, getTransaction, updateTransaction } from '@/db/queries';
import { confirmDestructive } from '@/lib/confirm';

export default function EditTransactionScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  // Read once, so the form keeps its contents while it closes after a delete.
  const [item] = useState(() => getTransaction(id));
  if (!item) return <Redirect href="/" />;

  return (
    <TransactionForm
      heading="Edit transaction"
      saveLabel="Save changes"
      initial={item}
      onSave={(input) => {
        updateTransaction(id, input);
        closeForm();
      }}
      onDelete={() =>
        confirmDestructive({
          title: 'Delete this transaction?',
          message: 'This cannot be undone.',
          action: 'Delete',
          onConfirm: () => {
            deleteTransaction(id);
            closeForm();
          },
        })
      }
    />
  );
}
