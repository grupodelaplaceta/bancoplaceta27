import { open } from './session'

// Tokens NFC de un solo uso. Se recuerdan en memoria de la instancia hasta que caducan (mismo límite que /api/nfc/verify).
const used = globalThis.__pzNfcUsed || (globalThis.__pzNfcUsed = new Map())

/** Abre un token «PZ1.…» y lo marca como usado. Devuelve { ref, iban } o { error, status }. */
export function consumeNfcToken(token) {
  const t = typeof token === 'string' && token.length < 600 && token.startsWith('PZ1.') ? open(token.slice(4)) : null
  if (!t || t.k !== 'nfc') return { error: 'Token no válido o caducado.', status: 422 }
  if (used.has(token)) return { error: 'Token ya usado.', status: 409 }
  used.set(token, t.exp)
  for (const [k, e] of used) if (e < Date.now()) used.delete(k)
  return { ref: t.ref, iban: t.iban }
}
