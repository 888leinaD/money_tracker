import type { Kind } from '@/db/schema';
import type { Filter } from '@/lib/filter';

import { AppText } from './app-text';
import { CategoryPicker } from './category-picker';
import { Segmented } from './segmented';
import { TagPicker } from './tag-picker';

export type LabelFilter = Pick<Filter, 'categoryIds' | 'tagIds' | 'tagMatch'>;

type Props = { value: LabelFilter; onChange: (value: LabelFilter) => void; kind?: Kind };

const toggle = (ids: number[], id: number) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]);

/** Chooses categories and tags, for a budget or for filtering. */
export function FilterFields({ value, onChange, kind }: Props) {
  return (
    <>
      <CategoryPicker
        title="Categories"
        kind={kind}
        multiple
        selectedIds={value.categoryIds}
        onToggle={(id) => onChange({ ...value, categoryIds: toggle(value.categoryIds, id) })}
      />
      <TagPicker
        title="Tags"
        isSelected={(tag) => value.tagIds.includes(tag.id)}
        onToggle={(tag) => onChange({ ...value, tagIds: toggle(value.tagIds, tag.id) })}
      />
      {value.tagIds.length > 1 && (
        <Segmented
          options={[
            { value: 'any', label: 'Has any of the tags' },
            { value: 'all', label: 'Has all of the tags' },
          ]}
          value={value.tagMatch}
          onChange={(tagMatch) => onChange({ ...value, tagMatch })}
        />
      )}
      {value.categoryIds.length > 0 && value.tagIds.length > 0 && (
        <AppText tone="muted" className="text-sm">
          Counts transactions that match both a category and the tags.
        </AppText>
      )}
    </>
  );
}
