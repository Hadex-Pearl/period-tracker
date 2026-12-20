import { useState } from 'react'
import { currentPhase, type Analysis } from '../core/cycles'
import { diffDays, type ISODate } from '../core/dates'
import type { Store } from '../web/storage'
import { cap, fmt, plural } from './format'
import AddPeriod from './AddPeriod'
import { backupDue, exportBackup, lastBackup, snoozeBackupReminder } from '../web/backup'

interface Props { store: Store; analysis: Analysis; todayDate: ISODate; onEdit: (d: ISODate) => void }

const PHASE_TEXT = {
  menstrual: 'Period',
  follicular: 'Follicular phase',
  fertile: 'Fertile window',
  luteal: 'Luteal phase',
  late: 'Period is late',
}

export default function Today({ store, analysis: a, todayDate, onEdit }: Props) {
  const todayLog = store.data.logs[todayDate]
  const phase = currentPhase(a, todayDate)
  const [adding, setAdding] = useState(false)
  // Bumped after exporting or snoozing so the reminder re-checks localStorage.
  const [, setBackupCheck] = useState(0)
  const showBackup = backupDue(Object.keys(store.data.logs).length > 0, todayDate)
  const last = lastBackup()

  let big = ''
  let small = ''
  if (!a.lastPeriod) {
    big = 'Welcome'
    small = 'Log your most recent period to see predictions.'
  } else if (a.onPeriod) {
    big = `Day ${diffDays(a.lastPeriod.start, todayDate) + 1}`
    small = 'of your period'
  } else if (a.daysLate > 0) {
    big = plural(a.daysLate, 'day')
    small = 'late'
  } else if (a.daysUntilNext === 0) {
    big = 'Today'
    small = 'period expected'
  } else {
    big = plural(a.daysUntilNext!, 'day')
    small = 'until your next period'
  }

  const fertile = a.predictions.find((p) => p.fertileEnd >= todayDate)

  return (
    <div className="stack">
      <header className="page-head">
        <p className="muted">{fmt(todayDate, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        {a.cycleDay !== null && <p className="muted">Cycle day {a.cycleDay}</p>}
      </header>

      {showBackup && (
        <section className="card backup-nudge">
          <h3>Back up your data</h3>
          <p className="muted">
            {last ? `Your last backup was ${fmt(last, { month: 'long', day: 'numeric' })}.` : "You haven't saved a backup yet."}{' '}
            Your history is stored only on this phone, so deleting the app would erase it.
          </p>
          <div className="row">
            <button className="btn primary" onClick={async () => { await exportBackup(store.data, todayDate); setBackupCheck((n) => n + 1) }}>
              Back up now
            </button>
            <button className="btn" onClick={() => { snoozeBackupReminder(todayDate); setBackupCheck((n) => n + 1) }}>Later</button>
          </div>
        </section>
      )}

      <section className={`hero ${phase ?? ''}`}>
        <div className="hero-big">{big}</div>
        <div className="hero-small">{small}</div>
        {phase && <div className="pill">{PHASE_TEXT[phase]}</div>}
        {a.nextPeriodStart && !a.onPeriod && a.daysLate === 0 && (
          <div className="hero-foot">Expected {fmt(a.nextPeriodStart, { weekday: 'short', month: 'short', day: 'numeric' })}</div>
        )}
      </section>

      <div className="row">
        {a.onPeriod && todayLog?.flow ? (
          <button className="btn primary" onClick={() => onEdit(todayDate)}>Edit today's flow</button>
        ) : (
          <button
            className="btn primary"
            onClick={() => store.setLog(todayDate, { ...todayLog, flow: 'medium' })}
          >
            {a.onPeriod ? 'Still bleeding today' : 'My period started today'}
          </button>
        )}
        <button className="btn" onClick={() => onEdit(todayDate)}>Log symptoms</button>
      </div>
      {!a.lastPeriod && (
        <button className="btn" onClick={() => setAdding(true)}>Log a past period</button>
      )}
      {a.onPeriod && (
        <p className="hint">Your period ends when you stop logging flow. Tap any day in the calendar to fix it.</p>
      )}

      {todayLog && (todayLog.symptoms?.length || todayLog.mood || todayLog.note) ? (
        <section className="card">
          <h3>Today</h3>
          <p>
            {[todayLog.flow && `${cap(todayLog.flow)} flow`, todayLog.mood && cap(todayLog.mood), ...(todayLog.symptoms ?? [])]
              .filter(Boolean).join(' · ')}
          </p>
          {todayLog.note && <p className="muted">{todayLog.note}</p>}
        </section>
      ) : null}

      {a.lastPeriod && (
        <section className="grid2">
          <div className="stat"><span>{a.avgCycle}</span>day cycle{a.usingDefaults ? ' (default)' : ' avg'}</div>
          <div className="stat"><span>{a.avgPeriod}</span>day period avg</div>
          {fertile && (
            <div className="stat wide">
              <span className="fertile-text">{fmt(fertile.fertileStart)} – {fmt(fertile.fertileEnd)}</span>
              Estimated fertile window (ovulation ~{fmt(fertile.ovulation)})
            </div>
          )}
        </section>
      )}

      {a.usingDefaults && a.lastPeriod && (
        <p className="hint">Predictions use a 28-day cycle until you've logged two periods. Add past periods in the calendar to improve them.</p>
      )}
      {a.irregular && a.cycleRange && (
        <p className="hint">Your recent cycles ranged from {a.cycleRange[0]} to {a.cycleRange[1]} days, so predictions are less certain.</p>
      )}
      {adding && (
        <AddPeriod todayDate={todayDate} defaultLength={a.avgPeriod} onAdd={store.addPeriod} onClose={() => setAdding(false)} />
      )}
      <p className="disclaimer">Predictions are estimates. Don't rely on them for birth control or medical decisions.</p>
    </div>
  )
}
