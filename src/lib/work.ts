import { addDays, startOfDay } from './dates';
import { t } from './i18n';

/** The parts of the work settings the sums need. */
export type Schedule = { days: number[]; start: number; end: number; breakMinutes: number };

export type Shift = { startedAt: Date; endedAt: Date | null; breakMinutes: number };
export type DayOffKind = 'vacation' | 'sick' | 'holiday' | 'other';

export const dayOffKinds: DayOffKind[] = ['vacation', 'sick', 'holiday', 'other'];

export function dayOffLabel(kind: DayOffKind) {
  if (kind === 'vacation') return t('Vacation');
  if (kind === 'sick') return t('Sick day');
  if (kind === 'holiday') return t('Public holiday');
  return t('Day off');
}

/** Breaks are only taken off shifts at least this long, like most labour laws require. */
export const BREAK_AFTER_MINUTES = 6 * 60;

export const isWorkday = (day: Date, schedule: Pick<Schedule, 'days'>) => schedule.days.includes(day.getDay());

/** The usual shift on a day. An end before the start finishes the next day. */
export function usualShift(day: Date, schedule: Pick<Schedule, 'start' | 'end'>) {
  const midnight = startOfDay(day);
  const startedAt = new Date(midnight.getTime());
  startedAt.setHours(0, schedule.start);
  const endedAt = new Date(midnight.getTime());
  endedAt.setHours(0, schedule.end);
  if (endedAt <= startedAt) endedAt.setDate(endedAt.getDate() + 1);
  return { startedAt, endedAt };
}

/** Length of the usual shift without its break. */
export function usualMinutes(schedule: Schedule) {
  const length = (schedule.end - schedule.start + 24 * 60) % (24 * 60) || 24 * 60;
  return Math.max(length - (length >= BREAK_AFTER_MINUTES ? schedule.breakMinutes : 0), 0);
}

/** Time worked, without the break. A shift still going counts up to now. */
export function workedMinutes(shift: Shift, now = new Date()) {
  const end = shift.endedAt && shift.endedAt < now ? shift.endedAt : now;
  const length = Math.max((end.getTime() - shift.startedAt.getTime()) / 60_000, 0);
  const running = !shift.endedAt || shift.endedAt > now;
  // A running shift takes its break off only once it is long enough to have had one.
  const breakTaken = running && length < BREAK_AFTER_MINUTES ? 0 : shift.breakMinutes;
  return Math.max(Math.round(length - breakTaken), 0);
}

/** Clocked in right now: no end yet, or a planned end still to come. */
export const isActive = (shift: Shift, now = new Date()) =>
  shift.startedAt <= now && (!shift.endedAt || shift.endedAt > now);

/** "7h 30m", "45m", "8h". */
export function hoursText(minutes: number) {
  const sign = minutes < 0 ? '−' : '';
  const total = Math.abs(Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return sign + t('{m}m', { m: rest });
  return sign + (rest === 0 ? t('{h}h', { h: hours }) : t('{h}h {m}m', { h: hours, m: rest }));
}

/** "8:05" from minutes after midnight. */
export const clockText = (minutes: number) =>
  `${Math.floor(minutes / 60) % 24}:${String(Math.round(minutes) % 60).padStart(2, '0')}`;

export const minutesOfDay = (date: Date) => date.getHours() * 60 + date.getMinutes();

export type WorkStats = {
  worked: number;
  /** What the usual hours add up to so far, without days off. */
  expected: number;
  daysWorked: number;
  /** Minutes worked per day, by midnight of that day. */
  perDay: Map<number, number>;
  daysOff: Record<DayOffKind, number>;
  averageStart: number | null;
  averageEnd: number | null;
};

/**
 * Sums for a range. A shift counts on the day it started.
 * Days still to come, and today before the usual end, don't count as expected yet.
 */
export function workStats(
  shifts: Shift[],
  daysOff: { day: Date; type: DayOffKind }[],
  schedule: Schedule,
  range: { from: Date; to: Date },
  now = new Date()
): WorkStats {
  const perDay = new Map<number, number>();
  const starts: number[] = [];
  const ends: number[] = [];
  for (const shift of shifts) {
    const day = startOfDay(shift.startedAt).getTime();
    perDay.set(day, (perDay.get(day) ?? 0) + workedMinutes(shift, now));
    starts.push(minutesOfDay(shift.startedAt));
    if (shift.endedAt && shift.endedAt <= now) ends.push(minutesOfDay(shift.endedAt));
  }
  const offDays = new Set(daysOff.map((off) => startOfDay(off.day).getTime()));
  let expected = 0;
  for (let day = startOfDay(range.from); day < range.to; day = addDays(day, 1)) {
    if (!isWorkday(day, schedule) || offDays.has(day.getTime())) continue;
    if (usualShift(day, schedule).endedAt > now) continue;
    expected += usualMinutes(schedule);
  }
  const counts: Record<DayOffKind, number> = { vacation: 0, sick: 0, holiday: 0, other: 0 };
  for (const off of daysOff) counts[off.type] += 1;
  const average = (values: number[]) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

  return {
    worked: [...perDay.values()].reduce((sum, minutes) => sum + minutes, 0),
    expected,
    daysWorked: [...perDay.values()].filter((minutes) => minutes > 0).length,
    perDay,
    daysOff: counts,
    averageStart: average(starts),
    averageEnd: average(ends),
  };
}
