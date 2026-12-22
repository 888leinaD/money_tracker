import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { View } from 'react-native';

import { getCategories } from '@/db/labels';
import type { Kind } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { t } from '@/lib/i18n';
import { useTheme } from '@/theme/theme';

import { Button } from './button';
import { CategoryEditor } from './category-editor';
import { CategoryGlyph, CategoryIcon } from './category-icon';
import { Chip } from './chip';
import { OptionList } from './option-list';
import { Section } from './section';
import { Sheet } from './sheet';

const SHORT_LIST = 5;

type Props = {
  title: string;
  /** Leave out to offer both expense and income categories. */
  kind?: Kind;
  selectedIds: number[];
  onToggle: (id: number) => void;
  /** Several can be chosen, so the sheet stays open after a tap. */
  multiple?: boolean;
};

/** The most used categories, with + to create one and "Show all" for the rest. */
export function CategoryPicker({ title, kind, selectedIds, onToggle, multiple }: Props) {
  const { colors } = useTheme();
  const [sheet, setSheet] = useState<'closed' | 'all' | 'new'>('closed');
  const [newName, setNewName] = useState('');
  const categories = useDbQuery(() => getCategories(kind), [kind]) ?? [];

  // What is selected stays visible, even when it is not among the most used.
  const short = categories.filter((c, index) => index < SHORT_LIST || selectedIds.includes(c.id));
  const label = (c: (typeof categories)[number]) =>
    !kind && c.isFallback && c.kind === 'income' ? t('{name} (income)', { name: c.name }) : c.name;

  const close = () => setSheet('closed');
  const create = (name: string) => {
    setNewName(name);
    setSheet('new');
  };

  return (
    <Section title={title} action={{ label: t('Show all'), onPress: () => setSheet('all') }}>
      <View className="flex-row flex-wrap gap-2">
        {short.map((c) => (
          <Chip
            key={c.id}
            label={label(c)}
            selected={selectedIds.includes(c.id)}
            onPress={() => onToggle(c.id)}
            icon={<CategoryGlyph icon={c.icon} color={c.color} size={16} />}
          />
        ))}
        {kind && (
          <Chip
            label={t('New')}
            accessibilityLabel={t('New category')}
            selected={false}
            onPress={() => create('')}
            icon={<Plus color={colors.accent} size={16} />}
          />
        )}
      </View>
      <Sheet
        visible={sheet !== 'closed'}
        onClose={close}
        tall={sheet === 'all'}
        title={sheet === 'new' ? t('New category') : multiple ? t('Choose categories') : t('Choose a category')}
        footer={multiple && sheet === 'all' && <Button label={t('Done')} onPress={close} />}>
        {sheet === 'new' && kind ? (
          <CategoryEditor
            kind={kind}
            initialName={newName}
            onSaved={(id) => {
              onToggle(id);
              close();
            }}
          />
        ) : (
          <OptionList
            options={categories.map((c) => ({
              id: c.id,
              label: label(c),
              icon: <CategoryIcon icon={c.icon} color={c.color} />,
            }))}
            selectedIds={selectedIds}
            searchLabel={t('Search categories')}
            onPress={(id) => {
              onToggle(id);
              if (!multiple) close();
            }}
            onCreate={kind && create}
            createLabel={(text) => t('Create "{name}"', { name: text })}
            newLabel={t('New category')}
          />
        )}
      </Sheet>
    </Section>
  );
}
