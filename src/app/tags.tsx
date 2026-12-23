import { router } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { AppText } from '@/components/app-text';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { NewTagSheet } from '@/components/tag-sheet';
import { getTags } from '@/db/labels';
import { useDbQuery } from '@/db/use-db-query';
import { t } from '@/lib/i18n';

export default function TagsScreen() {
  const tags = useDbQuery(getTags) ?? [];
  const [adding, setAdding] = useState(false);

  return (
    <Page title={t('Tags')} actions={<IconButton label={t('New tag')} Icon={Plus} onPress={() => setAdding(true)} />}>
      {tags.length > 0 ? (
        <Card>
          {tags.map((tag) => (
            <Pressable
              key={tag.id}
              accessibilityRole="button"
              accessibilityHint={t('Shows what was spent with this tag')}
              onPress={() => router.push({ pathname: '/tag/[id]', params: { id: tag.id } })}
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
      {adding && <NewTagSheet onClose={() => setAdding(false)} />}
    </Page>
  );
}
