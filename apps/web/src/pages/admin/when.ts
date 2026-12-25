// When a work shows: now, on a date, or never until the owner says. The form holds a date as the
// browser's own field does, in this device's time, and the API takes it in ISO 8601.
import type { Work } from '@portfolio/shared/works';

export type When = 'now' | 'date' | 'hidden';

export const whenOf = ({ visible, showAt }: Pick<Work, 'visible' | 'showAt'>): When => {
  if (visible) return 'now';
  return showAt === null ? 'hidden' : 'date';
};

const two = (value: number) => String(value).padStart(2, '0');

/** A moment as the date field holds it: 2027-01-03T10:00. */
export function toField(date: Date): string {
  const day = [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join('-');
  return `${day}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** The moment a date field holds, or null while it is not a whole date. */
export function fromField(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Tomorrow at ten in the morning: where a new date starts from. */
export function firstDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  return toField(date);
}

const DAY_MS = 86_400_000;
const midnight = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** A date in words: «اليوم، 10:00 ص», «بكرا، 10:00 ص», or «الأحد 3/1، 10:00 ص». */
export function dateWords(date: Date): string {
  const now = new Date();
  // Rounded: a day the clocks change on is an hour longer or shorter.
  const days = Math.round((midnight(date) - midnight(now)) / DAY_MS);
  const time = date.toLocaleTimeString('ar-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
  return `${dayWords(date, days)}، ${time}`;
}

function dayWords(date: Date, days: number): string {
  if (days === 0) return 'اليوم';
  if (days === 1) return 'بكرا';
  const name = date.toLocaleDateString('ar', { weekday: 'long' });
  const parts = [date.getDate(), date.getMonth() + 1];
  // A date most of a year away needs its year.
  if (days > 300) parts.push(date.getFullYear());
  return `${name} ${parts.join('/')}`;
}
