import { useState } from 'react';
import { View } from 'react-native';

import { ensureTag, getTags } from '@/db/labels';
import type { Tag } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { normalizeTag } from '@/lib/text';

import { AppText } from './app-text';
import { Button } from './button';
import { Chip } from './chip';
import { OptionList } from './option-list';
import { Section } from './section';
import { Sheet } from './sheet';

const SHORT_LIST = 6;

type Props = {
  title: string;
  isSelected: (tag: Tag) => boolean;
  onToggle: (tag: Tag) => void;
  /** Typed names that only reach the database on save. Shown as extra chips until then. */
  unsaved?: string[];
  onToggleUnsaved?: (name: string) => void;
};

/** The most used tags, with "Show all" to search the rest and create new ones. */
export function TagPicker({ title, isSelected, onToggle, unsaved = [], onToggleUnsaved }: Props) {
  const [open, setOpen] = useState(false);
  const tags = useDbQuery(getTags) ?? [];
  const short = tags.filter((tag, index) => index < SHORT_LIST || isSelected(tag));
  const extra = unsaved.filter((name) => !tags.some((tag) => tag.name === name));

  return (
    <Section title={title} action={{ label: 'Show all', onPress: () => setOpen(true) }}>
      {short.length + extra.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {short.map((tag) => (
            <Chip key={tag.id} label={`#${tag.name}`} selected={isSelected(tag)} onPress={() => onToggle(tag)} />
          ))}
          {extra.map((name) => (
            <Chip key={name} label={`#${name}`} selected onPress={() => onToggleUnsaved?.(name)} />
          ))}
        </View>
      ) : (
        <AppText tone="muted" className="text-sm">
          No tags yet. Tags say who you were with, which trip it was, or anything else.
        </AppText>
      )}
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        tall
        title="Choose tags"
        footer={<Button label="Done" onPress={() => setOpen(false)} />}>
        <OptionList
          options={tags.map((tag) => ({ id: tag.id, label: tag.name }))}
          selectedIds={tags.filter(isSelected).map((tag) => tag.id)}
          searchLabel="Search or create a tag"
          onPress={(id) => {
            const tag = tags.find((t) => t.id === id);
            if (tag) onToggle(tag);
          }}
          onCreate={(text) => {
            if (!normalizeTag(text)) return;
            const tag = ensureTag(text);
            if (!isSelected(tag)) onToggle(tag);
          }}
          createLabel={(text) => `Create #${normalizeTag(text)}`}
        />
      </Sheet>
    </Section>
  );
}
