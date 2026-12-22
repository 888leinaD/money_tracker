import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { View } from 'react-native';

import { ensureTag, getTags } from '@/db/labels';
import type { Tag } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { t } from '@/lib/i18n';
import { normalizeTag } from '@/lib/text';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { Chip } from './chip';
import { Field } from './field';
import { OptionList } from './option-list';
import { Section } from './section';
import { Sheet } from './sheet';

const SHORT_LIST = 6;

type Props = {
  title: string;
  isSelected: (tag: Tag) => boolean;
  onToggle: (tag: Tag) => void;
  /** Selected names that are not in the database, e.g. from a transaction being edited. */
  unsaved?: string[];
  onToggleUnsaved?: (name: string) => void;
};

/** The most used tags, with New, and "Show all" to search the rest. */
export function TagPicker({ title, isSelected, onToggle, unsaved = [], onToggleUnsaved }: Props) {
  const { colors } = useTheme();
  const [sheet, setSheet] = useState<'closed' | 'all' | 'new'>('closed');
  const [newName, setNewName] = useState('');
  const tags = useDbQuery(getTags) ?? [];
  const short = tags.filter((tag, index) => index < SHORT_LIST || isSelected(tag));
  const extra = unsaved.filter((name) => !tags.some((tag) => tag.name === name));
  const close = () => setSheet('closed');

  /** Creates the tag if needed and selects it. */
  const add = (text: string) => {
    if (!normalizeTag(text)) return;
    const tag = ensureTag(text);
    if (!isSelected(tag)) onToggle(tag);
  };
  const openNew = (text: string) => {
    setNewName(text);
    setSheet('new');
  };

  return (
    <Section title={title} action={{ label: t('Show all'), onPress: () => setSheet('all') }}>
      <View className="flex-row flex-wrap gap-2">
        {short.map((tag) => (
          <Chip key={tag.id} label={`#${tag.name}`} selected={isSelected(tag)} onPress={() => onToggle(tag)} />
        ))}
        {extra.map((name) => (
          <Chip key={name} label={`#${name}`} selected onPress={() => onToggleUnsaved?.(name)} />
        ))}
        <Chip
          label={t('New')}
          accessibilityLabel={t('New tag')}
          selected={false}
          onPress={() => openNew('')}
          icon={<Plus color={colors.accent} size={16} />}
        />
      </View>
      {tags.length === 0 && (
        <AppText tone="muted" className="text-sm">
          {t('Tags say who you were with, which trip it was, or anything else.')}
        </AppText>
      )}
      <Sheet
        visible={sheet !== 'closed'}
        onClose={close}
        tall={sheet === 'all'}
        title={sheet === 'new' ? t('New tag') : t('Choose tags')}
        footer={
          sheet === 'new' ? (
            <Button
              label={normalizeTag(newName) ? t('Create #{name}', { name: normalizeTag(newName) }) : t('Enter a name')}
              disabled={!normalizeTag(newName)}
              onPress={() => {
                add(newName);
                close();
              }}
            />
          ) : (
            <Button label={t('Done')} onPress={close} />
          )
        }>
        {sheet === 'new' ? (
          <View className="px-5">
            <Field
              accessibilityLabel={t('Tag name')}
              placeholder={t('e.g. vacation or with-friends')}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              value={newName}
              onChangeText={setNewName}
              onSubmitEditing={() => {
                add(newName);
                close();
              }}
            />
          </View>
        ) : (
          <OptionList
            options={tags.map((tag) => ({ id: tag.id, label: tag.name }))}
            selectedIds={tags.filter(isSelected).map((tag) => tag.id)}
            searchLabel={t('Search tags')}
            onPress={(id) => {
              const tag = tags.find((t) => t.id === id);
              if (tag) onToggle(tag);
            }}
            onCreate={(text) => (text ? add(text) : openNew(''))}
            createLabel={(text) => t('Create #{name}', { name: normalizeTag(text) })}
            newLabel={t('New tag')}
          />
        )}
      </Sheet>
    </Section>
  );
}
