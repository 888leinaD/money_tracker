import { router } from 'expo-router';
import Trash from 'lucide-react-native/icons/trash-2';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { CategoryIcon } from '@/components/category-icon';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { deleteFavorite, favoriteName, getFavorites, usePickedFavorite, type Favorite } from '@/db/favorites';
import { useDbQuery } from '@/db/use-db-query';
import { confirmDestructive } from '@/lib/confirm';
import { t } from '@/lib/i18n';
import { useMoney } from '@/lib/money';

/** Opened from the transaction form. Tapping a favourite fills the form in. */
export default function FavoritesScreen() {
  const favorites = useDbQuery(getFavorites);
  const pick = usePickedFavorite((s) => s.pick);
  if (!favorites) return <View className="flex-1 bg-bg" />;

  const use = (favorite: Favorite) => {
    pick(favorite);
    router.back();
  };

  return (
    <Page title={t('Favourites')}>
      {favorites.length === 0 ? (
        <AppText tone="muted" className="px-2 text-base">
          {t(
            'No favourites yet. Fill in a transaction you add often, like your morning coffee, and tap Save as favourite. Next time it takes one tap.'
          )}
        </AppText>
      ) : (
        <AppText tone="muted" className="px-2 text-sm">
          {t('Tap one to fill in the transaction. You can still change anything before saving.')}
        </AppText>
      )}
      {favorites.map((favorite) => (
        <FavoriteRow key={favorite.id} favorite={favorite} onPress={() => use(favorite)} />
      ))}
    </Page>
  );
}

function FavoriteRow({ favorite, onPress }: { favorite: Favorite; onPress: () => void }) {
  const money = useMoney();
  const name = favoriteName(favorite);
  const details = [
    favorite.place ? favorite.category.name : null,
    ...favorite.tags.map((tag) => `#${tag}`),
    favorite.note,
  ].filter(Boolean);

  return (
    <View className="flex-row items-center gap-2 rounded-2xl border border-line bg-surface p-1.5 pl-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Use {name}', { name })}
        onPress={onPress}
        className="flex-1 flex-row items-center gap-3 py-2 active:opacity-60">
        <CategoryIcon icon={favorite.category.icon} color={favorite.category.color} />
        <View className="flex-1">
          <AppText weight="semi" numberOfLines={1} className="text-base">
            {name}
          </AppText>
          {details.length > 0 && (
            <AppText tone="muted" numberOfLines={1} className="text-sm">
              {details.join(' · ')}
            </AppText>
          )}
        </View>
        <AppText
          weight="semi"
          tone={favorite.amountCents && favorite.amountCents > 0 ? 'positive' : 'content'}
          className="text-base">
          {favorite.amountCents === null ? t('Any amount') : money(Math.abs(favorite.amountCents))}
        </AppText>
      </Pressable>
      <IconButton
        label={t('Delete {name}', { name })}
        Icon={Trash}
        onPress={() =>
          confirmDestructive({
            title: t('Delete {name}?', { name }),
            message: t('Transactions you added with it stay.'),
            action: t('Delete'),
            onConfirm: () => deleteFavorite(favorite.id),
          })
        }
      />
    </View>
  );
}
