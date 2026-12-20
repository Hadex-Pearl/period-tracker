import { useState } from 'react'
import type { ISODate } from '../core/dates'
import { FLOWS, MOODS, SYMPTOMS, type DayLog, type Flow } from '../core/types'
import { cap, fmt } from './format'
import Sheet from './Sheet'

interface Props { date: ISODate; log?: DayLog; onSave: (log: DayLog) => void; onClose: () => void }

export default function DayEditor({ date, log, onSave, onClose }: Props) {
  const [flow, setFlow] = useState<Flow | undefined>(log?.flow)
  const [symptoms, setSymptoms] = useState<string[]>(log?.symptoms ?? [])
  const [mood, setMood] = useState<string | undefined>(log?.mood)
  const [note, setNote] = useState(log?.note ?? '')

  const toggle = (s: string) => setSymptoms((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))

  return (
    <Sheet title={fmt(date, { weekday: 'long', month: 'long', day: 'numeric' })} onClose={onClose}>
      <h3>Flow</h3>
      <div className="chips">
        <button className={`chip ${!flow ? 'on' : ''}`} onClick={() => setFlow(undefined)}>None</button>
        {FLOWS.map((f) => (
          <button key={f} className={`chip flow ${flow === f ? 'on' : ''}`} onClick={() => setFlow(f)}>{cap(f)}</button>
        ))}
      </div>

      <h3>Symptoms</h3>
      <div className="chips">
        {SYMPTOMS.map((s) => (
          <button key={s} className={`chip ${symptoms.includes(s) ? 'on' : ''}`} onClick={() => toggle(s)}>{cap(s)}</button>
        ))}
      </div>

      <h3>Mood</h3>
      <div className="chips">
        {MOODS.map((m) => (
          <button key={m} className={`chip ${mood === m ? 'on' : ''}`} onClick={() => setMood(mood === m ? undefined : m)}>{cap(m)}</button>
        ))}
      </div>

      <h3>Note</h3>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Anything else to remember?" />

      <div className="row">
        <button className="btn primary" onClick={() => onSave({ flow, symptoms: symptoms.length ? symptoms : undefined, mood, note: note.trim() || undefined })}>
          Save
        </button>
        <button className="btn" onClick={onClose}>Cancel</button>
      </div>
    </Sheet>
  )
}
