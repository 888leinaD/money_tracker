import ListFilter from 'lucide-react-native/icons/list-filter';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { getCategories, getTags } from '@/db/labels';
import type { Kind } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { describeFilter } from '@/lib/filter';
import { t } from '@/lib/i18n';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import type { LabelFilter } from './filter-fields';
import { FilterSheet } from './filter-sheet';

type Props = { value: LabelFilter; kind?: Kind; onChange: (value: LabelFilter) => void };

/** Says which categories and tags are being shown, and opens the sheet to change them. */
export function FilterBar({ value, kind, onChange }: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const categories = useDbQuery(() => getCategories()) ?? [];
  const tags = useDbQuery(getTags) ?? [];
  const active = value.categoryIds.length + value.tagIds.length > 0;
  const text = describeFilter(
    categories.filter((c) => value.categoryIds.includes(c.id)).map((c) => c.name),
    tags.filter((t) => value.tagIds.includes(t.id)).map((t) => t.name),
    value.tagMatch
  );

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Filter by category and tag')}
        onPress={() => setOpen(true)}
        className={`min-h-14 flex-row items-center gap-3 rounded-2xl border px-4 py-2 active:opacity-70 ${
          active ? 'border-accent bg-accent/15' : 'border-line bg-surface'
        }`}>
        <ListFilter color={active ? colors.accent : colors.muted} size={20} />
        <View className="flex-1">
          <AppText weight="medium" tone={active ? 'accent' : 'muted'} numberOfLines={2} className="text-base">
            {active ? text : t('All categories and tags')}
          </AppText>
        </View>
      </Pressable>
      <FilterSheet visible={open} value={value} kind={kind} onApply={onChange} onClose={() => setOpen(false)} />
    </>
  );
}
