import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { BudgetForm } from '@/components/budget-form';
import { closeForm } from '@/components/form-screen';
import { deleteBudget, getBudget, saveBudget } from '@/db/budgets';
import { confirmDestructive } from '@/lib/confirm';
import { t } from '@/lib/i18n';

export default function EditBudgetScreen() {
  const params = useLocalSearchParams<{ id?: string; kind?: string }>();
  const id = params.id ? Number(params.id) : null;
  const [budget] = useState(() => (id === null ? undefined : getBudget(id)));
  if (id !== null && !budget) return <Redirect href="/budgets" />;

  return (
    <BudgetForm
      isDefault={budget ? budget.isDefault : params.kind === 'default'}
      initial={budget}
      onSave={(input) => {
        saveBudget(id, input);
        closeForm();
      }}
      onDelete={
        id === null
          ? undefined
          : () =>
              confirmDestructive({
                title: t('Delete this budget?'),
                message: t('Your transactions stay. Only the budget is removed.'),
                action: t('Delete'),
                onConfirm: () => {
                  deleteBudget(id);
                  // The budget's own screen is gone too, so skip past it.
                  router.dismissTo('/budgets');
                },
              })
      }
    />
  );
}
