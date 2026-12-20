import type { ISODate } from './dates'

export type Flow = 'spotting' | 'light' | 'medium' | 'heavy'

export const FLOWS: Flow[] = ['spotting', 'light', 'medium', 'heavy']

export const SYMPTOMS = [
  'cramps', 'headache', 'bloating', 'back pain', 'tender breasts', 'acne',
  'fatigue', 'nausea', 'cravings', 'insomnia', 'discharge',
] as const

export const MOODS = ['happy', 'calm', 'sensitive', 'sad', 'anxious', 'irritable', 'energetic'] as const

export interface DayLog {
  flow?: Flow
  symptoms?: string[]
  mood?: string
  note?: string
}

export interface Settings {
  /** Used for predictions until there are logged cycles to learn from. */
  defaultCycleLength: number
  defaultPeriodLength: number
  /** Days before a predicted period that the calendar reminder fires. */
  reminderDaysBefore: number
}

export interface AppData {
  version: 1
  logs: Record<ISODate, DayLog>
  settings: Settings
}

export const DEFAULT_SETTINGS: Settings = {
  defaultCycleLength: 28,
  defaultPeriodLength: 5,
  reminderDaysBefore: 2,
}

export function emptyData(): AppData {
  return { version: 1, logs: {}, settings: { ...DEFAULT_SETTINGS } }
}

export function isEmptyLog(log: DayLog | undefined): boolean {
  return !log || (!log.flow && !log.symptoms?.length && !log.mood && !log.note?.trim())
}
