import { useState } from 'react';
import { View } from 'react-native';

import { budgetsOnlyTracking, deleteTag, ensureTag, findTag, renameTag } from '@/db/labels';
import type { Tag } from '@/db/schema';
import { confirmDestructive } from '@/lib/confirm';
import { t } from '@/lib/i18n';
import { normalizeTag } from '@/lib/text';

import { Button } from './button';
import { Field } from './field';
import { Sheet } from './sheet';

/** What became of the tag: still there (maybe under another id after a merge), or deleted. */
export type TagChange = { id: number } | { deleted: true };

export function TagSheet({
  tag,
  onClose,
  onChange,
}: {
  tag: Pick<Tag, 'id' | 'name'>;
  onClose: () => void;
  onChange?: (change: TagChange) => void;
}) {
  const [name, setName] = useState(tag.name);
  const next = normalizeTag(name);
  const existing = next && next !== tag.name ? findTag(next) : undefined;

  const rename = () => {
    const apply = () => {
      renameTag(tag.id, next);
      onChange?.({ id: findTag(next)?.id ?? tag.id });
      onClose();
    };
    if (!existing) return apply();
    confirmDestructive({
      title: t('Merge into #{name}?', { name: next }),
      message: t('#{old} disappears, and everything that had it gets #{name} instead.', { old: tag.name, name: next }),
      action: t('Merge'),
      onConfirm: apply,
    });
  };

  const remove = () => {
    const lost = budgetsOnlyTracking({ tagId: tag.id }).map((budget) => budget.name);
    confirmDestructive({
      title: t('Delete #{name}?', { name: tag.name }),
      message:
        t('Your transactions stay, without this tag.') +
        (lost.length > 0
          ? ' ' + t('These budgets track only this tag and are deleted too: {names}.', { names: lost.join(', ') })
          : ''),
      action: t('Delete'),
      onConfirm: () => {
        deleteTag(tag.id);
        onClose();
        onChange?.({ deleted: true });
      },
    });
  };

  return (
    <Sheet visible onClose={onClose} title={`#${tag.name}`}>
      <View className="gap-3 px-5">
        <Field accessibilityLabel={t('Tag name')} autoCapitalize="none" value={name} onChangeText={setName} />
        <Button
          label={existing ? t('Merge into #{name}', { name: next }) : t('Rename')}
          disabled={!next || next === tag.name}
          onPress={rename}
        />
        <Button variant="danger" label={t('Delete tag')} onPress={remove} />
      </View>
    </Sheet>
  );
}

/** Adds a tag without a transaction, e.g. before a trip. */
export function NewTagSheet({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const next = normalizeTag(name);
  const existing = next ? findTag(next) : undefined;
  return (
    <Sheet visible onClose={onClose} title={t('New tag')}>
      <View className="gap-3 px-5">
        <Field
          autoFocus
          accessibilityLabel={t('Tag name')}
          placeholder={t('e.g. vacation')}
          autoCapitalize="none"
          value={name}
          onChangeText={setName}
          onSubmitEditing={() => {
            if (!next || existing) return;
            ensureTag(next);
            onClose();
          }}
        />
        <Button
          label={existing ? t('#{name} already exists', { name: next }) : t('Add tag')}
          disabled={!next || !!existing}
          onPress={() => {
            ensureTag(next);
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}
