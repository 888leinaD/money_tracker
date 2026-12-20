import { and, asc, desc, eq, gte, isNull, lt, or, gt } from 'drizzle-orm';

import { addDays, startOfDay } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { BREAK_AFTER_MINUTES, isWorkday, usualShift } from '@/lib/work';

import { db } from './client';
import { workDaysOff, workEntries, type DayOffType } from './schema';

type Range = { from: Date; to: Date };

/** Shifts that started in the range, oldest first. */
export const getWorkEntries = ({ from, to }: Range) =>
  db
    .select()
    .from(workEntries)
    .where(and(gte(workEntries.startedAt, from), lt(workEntries.startedAt, to)))
    .orderBy(asc(workEntries.startedAt))
    .all();

export const getDaysOff = ({ from, to }: Range) =>
  db
    .select()
    .from(workDaysOff)
    .where(and(gte(workDaysOff.day, from), lt(workDaysOff.day, to)))
    .orderBy(asc(workDaysOff.day))
    .all();

/** The shift going on right now, if any: no end yet, or a planned end still to come. */
export function getActiveEntry(now = new Date()) {
  return db
    .select()
    .from(workEntries)
    .where(
      and(
        lt(workEntries.startedAt, new Date(now.getTime() + 1)),
        or(isNull(workEntries.endedAt), gt(workEntries.endedAt, now))
      )
    )
    .orderBy(desc(workEntries.startedAt))
    .get();
}

export const getWorkEntry = (id: number) => db.select().from(workEntries).where(eq(workEntries.id, id)).get();

export function clockIn(now = new Date()) {
  if (getActiveEntry(now)) return;
  db.insert(workEntries).values({ startedAt: now, breakMinutes: 0 }).run();
}

/** Ends the shift going on now. The usual break comes off once the shift is long enough. */
export function clockOut(now = new Date()) {
  const active = getActiveEntry(now);
  if (!active) return;
  const minutes = (now.getTime() - active.startedAt.getTime()) / 60_000;
  const usualBreak = useSettings.getState().work.breakMinutes;
  db.update(workEntries)
    .set({ endedAt: now, breakMinutes: minutes >= BREAK_AFTER_MINUTES ? usualBreak : 0 })
    .where(eq(workEntries.id, active.id))
    .run();
}

export type WorkEntryInput = { startedAt: Date; endedAt: Date | null; breakMinutes: number; note: string | null };

export function saveWorkEntry(id: number | null, input: WorkEntryInput) {
  if (id === null) db.insert(workEntries).values(input).run();
  // Once edited by hand it is no longer the automatic one.
  else
    db.update(workEntries)
      .set({ ...input, isAutomatic: false })
      .where(eq(workEntries.id, id))
      .run();
}

export const deleteWorkEntry = (id: number) => void db.delete(workEntries).where(eq(workEntries.id, id)).run();

/** Marks a day as vacation, sick and so on, or clears it with null. */
export function setDayOff(day: Date, type: DayOffType | null, note: string | null = null) {
  const midnight = startOfDay(day);
  db.transaction((tx) => {
    tx.delete(workDaysOff).where(eq(workDaysOff.day, midnight)).run();
    if (!type) return;
    tx.insert(workDaysOff).values({ day: midnight, type, note }).run();
    // A day off has no automatic hours. Hours clocked by hand stay.
    tx.delete(workEntries)
      .where(
        and(
          eq(workEntries.isAutomatic, true),
          gte(workEntries.startedAt, midnight),
          lt(workEntries.startedAt, addDays(midnight, 1))
        )
      )
      .run();
  });
}

/** Stops after this many days, so a phone left alone for months doesn't fill in a long gap at once. */
const MAX_DAYS = 62;

/**
 * Automatic mode: adds the usual shift on each workday once it has started,
 * unless the day is off or already has hours. Each day is only looked at once,
 * so a deleted automatic shift doesn't come back.
 */
export function fillAutomaticShifts(now = new Date()) {
  const { work, setWork } = useSettings.getState();
  if (!work.enabled || work.mode !== 'auto') return;
  const today = startOfDay(now);
  let day = work.filledUntil ? new Date(work.filledUntil) : today;
  if (day < addDays(today, -MAX_DAYS)) day = addDays(today, -MAX_DAYS);

  for (; day <= today; day = addDays(day, 1)) {
    const shift = usualShift(day, work);
    if (isWorkday(day, work)) {
      // Today's shift hasn't started yet: look again later.
      if (shift.startedAt > now) break;
      const next = addDays(day, 1);
      const off = db.select().from(workDaysOff).where(eq(workDaysOff.day, day)).get();
      const hasHours = db
        .select({ id: workEntries.id })
        .from(workEntries)
        .where(and(gte(workEntries.startedAt, day), lt(workEntries.startedAt, next)))
        .get();
      if (!off && !hasHours) {
        const length = (shift.endedAt.getTime() - shift.startedAt.getTime()) / 60_000;
        db.insert(workEntries)
          .values({
            ...shift,
            breakMinutes: length >= BREAK_AFTER_MINUTES ? work.breakMinutes : 0,
            isAutomatic: true,
          })
          .run();
      }
    }
    setWork({ filledUntil: addDays(day, 1).getTime() });
  }
}
