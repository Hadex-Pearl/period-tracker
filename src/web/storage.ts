import { useCallback, useEffect, useState } from 'react'
import { addDays, diffDays, type ISODate } from '../core/dates'
import { parseBackup, serializeBackup } from '../core/backup'
import { emptyData, isEmptyLog, type AppData, type DayLog, type Settings } from '../core/types'

const KEY = 'bloom-data'

function load(): AppData {
  const text = localStorage.getItem(KEY)
  if (!text) return emptyData()
  try {
    // Stored data uses the backup format, so one validator covers both.
    return parseBackup(text)
  } catch {
    return emptyData()
  }
}

/** All app data, kept in this browser's local storage and nowhere else. */
export function useAppData() {
  const [data, setData] = useState<AppData>(load)

  useEffect(() => {
    localStorage.setItem(KEY, serializeBackup(data))
  }, [data])

  useEffect(() => {
    // Ask the browser not to clear our storage when the device is low on space.
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  const setLog = useCallback((date: ISODate, log: DayLog) => {
    setData((d) => {
      const logs = { ...d.logs }
      if (isEmptyLog(log)) delete logs[date]
      else logs[date] = log
      return { ...d, logs }
    })
  }, [])

  /** Marks every day from start to end as a period day, keeping any flow already logged. */
  const addPeriod = useCallback((start: ISODate, end: ISODate) => {
    setData((d) => {
      const logs = { ...d.logs }
      for (let i = 0; i <= diffDays(start, end); i++) {
        const day = addDays(start, i)
        logs[day] = { ...logs[day], flow: logs[day]?.flow ?? 'medium' }
      }
      return { ...d, logs }
    })
  }, [])

  const updateSettings = useCallback((s: Partial<Settings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...s } }))
  }, [])

  return { data, setData, setLog, addPeriod, updateSettings }
}

export type Store = ReturnType<typeof useAppData>
