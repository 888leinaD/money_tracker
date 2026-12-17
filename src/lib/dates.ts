export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Moves a date by whole days and keeps its time of day. */
export function addDays(from: Date, days: number) {
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  return date;
}

export const daysAgo = (days: number) => addDays(new Date(), -days);

/** Whole calendar days between two dates, whatever their times of day. */
export const daysBetween = (from: Date, to: Date) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86_400_000);

export const isToday = (date: Date) => daysBetween(date, new Date()) === 0;

export const timeLabel = (date: Date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

const yearIfOther = (date: Date) => (date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric');

/** "Dec 12", with the year when it is not this one. */
export const shortDate = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: yearIfOther(date) });

export function dayLabel(date: Date) {
  if (isToday(date)) return 'Today';
  if (daysBetween(date, new Date()) === 1) return 'Yesterday';
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: yearIfOther(date),
  });
}

export const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;

export function greeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 5 || hour >= 18) return 'Good evening';
  return hour < 12 ? 'Good morning' : 'Good afternoon';
}
