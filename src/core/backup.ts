import { isValidISODate } from './dates'
import { DEFAULT_SETTINGS, FLOWS, type AppData, type DayLog } from './types'

const APP_ID = 'bloom-period-tracker'

export function serializeBackup(data: AppData, now: Date = new Date()): string {
  return JSON.stringify({ app: APP_ID, exportedAt: now.toISOString(), data }, null, 2)
}

/** Parses and validates a backup file. Throws an Error with a readable message. */
export function parseBackup(text: string): AppData {
  let raw: any
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error("This file isn't a valid backup (it isn't JSON).")
  }
  if (raw?.app !== APP_ID || raw.data?.version !== 1) {
    throw new Error("This file isn't a backup from this app.")
  }
  const logs: Record<string, DayLog> = {}
  for (const [date, l] of Object.entries<any>(raw.data.logs ?? {})) {
    if (!isValidISODate(date) || typeof l !== 'object' || l === null) continue
    const log: DayLog = {}
    if (FLOWS.includes(l.flow)) log.flow = l.flow
    if (Array.isArray(l.symptoms)) log.symptoms = l.symptoms.filter((s: unknown) => typeof s === 'string')
    if (typeof l.mood === 'string') log.mood = l.mood
    if (typeof l.note === 'string') log.note = l.note
    logs[date] = log
  }
  const s = raw.data.settings ?? {}
  const num = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && v >= min && v <= max ? Math.round(v) : fallback
  return {
    version: 1,
    logs,
    settings: {
      defaultCycleLength: num(s.defaultCycleLength, 15, 60, DEFAULT_SETTINGS.defaultCycleLength),
      defaultPeriodLength: num(s.defaultPeriodLength, 1, 14, DEFAULT_SETTINGS.defaultPeriodLength),
      reminderDaysBefore: num(s.reminderDaysBefore, 0, 7, DEFAULT_SETTINGS.reminderDaysBefore),
    },
  }
}
