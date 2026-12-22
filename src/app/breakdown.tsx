import { useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/app-text';
import { breakdownRows, breakdownTitles, toSlices, type BreakdownBy } from '@/components/breakdown';
import { Donut, RankBars } from '@/components/charts';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { getTags } from '@/db/labels';
import { getTransactions } from '@/db/queries';
import { useDbQuery } from '@/db/use-db-query';
import { decodeFilter } from '@/lib/filter';
import { t } from '@/lib/i18n';
import { sumAbsolute } from '@/lib/stats';

/** Everything in one breakdown from Analysis, with a pie chart for categories. */
export default function BreakdownScreen() {
  const params = useLocalSearchParams<{
    by: BreakdownBy;
    filter: string;
    period?: string;
  }>();
  const by = params.by ?? 'category';
  const filter = decodeFilter(params.filter);
  const data = useDbQuery(
    async () => ({
      items: await getTransactions(filter),
      tags: await getTags(),
    }),
    [params.filter]
  );
  const total = data ? sumAbsolute(data.items, filter.categoryIds) : 0;
  const rows = data ? breakdownRows(by, data.items, filter, data.tags) : [];

  return (
    <Page title={breakdownTitles()[by]}>
      {params.period && (
        <AppText tone="muted" className="text-sm">
          {filter.kind === 'income' ? t('Income') : t('Spending')} · {params.period}
        </AppText>
      )}
      {by === 'category' && data && (
        <Card>
          <Donut slices={toSlices(rows)} total={total} />
        </Card>
      )}
      {data && (
        <Card>
          {rows.length > 0 ? (
            <RankBars rows={rows} total={total} />
          ) : (
            <AppText tone="muted" className="text-base">
              {t('Nothing here.')}
            </AppText>
          )}
          {by === 'tag' && (
            <AppText tone="muted" className="pt-2 text-xs">
              {t(
                'A transaction with several tags counts for each of them, so these can add up to more than 100%. That is also why tags get no pie chart.'
              )}
            </AppText>
          )}
          {by === 'place' && (
            <AppText tone="muted" className="pt-2 text-xs">
              {t('Percentages are of everything, including transactions without a place.')}
            </AppText>
          )}
        </Card>
      )}
    </Page>
  );
}
