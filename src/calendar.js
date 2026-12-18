// Kalendern delar spelklockan, inte datorns datum eller tidszon.
import { DAY_LENGTH, CALENDAR } from './config.js';

const MINUTES_PER_DAY = 24 * 60;
const MINUTE_MS = 60_000;
const epoch = Date.UTC(CALENDAR.year, CALENDAR.month - 1, CALENDAR.day);
const makeFormat = (opts) => new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' });
const shortDate = makeFormat({ day: 'numeric', month: 'short', year: 'numeric' });
const fullDate = makeFormat({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const monthName = makeFormat({ month: 'long', year: 'numeric' });
const clock = makeFormat({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function calendarDate(time) {
  const minutes = Math.floor(time * MINUTES_PER_DAY / DAY_LENGTH + CALENDAR.startHour * 60);
  return new Date(epoch + minutes * MINUTE_MS);
}
export const calendarShort = (d) => shortDate.format(d);
export const calendarLong = (d) => fullDate.format(d);
export const calendarClock = (d) => clock.format(d);
export const calendarISO = (d) => d.toISOString().split('T')[0];

export function calendarMonth(date, offset = 0) {
  const y = date.getUTCFullYear(), m = date.getUTCMonth() + offset;
  const first = new Date(Date.UTC(y, m, 1));
  const leading = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const length = Math.ceil((leading + count) / 7) * 7;
  return { title: monthName.format(first), days: Array.from({ length }, (_, i) =>
    i < leading || i >= leading + count ? null : new Date(Date.UTC(y, m, i - leading + 1))) };
}
