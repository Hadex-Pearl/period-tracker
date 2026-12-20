// The PIN is a privacy screen against someone picking up your phone. It is
// stored only as a salted hash. It does not encrypt the data itself.

const KEY = 'bloom-lock'

interface LockRecord { salt: string; hash: string }

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

async function hashPin(pin: string, salt: string): Promise<string> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 200_000, hash: 'SHA-256' },
    material,
    256,
  )
  return toHex(bits)
}

export function hasPin(): boolean {
  return localStorage.getItem(KEY) !== null
}

export async function setPin(pin: string): Promise<void> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer)
  const record: LockRecord = { salt, hash: await hashPin(pin, salt) }
  localStorage.setItem(KEY, JSON.stringify(record))
}

export function removePin(): void {
  localStorage.removeItem(KEY)
}

export async function checkPin(pin: string): Promise<boolean> {
  const text = localStorage.getItem(KEY)
  if (!text) return true
  const { salt, hash } = JSON.parse(text) as LockRecord
  return (await hashPin(pin, salt)) === hash
}
