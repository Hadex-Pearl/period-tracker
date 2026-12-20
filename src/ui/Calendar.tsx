import { useRef, useState } from 'react'
import { dayKind, type Analysis } from '../core/cycles'
import { addDays, daysInMonth, diffDays, firstOfMonth, weekday, type ISODate } from '../core/dates'
import type { Store } from '../web/storage'
import AddPeriod from './AddPeriod'
import { fmt, plural } from './format'

interface Props { store: Store; analysis: Analysis; todayDate: ISODate; onEdit: (d: ISODate) => void }

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export default function CalendarView({ store, analysis: a, todayDate, onEdit }: Props) {
  const [year, setYear] = useState(Number(todayDate.slice(0, 4)))
  const [month, setMonth] = useState(Number(todayDate.slice(5, 7)) - 1)
  const [adding, setAdding] = useState(false)
  const [slide, setSlide] = useState<'next' | 'prev' | null>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const logs = store.data.logs

  const shift = (n: number) => {
    const m = month + n
    setYear(year + Math.floor(m / 12))
    setMonth(((m % 12) + 12) % 12)
    setSlide(n > 0 ? 'next' : 'prev')
  }

  // Swipe left for the next month, right for the previous one. Mostly-vertical
  // movement is left alone so the page still scrolls.
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]
    touchStart.current = { x: t.clientX, y: t.clientY }
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current
    touchStart.current = null
    if (!start) return
    const t = e.changedTouches[0]
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) shift(dx < 0 ? 1 : -1)
  }

  const first = firstOfMonth(year, month)
  const cells: (ISODate | null)[] = Array(weekday(first)).fill(null)
  for (let i = 0; i < daysInMonth(year, month); i++) cells.push(addDays(first, i))

  const history = [...a.periods].reverse().slice(0, 12)

  return (
    <div className="stack">
      <div className="month-head">
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
        <h2>{fmt(first, { month: 'long', year: 'numeric' })}</h2>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="Next month">›</button>
      </div>

      <div
        key={`${year}-${month}`}
        className={`cal ${slide ? `slide-${slide}` : ''}`}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => { touchStart.current = null }}
      >
        {WEEKDAYS.map((w, i) => <div key={i} className="cal-wd">{w}</div>)}
        {cells.map((d, i) => {
          if (!d) return <div key={i} />
          const kind = dayKind(a, logs, d, todayDate)
          const log = logs[d]
          const hasNotes = !!(log?.symptoms?.length || log?.mood || log?.note)
          const future = d > todayDate
          return (
            <button
              key={d}
              className={`cal-day ${kind ?? ''} ${d === todayDate ? 'today' : ''}`}
              disabled={future}
              onClick={() => onEdit(d)}
              aria-label={`${fmt(d, { month: 'long', day: 'numeric' })}${kind ? `, ${kind.replace('-', ' ')}` : ''}`}
            >
              {Number(d.slice(8))}
              {hasNotes && <span className="dot" />}
            </button>
          )
        })}
      </div>

      <div className="legend">
        <span><i className="sw period" />Period</span>
        <span><i className="sw predicted-period" />Predicted</span>
        <span><i className="sw fertile" />Fertile</span>
        <span><i className="sw ovulation" />Ovulation</span>
      </div>
      {year * 12 + month !== Number(todayDate.slice(0, 4)) * 12 + Number(todayDate.slice(5, 7)) - 1 && (
        <button className="btn link" onClick={() => { setYear(Number(todayDate.slice(0, 4))); setMonth(Number(todayDate.slice(5, 7)) - 1); setSlide(null) }}>
          Back to today
        </button>
      )}

      <button className="btn" onClick={() => setAdding(true)}>+ Add a past period</button>

      {history.length > 0 && (
        <section className="card">
          <h3>History</h3>
          <ul className="history">
            {history.map((p, i) => {
              const next = a.periods[a.periods.length - i]
              return (
                <li key={p.start}>
                  <span>{fmt(p.start, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  <span className="muted">
                    {plural(p.length, 'day')}
                    {next ? ` · ${diffDays(p.start, next.start)}-day cycle` : ' · current'}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {adding && (
        <AddPeriod
          todayDate={todayDate}
          defaultLength={a.avgPeriod}
          onAdd={store.addPeriod}
          onClose={() => setAdding(false)}
        />
      )}
    </div>
  )
}
