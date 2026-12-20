import { useState } from 'react'
import { checkPin } from '../web/lock'

export default function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)

  const submit = async (value: string) => {
    if (await checkPin(value)) onUnlock()
    else { setError(true); setPin('') }
  }

  return (
    <div className="lock">
      <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={72} height={72} className="lock-logo" />
      <h1>Enter PIN</h1>
      <form onSubmit={(e) => { e.preventDefault(); submit(pin) }}>
        <input
          className="pin-input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          maxLength={8}
          value={pin}
          onChange={(e) => { setError(false); setPin(e.target.value.replace(/\D/g, '')) }}
          aria-label="PIN"
        />
        {error && <p className="error">Wrong PIN. Try again.</p>}
        <button className="btn primary" disabled={pin.length < 4}>Unlock</button>
      </form>
    </div>
  )
}
