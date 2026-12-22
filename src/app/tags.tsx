import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { budgetsOnlyTracking, deleteTag, ensureTag, findTag, getTags, renameTag } from '@/db/labels';
import type { Tag } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { confirmDestructive } from '@/lib/confirm';
import { t } from '@/lib/i18n';
import { normalizeTag } from '@/lib/text';

export default function TagsScreen() {
  const tags = useDbQuery(getTags) ?? [];
  const [input, setInput] = useState('');
  const [editing, setEditing] = useState<Tag | null>(null);

  const create = () => {
    if (normalizeTag(input)) ensureTag(input);
    setInput('');
  };

  return (
    <Page title={t('Tags')}>
      <Field
        accessibilityLabel={t('New tag')}
        placeholder={t('Type a new tag and press enter')}
        autoCapitalize="none"
        value={input}
        onChangeText={setInput}
        onSubmitEditing={create}
        submitBehavior="submit"
      />
      {tags.length > 0 ? (
        <Card>
          {tags.map((tag) => (
            <Pressable
              key={tag.id}
              accessibilityRole="button"
              accessibilityLabel={t('Edit {name}', { name: tag.name })}
              onPress={() => setEditing(tag)}
              className="min-h-12 flex-row items-center gap-3 active:opacity-60">
              <AppText weight="medium" className="flex-1 text-base">
                #{tag.name}
              </AppText>
              <AppText tone="muted" className="text-sm">
                {tag.uses}
              </AppText>
            </Pressable>
          ))}
        </Card>
      ) : (
        <AppText tone="muted" className="px-2 text-base">
          {t(
            'Tags say who you were with, which trip it was, or anything else. You can use several on one transaction.'
          )}
        </AppText>
      )}
      {editing && <TagSheet tag={editing} onClose={() => setEditing(null)} />}
    </Page>
  );
}

function TagSheet({ tag, onClose }: { tag: Tag; onClose: () => void }) {
  const [name, setName] = useState(tag.name);
  const next = normalizeTag(name);
  const existing = next && next !== tag.name ? findTag(next) : undefined;

  const rename = () => {
    const apply = () => {
      renameTag(tag.id, next);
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
