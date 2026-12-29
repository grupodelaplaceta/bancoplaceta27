import crypto from 'crypto'
import { open } from './session'

// Tokens NFC de un solo uso. El registro de «ya usado» va a un almacén compartido por todas las instancias
// (REST tipo Upstash: NFC_STORE_URL y NFC_STORE_TOKEN). Con SET NX EX la marca es atómica y caduca sola.
// En producción, sin almacén, el canje se rechaza: nunca se acepta un token que no se puede marcar como usado.
// Acepta NFC_STORE_* o los nombres que crea la integración de Upstash/Vercel (UPSTASH_REDIS_REST_* o KV_REST_API_*).
const STORE_URL = process.env.NFC_STORE_URL || process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const STORE_TOKEN = process.env.NFC_STORE_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
const local = globalThis.__pzNfcUsed || (globalThis.__pzNfcUsed = new Map())

/** Marca el token como usado. true si era la primera vez; false si ya estaba usado. Lanza error si el almacén falla. */
async function claim(token, ttl) {
  const key = 'nfc:' + crypto.createHash('sha256').update(token).digest('hex')
  if (STORE_URL && STORE_TOKEN) {
    const r = await fetch(`${STORE_URL.replace(/\/$/, '')}/set/${encodeURIComponent(key)}/1?EX=${ttl}&NX=true`, {
      headers: { Authorization: `Bearer ${STORE_TOKEN}` }, cache: 'no-store',
    })
    if (!r.ok) throw new Error('store')
    const j = await r.json()
    return j.result === 'OK'
  }
  if (process.env.NODE_ENV === 'production') throw new Error('nostore')
  // Desarrollo y pruebas locales: memoria del proceso.
  for (const [k, e] of local) if (e < Date.now()) local.delete(k)
  if (local.has(key)) return false
  local.set(key, Date.now() + ttl * 1000)
  return true
}

/** Abre un token «PZ1.…» y lo marca como usado. Devuelve { ref, iban } o { error, status }. */
export async function consumeNfcToken(token) {
  const t = typeof token === 'string' && token.length < 600 && token.startsWith('PZ1.') ? open(token.slice(4)) : null
  if (!t || t.k !== 'nfc') return { error: 'Token no válido o caducado.', status: 422 }
  const ttl = Math.max(1, Math.ceil((t.exp - Date.now()) / 1000))
  let first
  try { first = await claim(token, ttl) } catch {
    return { error: 'No se puede validar la tarjeta ahora. Inténtalo de nuevo.', status: 503 }
  }
  if (!first) return { error: 'Token ya usado.', status: 409 }
  return { ref: t.ref, iban: t.iban }
}
