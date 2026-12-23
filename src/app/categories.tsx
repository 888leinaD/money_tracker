import { router } from 'expo-router';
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
import { getCategories } from '@/db/labels';
import type { Kind } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { t } from '@/lib/i18n';

export default function CategoriesScreen() {
  const [kind, setKind] = useState<Kind>('expense');
  const [adding, setAdding] = useState(false);
  const categories = useDbQuery(() => getCategories(kind), [kind]) ?? [];

  return (
    <Page
      title={t('Categories')}
      actions={<IconButton label={t('New category')} Icon={Plus} onPress={() => setAdding(true)} />}>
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
            accessibilityHint={t('Shows where the money in this category went')}
            onPress={() => router.push({ pathname: '/category/[id]', params: { id: category.id } })}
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
      <Sheet visible={adding} onClose={() => setAdding(false)} title={t('New category')}>
        {adding && <CategoryEditor kind={kind} onSaved={() => setAdding(false)} />}
      </Sheet>
    </Page>
  );
}
