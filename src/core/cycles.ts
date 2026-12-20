import { addDays, diffDays, type ISODate } from './dates'
import type { AppData, DayLog } from './types'

export interface Period {
  start: ISODate
  end: ISODate
  length: number
}

export interface PredictedCycle {
  /** Predicted first day of bleeding. */
  periodStart: ISODate
  periodEnd: ISODate
  ovulation: ISODate
  fertileStart: ISODate
  fertileEnd: ISODate
}

export interface Analysis {
  periods: Period[]
  /** Start-to-start lengths of completed cycles, oldest first. */
  cycleLengths: number[]
  avgCycle: number
  avgPeriod: number
  /** True until at least one full cycle is logged. */
  usingDefaults: boolean
  /** Shortest and longest of the recent cycles used for the average. */
  cycleRange: [number, number] | null
  /** Recent cycles differ by more than 7 days (a common definition of irregular). */
  irregular: boolean
  lastPeriod: Period | null
  onPeriod: boolean
  /** 1-based day of the current cycle, or null before anything is logged. */
  cycleDay: number | null
  nextPeriodStart: ISODate | null
  /** Negative once the period is late. */
  daysUntilNext: number | null
  daysLate: number
  /** Current cycle (fertile window only) followed by upcoming cycles. */
  predictions: PredictedCycle[]
}

/** Flow levels that count as a period. Spotting alone does not. */
function isBleeding(log: DayLog | undefined): boolean {
  return !!log?.flow && log.flow !== 'spotting'
}

/** A gap of up to this many unlogged days still counts as the same period. */
const MAX_GAP = 1
/** Cycles outside this range are almost certainly a missed log, not a real cycle. */
const MIN_CYCLE = 15
const MAX_CYCLE = 60
const RECENT = 6
const LUTEAL_PHASE = 14
const PREDICT_AHEAD = 3

export function getPeriods(logs: Record<ISODate, DayLog>): Period[] {
  const days = Object.keys(logs).filter((d) => isBleeding(logs[d])).sort()
  const periods: Period[] = []
  for (const d of days) {
    const last = periods[periods.length - 1]
    if (last && diffDays(last.end, d) <= MAX_GAP + 1) {
      last.end = d
      last.length = diffDays(last.start, d) + 1
    } else {
      periods.push({ start: d, end: d, length: 1 })
    }
  }
  return periods
}

function average(nums: number[]): number {
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length)
}

export function analyze(data: AppData, todayDate: ISODate): Analysis {
  const { settings } = data
  // Ignore anything logged in the future.
  const pastLogs = Object.fromEntries(Object.entries(data.logs).filter(([d]) => d <= todayDate))
  const periods = getPeriods(pastLogs)

  const cycleLengths: number[] = []
  for (let i = 1; i < periods.length; i++) {
    cycleLengths.push(diffDays(periods[i - 1].start, periods[i].start))
  }
  const recentCycles = cycleLengths.filter((n) => n >= MIN_CYCLE && n <= MAX_CYCLE).slice(-RECENT)
  const usingDefaults = recentCycles.length === 0
  const avgCycle = usingDefaults ? settings.defaultCycleLength : average(recentCycles)

  const lastPeriod = periods[periods.length - 1] ?? null
  // The ongoing period may still be growing, so leave it out of the average unless it's all we have.
  const finished = periods.filter((p) => p !== lastPeriod || diffDays(p.end, todayDate) > MAX_GAP + 1)
  const recentPeriods = finished.map((p) => p.length).filter((n) => n <= 14).slice(-RECENT)
  const avgPeriod = recentPeriods.length ? average(recentPeriods) : settings.defaultPeriodLength

  const cycleRange: [number, number] | null = recentCycles.length
    ? [Math.min(...recentCycles), Math.max(...recentCycles)]
    : null
  const irregular = !!cycleRange && recentCycles.length >= 3 && cycleRange[1] - cycleRange[0] > 7

  const base: Analysis = {
    periods, cycleLengths, avgCycle, avgPeriod, usingDefaults, cycleRange, irregular,
    lastPeriod, onPeriod: false, cycleDay: null, nextPeriodStart: null,
    daysUntilNext: null, daysLate: 0, predictions: [],
  }
  if (!lastPeriod) return base

  // Bleeding logged today or yesterday: treat the period as still going.
  const onPeriod = diffDays(lastPeriod.end, todayDate) <= MAX_GAP
  const cycleDay = diffDays(lastPeriod.start, todayDate) + 1
  const nextPeriodStart = addDays(lastPeriod.start, avgCycle)
  const daysUntilNext = diffDays(todayDate, nextPeriodStart)
  const daysLate = Math.max(0, -daysUntilNext)

  const cycle = (start: ISODate): PredictedCycle => {
    const ovulation = addDays(start, avgCycle - LUTEAL_PHASE)
    return {
      periodStart: start,
      periodEnd: addDays(start, avgPeriod - 1),
      ovulation,
      fertileStart: addDays(ovulation, -5),
      fertileEnd: addDays(ovulation, 1),
    }
  }

  // Current cycle: only its fertile window is a prediction; its period was logged.
  const predictions: PredictedCycle[] = [cycle(lastPeriod.start)]
  // If the period is late, assume it could start any day from today.
  let next = daysLate > 0 ? todayDate : nextPeriodStart
  for (let i = 0; i < PREDICT_AHEAD; i++) {
    predictions.push(cycle(next))
    next = addDays(next, avgCycle)
  }

  return { ...base, onPeriod, cycleDay, nextPeriodStart, daysUntilNext, daysLate, predictions }
}

export type DayKind = 'period' | 'spotting' | 'predicted-period' | 'ovulation' | 'fertile' | null

/** What the calendar should show for a date. Logged data always wins over predictions. */
export function dayKind(a: Analysis, logs: Record<ISODate, DayLog>, d: ISODate, todayDate: ISODate): DayKind {
  const log = logs[d]
  if (isBleeding(log)) return 'period'
  if (log?.flow === 'spotting') return 'spotting'
  if (d <= todayDate && a.predictions.length && d < a.predictions[0].periodStart) return null
  for (const [i, p] of a.predictions.entries()) {
    if (i > 0 && d >= p.periodStart && d <= p.periodEnd && d >= todayDate) return 'predicted-period'
    if (d === p.ovulation) return 'ovulation'
    if (d >= p.fertileStart && d <= p.fertileEnd) return 'fertile'
  }
  return null
}

export type Phase = 'menstrual' | 'follicular' | 'fertile' | 'luteal' | 'late'

export function currentPhase(a: Analysis, todayDate: ISODate): Phase | null {
  if (!a.lastPeriod || a.cycleDay === null) return null
  if (a.onPeriod) return 'menstrual'
  if (a.daysLate > 0) return 'late'
  const cur = a.predictions[0]
  if (todayDate >= cur.fertileStart && todayDate <= cur.fertileEnd) return 'fertile'
  return todayDate < cur.fertileStart ? 'follicular' : 'luteal'
}
