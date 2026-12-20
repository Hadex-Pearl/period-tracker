import { describe, expect, it } from 'vitest'
import { addDays, diffDays } from './dates'
import { analyze, currentPhase, dayKind, getPeriods } from './cycles'
import { emptyData, type AppData, type Flow } from './types'
import { parseBackup, serializeBackup } from './backup'
import { buildReminderCalendar } from './reminders'

function withPeriods(starts: string[], length = 5, flow: Flow = 'medium'): AppData {
  const data = emptyData()
  for (const s of starts) for (let i = 0; i < length; i++) data.logs[addDays(s, i)] = { flow }
  return data
}

describe('dates', () => {
  it('handles month, year and leap-year boundaries', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2023-02-28', 1)).toBe('2023-03-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(diffDays('2026-03-01', '2026-04-01')).toBe(31)
  })
})

describe('getPeriods', () => {
  it('groups consecutive days and bridges a single missed day', () => {
    const data = emptyData()
    for (const d of ['2026-01-01', '2026-01-02', '2026-01-04', '2026-01-20']) data.logs[d] = { flow: 'light' }
    expect(getPeriods(data.logs)).toEqual([
      { start: '2026-01-01', end: '2026-01-04', length: 4 },
      { start: '2026-01-20', end: '2026-01-20', length: 1 },
    ])
  })

  it('does not count spotting as a period', () => {
    const data = withPeriods(['2026-01-01'], 3, 'spotting')
    expect(getPeriods(data.logs)).toEqual([])
  })
})

describe('analyze', () => {
  it('uses default settings with no history', () => {
    const a = analyze(emptyData(), '2026-01-10')
    expect(a.lastPeriod).toBeNull()
    expect(a.avgCycle).toBe(28)
    expect(a.predictions).toEqual([])
  })

  it('predicts from the default cycle length after one period', () => {
    const a = analyze(withPeriods(['2026-01-01']), '2026-01-10')
    expect(a.usingDefaults).toBe(true)
    expect(a.cycleDay).toBe(10)
    expect(a.nextPeriodStart).toBe('2026-01-29')
    expect(a.daysUntilNext).toBe(19)
    expect(a.onPeriod).toBe(false)
  })

  it('learns the average cycle and period length', () => {
    const a = analyze(withPeriods(['2026-01-01', '2026-01-31', '2026-03-02'], 4), '2026-03-10')
    expect(a.cycleLengths).toEqual([30, 30])
    expect(a.avgCycle).toBe(30)
    expect(a.avgPeriod).toBe(4)
    expect(a.nextPeriodStart).toBe('2026-04-01')
    // Ovulation is 14 days before the next period.
    expect(a.predictions[0].ovulation).toBe('2026-03-18')
    expect(a.predictions[1].ovulation).toBe('2026-04-17')
  })

  it('ignores implausible cycles caused by a missed log', () => {
    const a = analyze(withPeriods(['2026-01-01', '2026-01-29', '2026-04-23']), '2026-04-30')
    expect(a.cycleLengths).toEqual([28, 84])
    expect(a.avgCycle).toBe(28)
  })

  it('reports a late period and predicts from today', () => {
    const a = analyze(withPeriods(['2026-01-01']), '2026-02-02')
    expect(a.daysLate).toBe(4)
    expect(a.predictions[1].periodStart).toBe('2026-02-02')
    expect(currentPhase(a, '2026-02-02')).toBe('late')
  })

  it('knows when a period is ongoing', () => {
    const a = analyze(withPeriods(['2026-01-01'], 3), '2026-01-04')
    expect(a.onPeriod).toBe(true)
    expect(currentPhase(a, '2026-01-04')).toBe('menstrual')
    expect(analyze(withPeriods(['2026-01-01'], 3), '2026-01-05').onPeriod).toBe(false)
  })

  it('flags irregular cycles', () => {
    const a = analyze(withPeriods(['2026-01-01', '2026-01-23', '2026-02-27', '2026-03-24']), '2026-03-30')
    expect(a.cycleLengths).toEqual([22, 35, 25])
    expect(a.irregular).toBe(true)
  })

  it('ignores logs dated in the future', () => {
    const a = analyze(withPeriods(['2026-01-01', '2026-05-01']), '2026-01-10')
    expect(a.lastPeriod?.start).toBe('2026-01-01')
  })
})

describe('dayKind', () => {
  const data = withPeriods(['2026-01-01'])
  const a = analyze(data, '2026-01-10')
  it('marks logged, fertile, ovulation and predicted days', () => {
    expect(dayKind(a, data.logs, '2026-01-02', '2026-01-10')).toBe('period')
    expect(dayKind(a, data.logs, '2026-01-15', '2026-01-10')).toBe('ovulation')
    expect(dayKind(a, data.logs, '2026-01-12', '2026-01-10')).toBe('fertile')
    expect(dayKind(a, data.logs, '2026-01-29', '2026-01-10')).toBe('predicted-period')
    expect(dayKind(a, data.logs, '2026-01-20', '2026-01-10')).toBeNull()
  })
})

describe('backup', () => {
  it('round-trips data', () => {
    const data = withPeriods(['2026-01-01'])
    data.logs['2026-01-02'].symptoms = ['cramps']
    data.logs['2026-01-02'].note = 'tired'
    expect(parseBackup(serializeBackup(data))).toEqual(data)
  })

  it('rejects files from elsewhere', () => {
    expect(() => parseBackup('not json')).toThrow(/JSON/)
    expect(() => parseBackup('{"foo":1}')).toThrow(/this app/)
  })
})

describe('reminders', () => {
  it('creates all-day events with an alert days before', () => {
    const a = analyze(withPeriods(['2026-01-01']), '2026-01-10')
    const ics = buildReminderCalendar(a, '2026-01-10', 2, 2, new Date('2026-01-10T12:00:00Z'))!
    expect(ics).toContain('DTSTART;VALUE=DATE:20260129')
    expect(ics).toContain('DTSTART;VALUE=DATE:20260226')
    expect(ics).toContain('TRIGGER:-PT39H')
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2)
  })

  it('returns null with nothing logged', () => {
    expect(buildReminderCalendar(analyze(emptyData(), '2026-01-10'), '2026-01-10', 2)).toBeNull()
  })
})
