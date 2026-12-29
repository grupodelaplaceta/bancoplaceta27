import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { consumeNfcToken } from '../../../../lib/nfctoken'
import { hit } from '../../../../lib/ratelimit'

export const dynamic = 'force-dynamic'
const digest = (v) => crypto.createHash('sha256').update(String(v ?? '')).digest()
const safeEqual = (a, b) => crypto.timingSafeEqual(digest(a), digest(b))

// Para el terminal / tu servidor: comprueba un token leído por NFC. Devuelve la tarjeta y la cuenta, y lo invalida.
// Protegido con NFC_VERIFY_KEY (cabecera x-nfc-key). No expone datos del titular.
export async function POST(req) {
  const key = process.env.NFC_VERIFY_KEY
  if (!key || !safeEqual(req.headers.get('x-nfc-key'), key)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  if (!hit('nfcv:' + (req.headers.get('x-forwarded-for') || 'x'), 120, 60_000).ok) return NextResponse.json({ ok: false, error: 'Demasiadas peticiones.' }, { status: 429 })
  const { token } = await req.json().catch(() => ({}))
  const r = await consumeNfcToken(token)
  if (r.error) return NextResponse.json({ ok: false, error: r.error }, { status: r.status })
  return NextResponse.json({ ok: true, ref: r.ref, iban: r.iban })
}
