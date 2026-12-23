import CalendarIcon from 'lucide-react-native/icons/calendar';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ClockIcon from 'lucide-react-native/icons/clock';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';

import { cn } from '@/lib/cn';
import { addDays, dayLabel, startOfDay, timeLabel } from '@/lib/dates';
import { currentLocale, t } from '@/lib/i18n';
import { useTheme } from '@/theme/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { Chip } from './chip';
import { Sheet } from './sheet';

type Props = { mode: 'date' | 'time'; value: Date; onChange: (date: Date) => void; allowFuture?: boolean };

/** Shows a date or time and opens Bloceq's own picker, the same on every phone. */
export function DateTimeButton({ mode, value, onChange, allowFuture }: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const text = mode === 'date' ? dayLabel(value) : timeLabel(value);
  const Icon = mode === 'date' ? CalendarIcon : ClockIcon;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={mode === 'date' ? t('Change date, {text}', { text }) : t('Change time, {text}', { text })}
        onPress={() => setOpen(true)}
        className="h-11 flex-row items-center gap-2 rounded-xl bg-raised px-4 active:opacity-70">
        <Icon color={colors.muted} size={18} />
        <AppText weight="medium" className="text-base">
          {text}
        </AppText>
      </Pressable>
      {open && mode === 'date' && (
        <DateSheet
          value={value}
          allowFuture={allowFuture}
          onClose={() => setOpen(false)}
          onPick={(date) => {
            onChange(date);
            setOpen(false);
          }}
        />
      )}
      {open && mode === 'time' && (
        <TimeSheet
          value={value}
          onClose={() => setOpen(false)}
          onPick={(date) => {
            onChange(date);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

type SheetProps = { value: Date; onClose: () => void; onPick: (date: Date) => void };

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase(currentLocale()) + text.slice(1);

/** A month at a time, weeks starting on Monday. Days after today are greyed out unless the future is allowed. */
function DateSheet({ value, onClose, onPick, allowFuture }: SheetProps & { allowFuture?: boolean }) {
  const today = startOfDay(new Date());
  const [month, setMonth] = useState(new Date(value.getFullYear(), value.getMonth(), 1));
  const locale = currentLocale();

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const blanks = (month.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const nextMonth = new Date(year, monthIndex + 1, 1);
  const canGoNext = allowFuture || nextMonth <= today;
  // 1 January 2024 was a Monday.
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: 'short' })
  );

  // Keeps the time of day, which only the time picker changes.
  const pick = (day: Date) =>
    onPick(
      new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        value.getHours(),
        value.getMinutes(),
        value.getSeconds()
      )
    );

  const quick = allowFuture
    ? [
        { label: t('Today'), date: today },
        { label: t('Tomorrow'), date: addDays(today, 1) },
        { label: t('In a week'), date: addDays(today, 7) },
      ]
    : [
        { label: t('Today'), date: today },
        { label: t('Yesterday'), date: addDays(today, -1) },
      ];

  return (
    <Sheet visible onClose={onClose} title={t('Choose a date')}>
      <View className="gap-4 px-5">
        <View className="flex-row flex-wrap gap-2">
          {quick.map((option) => (
            <Chip
              key={option.label}
              label={option.label}
              selected={sameDay(option.date, value)}
              onPress={() => pick(option.date)}
            />
          ))}
        </View>
        <View className="rounded-3xl border border-line bg-surface p-3">
          <View className="flex-row items-center justify-between pb-2">
            <MonthArrow
              label={t('Previous month')}
              onPress={() => setMonth(new Date(year, monthIndex - 1, 1))}
              Icon={ChevronLeft}
            />
            <AppText weight="semi" accessibilityRole="header" className="text-base">
              {capitalize(month.toLocaleDateString(locale, { month: 'long', year: 'numeric' }))}
            </AppText>
            <MonthArrow
              label={t('Next month')}
              onPress={canGoNext ? () => setMonth(nextMonth) : undefined}
              Icon={ChevronRight}
            />
          </View>
          <View className="flex-row">
            {weekdays.map((name) => (
              <View key={name} className="flex-1 items-center pb-1">
                <AppText tone="muted" className="text-xs">
                  {name}
                </AppText>
              </View>
            ))}
          </View>
          <View className="flex-row flex-wrap">
            {cells.map((day, index) => {
              if (day === null) return <View key={`blank-${index}`} style={{ width: `${100 / 7}%`, height: 44 }} />;
              const date = new Date(year, monthIndex, day);
              const selected = sameDay(date, value);
              const isToday = sameDay(date, today);
              const disabled = !allowFuture && date > today;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityLabel={date.toLocaleDateString(locale, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
                  accessibilityState={{ selected, disabled }}
                  disabled={disabled}
                  onPress={() => pick(date)}
                  style={{ width: `${100 / 7}%`, height: 44 }}
                  className="items-center justify-center active:opacity-60">
                  <View
                    className={cn(
                      'h-10 w-10 items-center justify-center rounded-full',
                      selected ? 'bg-accent' : isToday && 'border border-accent'
                    )}>
                    <AppText
                      weight={selected || isToday ? 'semi' : 'regular'}
                      tone={selected ? 'onAccent' : disabled ? 'muted' : isToday ? 'accent' : 'content'}
                      style={disabled ? { opacity: 0.4 } : undefined}
                      className="text-base">
                      {day}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Sheet>
  );
}

function MonthArrow({ label, onPress, Icon }: { label: string; onPress?: () => void; Icon: typeof ChevronLeft }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full active:bg-raised">
      <Icon color={onPress ? colors.content : colors.line} size={22} />
    </Pressable>
  );
}

const ROW = 44;
const VISIBLE_ROWS = 5;
const pad = (n: number) => String(n).padStart(2, '0');

/** Two wheels, hours and minutes, with the chosen row in a band across the middle. */
function TimeSheet({ value, onClose, onPick }: SheetProps) {
  const [hours, setHours] = useState(value.getHours());
  const [minutes, setMinutes] = useState(value.getMinutes());
  // Bumped by "Now" so both wheels scroll to it.
  const [jump, setJump] = useState(0);

  const now = () => {
    const current = new Date();
    setHours(current.getHours());
    setMinutes(current.getMinutes());
    setJump(jump + 1);
  };

  return (
    <Sheet visible onClose={onClose} title={t('Choose a time')}>
      <View className="gap-4 px-5">
        <View className="flex-row">
          <Chip label={t('Now')} selected={false} onPress={now} />
        </View>
        <View className="flex-row items-center justify-center gap-2 rounded-3xl border border-line bg-surface py-3">
          <Wheel key={`h-${jump}`} count={24} value={hours} onChange={setHours} label={t('Hours')} />
          <AppText weight="strong" className="text-2xl">
            :
          </AppText>
          <Wheel key={`m-${jump}`} count={60} value={minutes} onChange={setMinutes} label={t('Minutes')} />
        </View>
        <Button
          label={t('Done')}
          onPress={() => {
            const next = new Date(value);
            next.setHours(hours, minutes, 0, 0);
            onPick(next);
          }}
        />
      </View>
    </Sheet>
  );
}

type WheelProps = { count: number; value: number; onChange: (value: number) => void; label: string };

function Wheel({ count, value, onChange, label }: WheelProps) {
  const ref = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(value);
  const clamp = (n: number) => Math.min(Math.max(n, 0), count - 1);

  const select = (next: number, scroll: boolean) => {
    const safe = clamp(next);
    setIndex(safe);
    onChange(safe);
    if (scroll) ref.current?.scrollTo({ y: safe * ROW, animated: true });
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: pad(index) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => select(index + (event.nativeEvent.actionName === 'increment' ? 1 : -1), true)}
      style={{ width: 84, height: ROW * VISIBLE_ROWS }}>
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 rounded-xl bg-raised"
        style={{ top: ROW * 2, height: ROW }}
      />
      <ScrollView
        ref={ref}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: value * ROW }}
        onLayout={() => ref.current?.scrollTo({ y: value * ROW, animated: false })}
        scrollEventThrottle={16}
        onScroll={(event) => {
          const next = clamp(Math.round(event.nativeEvent.contentOffset.y / ROW));
          if (next !== index) select(next, false);
        }}
        contentContainerStyle={{ paddingVertical: ROW * 2 }}>
        {Array.from({ length: count }, (_, i) => (
          <Pressable
            key={i}
            importantForAccessibility="no"
            onPress={() => select(i, true)}
            style={{ height: ROW }}
            className="items-center justify-center">
            <AppText
              weight={i === index ? 'semi' : 'regular'}
              tone={i === index ? 'content' : 'muted'}
              className={i === index ? 'text-2xl' : 'text-lg'}>
              {pad(i)}
            </AppText>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
