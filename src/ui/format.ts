import { toUTC, type ISODate } from '../core/dates'

export function fmt(d: ISODate, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }): string {
  return new Date(toUTC(d)).toLocaleDateString(undefined, { ...opts, timeZone: 'UTC' })
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
