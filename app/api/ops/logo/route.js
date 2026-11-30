import { NextResponse } from 'next/server'
import { readSession, sameOrigin } from '../../../../lib/session'
import { upstream, errMsg } from '../../../../lib/upstream'
import { contexto } from '../../../../lib/titular'
import { isIban, normIban } from '../../../../lib/validate'
import { hit } from '../../../../lib/ratelimit'

export const dynamic = 'force-dynamic'
const J = (status, body) => NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } })
const bad = (status, message) => J(status, { error: { message } })

// Se comprueba la firma real del archivo, no solo el tipo que declara el navegador.
const TYPES = {
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/webp': (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
}
const MAX = 512 * 1024
// Quién puede subir qué logo: la marca de la ENTIDAD, solo la cuenta institucional; la de un COMERCIO, la institucional o una empresa.
const TARGETS = { entidad: { path: 'bk/branding/logo', kinds: ['institucional'] }, comercio: { path: 'bk/comercio/logo', kinds: ['institucional', 'empresa'] } }

// Sube el logo (JSON con data URI, como pide la API) con la clave firmada del servidor. Solo titular o cotitular de la cuenta activa.
export async function POST(req) {
  const s = readSession((n) => req.cookies.get(n)?.value)
  if (!s) return bad(401, 'Sesión caducada.')
  if (!sameOrigin(req)) return bad(403, 'Origen no permitido.')
  if (!hit('logo:' + s.uid, 10, 60_000).ok) return bad(429, 'Demasiadas peticiones.')
  let form
  try { form = await req.formData() } catch { return bad(400, 'Formulario no válido.') }

  const c = await contexto(s, String(form.get('iban') || ''))
  if (!c.ok) return bad(c.status, c.message)
  const t = TARGETS[String(form.get('destino'))]
  if (!t || !t.kinds.includes(c.kind)) return bad(404, 'Operación no disponible para este tipo de cuenta.')

  const file = form.get('logo')
  if (!file || typeof file === 'string' || !file.size) return bad(400, 'Elige una imagen.')
  if (!TYPES[file.type]) return bad(400, 'El logo debe ser PNG, JPG o WebP.')
  if (file.size > MAX) return bad(400, 'El logo no puede pasar de 512 KB.')
  const bytes = Buffer.from(await file.arrayBuffer())
  if (!TYPES[file.type](bytes)) return bad(400, 'El archivo no es una imagen válida.')

  // Una empresa solo puede subir el logo de SU comercio (cuenta activa); la institucional puede indicar otro.
  const comercio = c.kind === 'institucional' ? normIban(form.get('iban_comercio')) : c.iban
  if (t.path === 'bk/comercio/logo' && c.kind === 'institucional' && comercio && !isIban(comercio)) return bad(400, 'El IBAN del comercio no es válido.')

  const body = { imagen: `data:${file.type};base64,${bytes.toString('base64')}`, ...(t.path === 'bk/comercio/logo' && comercio && { iban_comercio: comercio }) }
  const r = await upstream(t.path, { method: 'POST', signed: true, body })
  if (r.status === 401) return bad(502, 'El banco no ha aceptado la clave o la firma del servidor para subir el logo.')
  if (r.status >= 300) return bad(r.status === 429 ? 429 : r.status, errMsg(r.json, 'El banco no ha podido guardar el logo.'))
  return J(r.status, r.json ?? { ok: true })
}
