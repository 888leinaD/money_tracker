import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { closeForm } from '@/components/form-screen';
import { TransactionForm } from '@/components/transaction-form';
import { deleteTransaction, getTransaction, updateTransaction } from '@/db/queries';
import { confirmDestructive } from '@/lib/confirm';
import { t } from '@/lib/i18n';

export default function EditTransactionScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  // Read once, so the form keeps its contents while it closes after a delete.
  const [item] = useState(() => getTransaction(id));
  if (!item) return <Redirect href="/" />;

  return (
    <TransactionForm
      heading={t('Edit transaction')}
      saveLabel={t('Save changes')}
      initial={item}
      onSave={(input) => {
        updateTransaction(id, input);
        closeForm();
      }}
      onDelete={() =>
        confirmDestructive({
          title: t('Delete this transaction?'),
          message: t('This cannot be undone.'),
          action: t('Delete'),
          onConfirm: () => {
            deleteTransaction(id);
            closeForm();
          },
        })
      }
    />
  );
}
