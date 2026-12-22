import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { TransactionItem } from '@/db/queries';
import { dayLabel, timeLabel } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { useMoney } from '@/lib/money';

import { AppText } from './app-text';
import { CategoryIcon } from './category-icon';

type Props = {
  item: TransactionItem;
  /** For lists that already group by day. Shows the time instead. */
  hideDay?: boolean;
};

export function TransactionRow({ item, hideDay }: Props) {
  const money = useMoney();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t('Opens the transaction for editing')}
      onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: item.id } })}
      className="flex-row items-center gap-3 py-3 active:opacity-60">
      <CategoryIcon icon={item.category.icon} color={item.category.color} />
      <View className="flex-1 gap-0.5">
        <AppText weight="semi" numberOfLines={1} className="text-base">
          {item.place ?? item.category.name}
        </AppText>
        <AppText tone="muted" numberOfLines={1} className="text-sm">
          {hideDay ? timeLabel(item.occurredAt) : dayLabel(item.occurredAt)}
          {item.place && ` · ${item.category.name}`}
          {item.items.length > 0 && ` · ${t('{count} items', { count: item.items.length })}`}
          {item.recurringId !== null && ` · ${t('repeats')}`}
        </AppText>
        {item.tags.length > 0 && (
          <AppText tone="accent" weight="medium" numberOfLines={1} className="text-xs">
            {item.tags.map((tag) => `#${tag}`).join('  ')}
          </AppText>
        )}
      </View>
      <AppText weight="semi" tone={item.amountCents > 0 ? 'positive' : 'content'} className="text-base">
        {money(item.amountCents, { sign: true })}
      </AppText>
    </Pressable>
  );
}
