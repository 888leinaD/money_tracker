import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { Kind } from '@/db/schema';

import { t } from '@/lib/i18n';
import { Button } from './button';
import { FilterFields, type LabelFilter } from './filter-fields';
import { Sheet } from './sheet';

type Props = {
  visible: boolean;
  value: LabelFilter;
  kind?: Kind;
  onApply: (value: LabelFilter) => void;
  onClose: () => void;
};

export function FilterSheet({ visible, ...props }: Props) {
  // Mounted only while open, so it always starts from the current filter.
  return visible ? <OpenFilterSheet {...props} /> : null;
}

function OpenFilterSheet({ value, kind, onApply, onClose }: Omit<Props, 'visible'>) {
  const [draft, setDraft] = useState(value);
  const apply = (next: LabelFilter) => {
    onApply(next);
    onClose();
  };
  return (
    <Sheet
      visible
      onClose={onClose}
      title={t('Filter')}
      footer={
        <View className="flex-row gap-3">
          <Button
            className="flex-1"
            variant="secondary"
            label={t('Clear')}
            onPress={() => apply({ categoryIds: [], tagIds: [], tagMatch: 'any' })}
          />
          <Button className="flex-1" label={t('Apply')} onPress={() => apply(draft)} />
        </View>
      }>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1 }}>
        <View className="gap-6 px-5 pb-2">
          <FilterFields kind={kind} value={draft} onChange={setDraft} />
        </View>
      </ScrollView>
    </Sheet>
  );
}
