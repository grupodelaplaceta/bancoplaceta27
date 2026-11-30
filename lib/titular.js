// Quién puede gestionar qué: ADMINISTRA una cuenta quien es TITULAR o COTITULAR de ella.
// Se comprueba con el token del propio usuario (GET /me/accounts): es el banco quien dice su rol en cada cuenta,
// nunca el navegador. La cuenta activa fija el tipo (institucional, empresa, junior…) y con él qué funciones hay.
import { upstream, errMsg } from './upstream'
import { kindOf, isAdminRole } from './kinds'
import { normIban } from './validate'
import { list } from './shape'

const TTL = 20_000
const cache = new Map()

/** Cuentas del usuario con su rol y tipo (caché breve en memoria: si pierde la titularidad, la pierde en segundos). */
export async function misCuentas(s) {
  const k = s.uid + ':' + String(s.tok).slice(-12)
  const hit = cache.get(k)
  if (hit && hit.t > Date.now()) return hit.v
  const r = await upstream('me/accounts', { token: s.tok })
  if (r.status >= 300) return { error: { status: r.status === 401 ? 401 : 502, message: errMsg(r.json, 'No se han podido leer tus cuentas.') } }
  const v = { cuentas: list(r.json, 'cuentas').map((a) => ({ iban: a.iban, rol: a.rol || a.role || '', kind: kindOf(a), raw: a })) }
  cache.set(k, { t: Date.now() + TTL, v })
  if (cache.size > 500) for (const [kk, x] of cache) if (x.t < Date.now()) cache.delete(kk)
  return v
}

/** Una cuenta institucional solo gestiona la entidad si no es de otro CIP y, cuando hay lista ENTIDAD_IBANS, está en ella. */
export const esEntidadPropia = (iban, cip, env = process.env) => {
  const lista = String(env.ENTIDAD_IBANS || '').split(',').map(normIban).filter(Boolean)
  if (lista.length && !lista.includes(iban)) return false
  const propio = String(env.ENTIDAD_CIP || '').trim()
  return !(propio && cip && cip !== propio)
}

/** Contexto de gestión para la cuenta `iban`: { ok, kind, iban } o { ok:false, status, message }. */
export async function contexto(s, iban) {
  const ib = normIban(iban)
  if (!ib) return { ok: false, status: 400, message: 'Falta la cuenta desde la que gestionas.' }
  const r = await misCuentas(s)
  if (r.error) return { ok: false, ...r.error }
  const c = r.cuentas.find((x) => x.iban === ib)
  if (!c) return { ok: false, status: 403, message: 'Esa cuenta no es tuya.' }
  if (!isAdminRole(c.rol)) return { ok: false, status: 403, message: 'Solo el titular o el cotitular de la cuenta pueden gestionarla.' }
  // CIP de la entidad institucional (GET /me/accounts → cip; cip_origen: 'cuenta' | 'empresa' | null). Una empresa lo hereda de su entidad vinculada.
  const v = c.raw?.cip
  const cip = (typeof v === 'string' || typeof v === 'number') ? String(v).trim() : ''
  const diag = `cip=${JSON.stringify(v ?? null)}, cip_origen=${JSON.stringify(c.raw?.cip_origen ?? null)}, campos: ${Object.keys(c.raw || {}).join(', ') || '—'}`
  if (c.kind === 'institucional' && !esEntidadPropia(ib, cip)) return { ok: false, status: 403, message: 'Esa cuenta institucional no pertenece a la entidad que gestiona este banco.' }
  return { ok: true, kind: c.kind, iban: ib, cip, diag }
}
