import { t } from '@/lib/i18n';
import { DateTimeButton } from './date-time-button';
import { FormRow } from './form-screen';

type Props = { first: Date; last: Date; onChange: (first: Date, last: Date) => void };

/** First and last day. Moving one past the other moves both. */
export function DateRangeFields({ first, last, onChange }: Props) {
  return (
    <>
      <FormRow label={t('First day')}>
        <DateTimeButton
          mode="date"
          allowFuture
          value={first}
          onChange={(date) => onChange(date, date > last ? date : last)}
        />
      </FormRow>
      <FormRow label={t('Last day')}>
        <DateTimeButton
          mode="date"
          allowFuture
          value={last}
          onChange={(date) => onChange(date < first ? date : first, date)}
        />
      </FormRow>
    </>
  );
}
