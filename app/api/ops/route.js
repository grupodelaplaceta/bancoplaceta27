import { NextResponse } from 'next/server'
import { renovar } from '../../../lib/login'
import { readSession, sameOrigin } from '../../../lib/session'
import { upstream, errMsg, UPSTREAM } from '../../../lib/upstream'
import { OPS, catalogoPublico, construir, kindsOf, GRUPOS_EMPRESA } from '../../../lib/ops'
import { contexto } from '../../../lib/titular'
import { OPS_LABEL } from '../../../lib/kinds'
import { isIdemKey } from '../../../lib/validate'
import { list } from '../../../lib/shape'
import { hit } from '../../../lib/ratelimit'

export const dynamic = 'force-dynamic'
const J = (status, body) => NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } })
const bad = (status, message) => J(status, { error: { message } })

// Gestión de la cuenta activa (?iban=…). Solo el titular o cotitular de esa cuenta; las funciones dependen de su tipo.
export async function GET(req) {
  let s = readSession((n) => req.cookies.get(n)?.value)
  if (s) s = await renovar(s)
  if (!s) return bad(401, 'Sesión caducada.')
  const c = await contexto(s, req.nextUrl.searchParams.get('iban'))
  // Sin gestión (cuenta personal, o no eres titular/cotitular) no es un error: se responde 200 vacío para no ensuciar la consola.
  if (!c.ok) return c.status === 403 ? J(200, { none: true, reason: c.message }) : bad(c.status, c.message)
  const ops = catalogoPublico(c.kind)
  if (!ops.length) return J(200, { none: true, reason: 'Este tipo de cuenta no tiene funciones de gestión.' })
  return J(200, { kind: c.kind, label: OPS_LABEL[c.kind] || 'Gestión', api: UPSTREAM(), ops })
}

// Ejecuta una operación de la lista blanca. Body: { op, iban, valores }. Idempotency-Key si la operación la exige.
export async function POST(req) {
  const get = (n) => req.cookies.get(n)?.value
  let s = readSession(get)
  if (s) s = await renovar(s)
  if (!s) return bad(401, 'Sesión caducada.')
  if (!sameOrigin(req)) return bad(403, 'Origen no permitido.')

  const b = await req.json().catch(() => ({}))
  // Las consultas (GET) se lanzan solas al abrir una pantalla: más margen que las acciones, que se limitan a 60/min.
  const lectura = OPS[b?.op]?.m === 'GET'
  if (!hit((lectura ? 'ops-r:' : 'ops-w:') + s.uid, lectura ? 300 : 60, 60_000).ok) return bad(429, 'Demasiadas peticiones.')
  const c = await contexto(s, b?.iban)   // titular/cotitular de la cuenta, según el banco y con el token del propio usuario
  if (!c.ok) return bad(c.status, c.message)
  const op = OPS[b?.op]
  if (!op || !kindsOf(op).includes(c.kind)) return bad(404, 'Operación no disponible para este tipo de cuenta.')
  let idem = null
  if (op.idem) {
    idem = req.headers.get('idempotency-key')
    if (!isIdemKey(idem)) return bad(400, 'Falta una clave de idempotencia válida (Idempotency-Key).')
  }

  const usaCipEmpresa = c.kind !== 'institucional' && GRUPOS_EMPRESA.includes(op.g)
  if (usaCipEmpresa && !c.cip) return bad(400, `Esta empresa no tiene una entidad vinculada (el banco no devuelve su CIP). Datos de la cuenta ${c.iban}: ${c.diag}`)
  const built = construir(b.op, b.valores, { cip: c.kind !== 'institucional' && GRUPOS_EMPRESA.includes(OPS[b.op]?.g) ? (c.cip || '') : (process.env.ENTIDAD_CIP || ''), actor: String(s.dip || ''), iban: c.iban, kind: c.kind })
  if (built.error) return bad(400, built.error) // validación nuestra: 400; un 422 es siempre del banco

  // Una empresa solo puede ver o cambiar el NFC de tarjetas de su cuenta activa (la entidad, de cualquiera).
  if (c.kind !== 'institucional' && (b.op === 'nfc_ver' || b.op === 'nfc_fijar')) {
    const t = await upstream(`me/accounts/${encodeURIComponent(c.iban)}/cards`, { token: s.tok })
    if (t.status >= 300) return bad(502, 'No se han podido comprobar las tarjetas de la cuenta.')
    const ref = String(b.valores?.ref ?? '').trim()
    if (!list(t.json, 'tarjetas').some((x) => String(x.ref) === ref)) return bad(403, 'Esa tarjeta no es de la cuenta activa.')
  }

  const search = Object.keys(built.query).length ? '?' + new URLSearchParams(Object.entries(built.query).map(([k, v]) => [k, String(v)])) : ''
    const extra = { ...built.headers }
  if (op.dom) {
    if (!process.env.JUSTICIA_DOMINIO) return bad(400, 'Falta configurar JUSTICIA_DOMINIO en el servidor.')
    extra['x-dominio'] = process.env.JUSTICIA_DOMINIO
  }
  // La ventana de pago es pública (se identifica por su token): no se envía la clave del servidor.
  const r = await upstream(built.path, { method: op.m, body: built.body ?? undefined, idem, search, extra, signed: !op.public })
  if (r.status === 401) return bad(502, 'El banco no ha aceptado la clave o la firma del servidor.')
  if (r.status >= 300) return bad(r.status === 429 ? 429 : r.status, 'El banco responde ' + r.status + ': ' + errMsg(r.json, 'no ha podido completar la operación.'))
  return J(r.status, r.json ?? {})
}
