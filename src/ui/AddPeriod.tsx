import { useState } from 'react'
import { addDays, diffDays, type ISODate } from '../core/dates'
import Sheet from './Sheet'

interface Props { todayDate: ISODate; defaultLength: number; onAdd: (start: ISODate, end: ISODate) => void; onClose: () => void }

export default function AddPeriod({ todayDate, defaultLength, onAdd, onClose }: Props) {
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const endValue = end || (start ? minDate(addDays(start, defaultLength - 1), todayDate) : '')
  const valid = !!start && !!endValue && start <= todayDate && endValue >= start && endValue <= todayDate && diffDays(start, endValue) < 14

  return (
    <Sheet title="Add a past period" onClose={onClose}>
      <p className="muted">Adding your last few periods makes predictions much more accurate.</p>
      <label className="field">First day
        <input type="date" max={todayDate} value={start} onChange={(e) => setStart(e.target.value)} />
      </label>
      <label className="field">Last day
        <input type="date" min={start} max={todayDate} value={endValue} onChange={(e) => setEnd(e.target.value)} />
      </label>
      {start && endValue && !valid && <p className="error">Pick dates up to today, with the last day after the first (at most 14 days).</p>}
      <div className="row">
        <button className="btn primary" disabled={!valid} onClick={() => { onAdd(start, endValue); onClose() }}>Add period</button>
        <button className="btn" onClick={onClose}>Cancel</button>
      </div>
    </Sheet>
  )
}

function minDate(a: ISODate, b: ISODate): ISODate {
  return a < b ? a : b
}
