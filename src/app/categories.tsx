import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { AppText } from '@/components/app-text';
import { CategoryEditor } from '@/components/category-editor';
import { CategoryIcon } from '@/components/category-icon';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { Sheet } from '@/components/sheet';
import { budgetsOnlyTracking, deleteCategory, getCategories } from '@/db/labels';
import type { Category, Kind } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { confirmDestructive } from '@/lib/confirm';
import { t } from '@/lib/i18n';

export default function CategoriesScreen() {
  const [kind, setKind] = useState<Kind>('expense');
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const categories = useDbQuery(() => getCategories(kind), [kind]) ?? [];
  const close = () => setEditing(null);

  const confirmDelete = (category: Category) => {
    const lost = budgetsOnlyTracking({ categoryId: category.id }).map((budget) => budget.name);
    confirmDestructive({
      title: t('Delete {name}?', { name: category.name }),
      message:
        t('Its transactions move to Other.') +
        (lost.length > 0
          ? ' ' + t('These budgets track only this category and are deleted too: {names}.', { names: lost.join(', ') })
          : ''),
      action: t('Delete'),
      onConfirm: () => {
        deleteCategory(category);
        close();
      },
    });
  };

  return (
    <Page
      title={t('Categories')}
      actions={<IconButton label={t('New category')} Icon={Plus} onPress={() => setEditing('new')} />}>
      <Segmented
        options={[
          { value: 'expense', label: t('Expenses') },
          { value: 'income', label: t('Income') },
        ]}
        value={kind}
        onChange={setKind}
      />
      <Card>
        {categories.map((category) => (
          <Pressable
            key={category.id}
            accessibilityRole="button"
            accessibilityLabel={t('Edit {name}', { name: category.name })}
            onPress={() => setEditing(category)}
            className="flex-row items-center gap-3 py-2 active:opacity-60">
            <CategoryIcon icon={category.icon} color={category.color} />
            <AppText weight="medium" className="flex-1 text-base">
              {category.name}
            </AppText>
            <AppText tone="muted" className="text-sm">
              {category.uses}
            </AppText>
          </Pressable>
        ))}
      </Card>
      <Sheet
        visible={editing !== null}
        onClose={close}
        title={editing === 'new' ? t('New category') : t('Edit category')}>
        {editing !== null && (
          <CategoryEditor
            kind={kind}
            initial={editing === 'new' ? undefined : editing}
            onSaved={close}
            onDelete={editing === 'new' || editing.isFallback ? undefined : () => confirmDelete(editing)}
          />
        )}
      </Sheet>
    </Page>
  );
}
