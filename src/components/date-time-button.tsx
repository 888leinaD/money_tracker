import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable } from 'react-native';

import { dayLabel, timeLabel } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';

type Props = { mode: 'date' | 'time'; value: Date; onChange: (date: Date) => void; allowFuture?: boolean };

/** Shows a date or time and opens the system picker. */
export function DateTimeButton({ mode, value, onChange, allowFuture }: Props) {
  const { colors, isDark } = useTheme();
  const maximumDate = mode === 'date' && !allowFuture ? new Date() : undefined;

  if (Platform.OS === 'ios') {
    return (
      <DateTimePicker
        mode={mode}
        display="compact"
        value={value}
        maximumDate={maximumDate}
        accentColor={colors.accent}
        themeVariant={isDark ? 'dark' : 'light'}
        onValueChange={(_, date) => onChange(date)}
      />
    );
  }

  const text = mode === 'date' ? dayLabel(value) : timeLabel(value);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={mode === 'date' ? t('Change date, {text}', { text }) : t('Change time, {text}', { text })}
      onPress={() =>
        DateTimePickerAndroid.open({
          mode,
          value,
          maximumDate,
          is24Hour: true,
          onValueChange: (_, date) => onChange(date),
        })
      }
      className="h-11 items-center justify-center rounded-xl px-4 active:opacity-70">
      <AppText weight="medium" className="text-base">
        {text}
      </AppText>
    </Pressable>
  );
}
