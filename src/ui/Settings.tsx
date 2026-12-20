import { useRef, useState } from 'react'
import type { Analysis } from '../core/cycles'
import type { ISODate } from '../core/dates'
import { parseBackup } from '../core/backup'
import { buildReminderCalendar } from '../core/reminders'
import { emptyData } from '../core/types'
import type { Store } from '../web/storage'
import { hasPin, removePin, setPin } from '../web/lock'
import { shareFile } from '../web/share'
import { exportBackup, lastBackup } from '../web/backup'
import { fmt } from './format'

interface Props { store: Store; analysis: Analysis; todayDate: ISODate }

export default function SettingsView({ store, analysis, todayDate }: Props) {
  const { settings } = store.data
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pinSet, setPinSet] = useState(hasPin)
  const [newPin, setNewPin] = useState<string | null>(null)
  const [last, setLast] = useState(lastBackup)

  const exportReminders = async () => {
    const ics = buildReminderCalendar(analysis, todayDate, settings.reminderDaysBefore)
    if (!ics) return setMessage('Log a period first so there is something to remind you about.')
    await shareFile('period-reminders.ics', 'text/calendar', ics)
  }

  const importBackup = async (file: File) => {
    try {
      const data = parseBackup(await file.text())
      const count = Object.keys(data.logs).length
      if (confirm(`Replace everything in the app with this backup (${count} logged days)?`)) {
        store.setData(data)
        setMessage(`Restored ${count} logged days.`)
      }
    } catch (e) {
      setMessage((e as Error).message)
    }
  }

  const savePin = async () => {
    if (!newPin || !/^\d{4,8}$/.test(newPin)) return setMessage('Use 4 to 8 digits.')
    await setPin(newPin)
    setPinSet(true)
    setNewPin(null)
    setMessage('PIN set. The app will ask for it when opened.')
  }

  return (
    <div className="stack">
      <h1>Settings</h1>
      {message && <p className="toast" onClick={() => setMessage(null)}>{message}</p>}

      <section className="card">
        <h3>Your cycle</h3>
        <p className="muted">Used for predictions until you've logged enough periods for the app to learn from.</p>
        <label className="field inline">Typical cycle length
          <input type="number" min={15} max={60} value={settings.defaultCycleLength}
            onChange={(e) => { const v = Number(e.target.value); if (v >= 15 && v <= 60) store.updateSettings({ defaultCycleLength: v }) }} />
        </label>
        <label className="field inline">Typical period length
          <input type="number" min={1} max={14} value={settings.defaultPeriodLength}
            onChange={(e) => { const v = Number(e.target.value); if (v >= 1 && v <= 14) store.updateSettings({ defaultPeriodLength: v }) }} />
        </label>
      </section>

      <section className="card">
        <h3>Reminders</h3>
        <p className="muted">
          Adds your next 6 predicted periods to your phone's calendar, with an alert at 9:00 before each.
          Add them again after a new period to keep the dates up to date.
        </p>
        <label className="field inline">Remind me
          <select value={settings.reminderDaysBefore} onChange={(e) => store.updateSettings({ reminderDaysBefore: Number(e.target.value) })}>
            {[0, 1, 2, 3, 5, 7].map((n) => <option key={n} value={n}>{n === 0 ? 'on the day' : `${n} day${n > 1 ? 's' : ''} before`}</option>)}
          </select>
        </label>
        <button className="btn" onClick={exportReminders}>Add reminders to my calendar</button>
      </section>

      <section className="card">
        <h3>Backup</h3>
        <p className="muted">Your data is stored only on this phone. Save a backup now and then, and before you delete the app.</p>
        <p className="muted">
          {last ? `Last backup: ${fmt(last, { month: 'long', day: 'numeric', year: 'numeric' })}.` : 'No backup saved yet.'}
          {' '}You'll get a reminder on the Today screen if it's been more than 30 days.
        </p>
        <div className="row">
          <button className="btn" onClick={async () => { if (await exportBackup(store.data, todayDate)) setLast(lastBackup()) }}>
            Export backup
          </button>
          <button className="btn" onClick={() => fileInput.current?.click()}>Import backup</button>
        </div>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = '' }} />
      </section>

      <section className="card">
        <h3>App lock</h3>
        {newPin !== null ? (
          <>
            <input className="pin-input" type="password" inputMode="numeric" autoFocus maxLength={8} placeholder="4–8 digits"
              value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} aria-label="New PIN" />
            <div className="row">
              <button className="btn primary" onClick={savePin}>Save PIN</button>
              <button className="btn" onClick={() => setNewPin(null)}>Cancel</button>
            </div>
          </>
        ) : (
          <>
            <p className="muted">{pinSet ? 'The app asks for your PIN when opened.' : 'Ask for a PIN when the app is opened.'} If you forget it, you'll have to clear the site's data, so keep a backup.</p>
            <div className="row">
              <button className="btn" onClick={() => setNewPin('')}>{pinSet ? 'Change PIN' : 'Set a PIN'}</button>
              {pinSet && <button className="btn" onClick={() => { removePin(); setPinSet(false); setMessage('PIN removed.') }}>Remove PIN</button>}
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h3>Delete all data</h3>
        <button className="btn danger" onClick={() => {
          if (confirm('Delete every logged day and reset settings? This cannot be undone unless you have a backup.')) {
            store.setData(emptyData())
            setMessage('All data deleted.')
          }
        }}>Delete all data</button>
      </section>

      <section className="card">
        <h3>Install on your phone</h3>
        <p className="muted"><b>iPhone:</b> open this page in Safari, tap Share, then "Add to Home Screen".</p>
        <p className="muted"><b>Android:</b> open it in Chrome, tap ⋮, then "Install app" or "Add to Home screen".</p>
      </section>

      <p className="disclaimer">
        Bloom stores everything on this device and sends nothing anywhere. Predictions are estimates and
        aren't suitable for birth control or medical decisions.
      </p>
    </div>
  )
}
