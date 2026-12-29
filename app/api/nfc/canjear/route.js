import { NextResponse } from 'next/server'
import { renovar } from '../../../../lib/login'
import { readSession, sameOrigin } from '../../../../lib/session'
import { consumeNfcToken } from '../../../../lib/nfctoken'
import { hit } from '../../../../lib/ratelimit'

export const dynamic = 'force-dynamic'
const J = (status, body) => NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } })

// Quien cobra (con sesión) entrega el token que ha leído por NFC de una tarjeta virtual y recibe la referencia de la tarjeta
// para crear el cargo. El token vale 60 s y se canjea una sola vez. No devuelve IBAN ni datos del titular.
export async function POST(req) {
  let s = readSession((n) => req.cookies.get(n)?.value)
  if (s) s = await renovar(s)
  if (!s) return J(401, { error: { message: 'Sesión caducada.' } })
  if (!sameOrigin(req)) return J(403, { error: { message: 'Origen no permitido.' } })
  if (!hit('nfcc:' + s.uid, 30, 60_000).ok) return J(429, { error: { message: 'Demasiados intentos. Espera un momento.' } })
  const { token } = await req.json().catch(() => ({}))
  const r = await consumeNfcToken(token)
  if (r.error) return J(r.status, { error: { message: r.status === 409 ? 'Esta tarjeta ya se ha usado. Pide al cliente que la active de nuevo.' : 'La tarjeta ha caducado. Pide al cliente que la active de nuevo.' } })
  return J(200, { ref: r.ref })
}
