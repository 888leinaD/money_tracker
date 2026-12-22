import Check from 'lucide-react-native/icons/check';
import Plus from 'lucide-react-native/icons/plus';
import { useState, type ReactNode } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { t } from '@/lib/i18n';
import { fold } from '@/lib/text';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { Field } from './field';

export type Option = { id: number; label: string; icon?: ReactNode };

type Props = {
  options: Option[];
  selectedIds: number[];
  onPress: (id: number) => void;
  searchLabel: string;
  /** Offers to create what was typed when nothing has exactly that name. */
  onCreate?: (text: string) => void;
  createLabel: (text: string) => string;
  /** Shown while the search is empty, e.g. "New tag". Calls `onCreate` with an empty text. */
  newLabel?: string;
};

/** Content of a `tall` sheet: a search bar above everything there is to choose from. */
export function OptionList({ options, selectedIds, onPress, searchLabel, onCreate, createLabel, newLabel }: Props) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const text = query.trim();
  const found = options.filter((option) => fold(option.label).includes(fold(text)));
  const canCreate = onCreate && text && !options.some((option) => fold(option.label) === fold(text));
  const showNew = onCreate && newLabel && !text;

  return (
    <View style={{ flex: 1 }}>
      <View className="px-5 pb-2">
        <Field
          accessibilityLabel={searchLabel}
          placeholder={searchLabel}
          autoCorrect={false}
          value={query}
          onChangeText={setQuery}
        />
      </View>
      {(canCreate || showNew) && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            onCreate?.(text);
            setQuery('');
          }}
          className="mx-5 min-h-14 flex-row items-center gap-3 active:opacity-60">
          <Plus color={colors.accent} size={20} />
          <AppText weight="medium" tone="accent" className="flex-1 text-base">
            {canCreate ? createLabel(text) : newLabel}
          </AppText>
        </Pressable>
      )}
      <FlatList
        data={found}
        keyExtractor={(option) => String(option.id)}
        extraData={selectedIds}
        keyboardShouldPersistTaps="handled"
        style={{ flexGrow: 0, flexShrink: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20 }}
        renderItem={({ item }) => {
          const selected = selectedIds.includes(item.id);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={item.label}
              onPress={() => onPress(item.id)}
              className="min-h-14 flex-row items-center gap-3 py-2 active:opacity-60">
              {item.icon}
              <AppText weight="medium" tone={selected ? 'accent' : 'content'} className="flex-1 text-base">
                {item.label}
              </AppText>
              {selected && <Check color={colors.accent} size={20} />}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          canCreate ? undefined : (
            <AppText tone="muted" className="py-4 text-base">
              {text ? t('Nothing found.') : t('Nothing here yet.')}
            </AppText>
          )
        }
      />
    </View>
  );
}
