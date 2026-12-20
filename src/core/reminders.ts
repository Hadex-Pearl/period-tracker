import { addDays, type ISODate } from './dates'
import type { Analysis } from './cycles'

/**
 * Builds an .ics calendar file with an all-day event on each predicted period
 * start, each with an alert at 9:00 a few days before. A web app cannot schedule
 * notifications without a server, but the phone's calendar can, reliably and offline.
 * UIDs are fixed per slot, so importing a fresh file updates the earlier events.
 */
export function buildReminderCalendar(
  a: Analysis,
  todayDate: ISODate,
  daysBefore: number,
  count = 6,
  now: Date = new Date(),
): string | null {
  if (!a.nextPeriodStart) return null
  let start = a.daysLate > 0 ? todayDate : a.nextPeriodStart
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  // All-day events begin at midnight; fire at 9:00 `daysBefore` days earlier.
  const hoursBefore = daysBefore * 24 - 9
  const trigger = hoursBefore >= 0 ? `-PT${hoursBefore}H` : `PT${-hoursBefore}H`
  const compact = (d: ISODate) => d.replace(/-/g, '')

  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bloom//Period Tracker//EN', 'CALSCALE:GREGORIAN',
  ]
  for (let i = 0; i < count; i++) {
    const when = daysBefore === 0 ? 'today' : daysBefore === 1 ? 'tomorrow' : `in ${daysBefore} days`
    lines.push(
      'BEGIN:VEVENT',
      `UID:bloom-period-${i + 1}@bloom.local`,
      `DTSTAMP:${stamp}`,
      `SEQUENCE:${Math.floor(now.getTime() / 1000)}`,
      `DTSTART;VALUE=DATE:${compact(start)}`,
      `DTEND;VALUE=DATE:${compact(addDays(start, 1))}`,
      'SUMMARY:Period expected',
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Period expected ${when}`, `TRIGGER:${trigger}`, 'END:VALARM',
      'END:VEVENT',
    )
    start = addDays(start, a.avgCycle)
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n') + '\r\n'
}
