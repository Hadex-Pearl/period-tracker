import { diffDays, type ISODate } from '../core/dates'
import { serializeBackup } from '../core/backup'
import type { AppData } from '../core/types'
import { shareFile } from './share'

const LAST_KEY = 'bloom-last-backup'
const SNOOZE_KEY = 'bloom-backup-snooze'

/** Remind when the last export is older than this. */
export const BACKUP_EVERY_DAYS = 30
/** "Later" hides the reminder for this long. */
const SNOOZE_DAYS = 7

export function lastBackup(): ISODate | null {
  return localStorage.getItem(LAST_KEY)
}

/** Exports a backup and, if the user didn't cancel, records today as the last backup. */
export async function exportBackup(data: AppData, todayDate: ISODate): Promise<boolean> {
  const done = await shareFile(`period-backup-${todayDate}.json`, 'application/json', serializeBackup(data))
  if (done) {
    localStorage.setItem(LAST_KEY, todayDate)
    localStorage.removeItem(SNOOZE_KEY)
  }
  return done
}

export function snoozeBackupReminder(todayDate: ISODate): void {
  localStorage.setItem(SNOOZE_KEY, todayDate)
}

/** True when there is data and no backup in the last 30 days (and the reminder isn't snoozed). */
export function backupDue(hasData: boolean, todayDate: ISODate): boolean {
  if (!hasData) return false
  const snoozed = localStorage.getItem(SNOOZE_KEY)
  if (snoozed && diffDays(snoozed, todayDate) < SNOOZE_DAYS) return false
  const last = lastBackup()
  return !last || diffDays(last, todayDate) >= BACKUP_EVERY_DAYS
}
