import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { budgetsOnlyTracking, deleteCategory, saveCategory } from '@/db/labels';
import type { Category, Kind } from '@/db/schema';
import { cn } from '@/lib/cn';
import { confirmDestructive } from '@/lib/confirm';
import { t } from '@/lib/i18n';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { categoryColors, CategoryGlyph, CategoryIcon, categoryIcons } from './category-icon';
import { Field } from './field';
import { Section } from './section';

type Props = {
  kind: Kind;
  /** The category being edited. Leave out to create a new one. */
  initial?: Category;
  initialName?: string;
  onSaved: (id: number) => void;
  onDelete?: () => void;
};

/** Asks first; its transactions move to Other. */
export function confirmDeleteCategory(category: Category, onDeleted: () => void) {
  const lost = budgetsOnlyTracking({ categoryId: category.id }).map((budget) => budget.name);
  confirmDestructive({
    title: t('Delete {name}?', { name: category.name }),
    message:
      t('Its transactions move to Other.') +
      (lost.length > 0
        ? ' ' + t('These budgets track only this category and are deleted too: {names}.', { names: lost.join(', ') })
        : ''),
    action: t('Delete'),
    onConfirm: () => {
      deleteCategory(category);
      onDeleted();
    },
  });
}

/** Content of a sheet for creating or changing a category. */
export function CategoryEditor({ kind, initial, initialName = '', onSaved, onDelete }: Props) {
  const { colors } = useTheme();
  const [name, setName] = useState(initial?.name ?? initialName);
  const [icon, setIcon] = useState(initial?.icon ?? 'other');
  const [color, setColor] = useState(initial?.color ?? '#3B8FFF');
  const [taken, setTaken] = useState(false);

  const save = () => {
    const id = saveCategory(initial?.id ?? null, { name: name.trim(), kind, icon, color });
    if (id === null) setTaken(true);
    else onSaved(id);
  };

  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1 }}>
        <View className="gap-5 px-5 pb-2">
          <View className="flex-row items-center gap-3">
            <CategoryIcon icon={icon} color={color} />
            <View className="flex-1">
              <Field
                accessibilityLabel={t('Category name')}
                placeholder={t('Category name')}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setTaken(false);
                }}
              />
            </View>
          </View>
          {taken && (
            <AppText tone="negative" className="text-sm">
              {t('You already have a category with this name.')}
            </AppText>
          )}
          <Section title={t('Icon')}>
            <View className="flex-row flex-wrap gap-2">
              {categoryIcons.map((key) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={t('Icon {name}', { name: key })}
                  accessibilityState={{ selected: key === icon }}
                  onPress={() => setIcon(key)}
                  className={cn(
                    'h-12 w-12 items-center justify-center rounded-2xl border',
                    key === icon ? 'border-accent bg-accent/15' : 'border-line bg-surface'
                  )}>
                  <CategoryGlyph icon={key} color={key === icon ? color : colors.muted} />
                </Pressable>
              ))}
            </View>
          </Section>
          <Section title={t('Colour')}>
            <View className="flex-row flex-wrap gap-2">
              {categoryColors.map((value, index) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={t('Colour {number}', { number: index + 1 })}
                  accessibilityState={{ selected: value === color }}
                  onPress={() => setColor(value)}
                  className={cn(
                    'h-12 w-12 items-center justify-center rounded-full border-2',
                    value === color ? 'border-content' : 'border-transparent'
                  )}>
                  <View className="h-8 w-8 rounded-full" style={{ backgroundColor: value }} />
                </Pressable>
              ))}
            </View>
          </Section>
          {onDelete && <Button variant="danger" label={t('Delete category')} onPress={onDelete} />}
        </View>
      </ScrollView>
      {/* Outside the scrolling part, so it stays above the keyboard. */}
      <View className="px-5 pt-3">
        <Button
          label={!name.trim() ? t('Enter a name') : initial ? t('Save changes') : t('Create category')}
          disabled={!name.trim()}
          onPress={save}
        />
      </View>
    </>
  );
}
