import { useEffect, useMemo, useState } from 'react'
import { analyze } from './core/cycles'
import { today, type ISODate } from './core/dates'
import { useAppData } from './web/storage'
import { hasPin } from './web/lock'
import Today from './ui/Today'
import CalendarView from './ui/Calendar'
import SettingsView from './ui/Settings'
import DayEditor from './ui/DayEditor'
import LockScreen from './ui/LockScreen'

type Tab = 'today' | 'calendar' | 'settings'

/** Lock again after the app has been in the background this long. */
const RELOCK_MS = 60_000

export default function App() {
  const store = useAppData()
  const [tab, setTab] = useState<Tab>('today')
  const [editing, setEditing] = useState<ISODate | null>(null)
  const [locked, setLocked] = useState(hasPin)
  const [now, setNow] = useState(today)

  useEffect(() => {
    let hiddenAt = 0
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = Date.now()
      } else {
        setNow(today()) // the date may have changed while the app was in the background
        if (hasPin() && Date.now() - hiddenAt > RELOCK_MS) setLocked(true)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const analysis = useMemo(() => analyze(store.data, now), [store.data, now])

  if (locked) return <LockScreen onUnlock={() => setLocked(false)} />

  return (
    <div className="app">
      <main className="screen">
        {tab === 'today' && <Today store={store} analysis={analysis} todayDate={now} onEdit={setEditing} />}
        {tab === 'calendar' && <CalendarView store={store} analysis={analysis} todayDate={now} onEdit={setEditing} />}
        {tab === 'settings' && <SettingsView store={store} analysis={analysis} todayDate={now} />}
      </main>
      <nav className="tabs">
        {(['today', 'calendar', 'settings'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            <span className="tab-icon" aria-hidden>{t === 'today' ? '◉' : t === 'calendar' ? '▦' : '⚙'}</span>
            {t === 'today' ? 'Today' : t === 'calendar' ? 'Calendar' : 'Settings'}
          </button>
        ))}
      </nav>
      {editing && (
        <DayEditor
          date={editing}
          log={store.data.logs[editing]}
          onSave={(log) => { store.setLog(editing, log); setEditing(null) }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
