// Convierte una identidad (DIP) en una sesión de Placeta: POST /sessions firmado → token pus_…
import { upstream, errMsg } from './upstream'
import { setSession, minutes, PERMISOS } from './session'
import { list, fold } from './shape'

const SIN_FECHA = 'Para usar el banco, registra tu fecha de nacimiento en PlacetaID (id27.laplaceta.org) y vuelve a entrar.'

/** Devuelve null si todo va bien, o un mensaje de error para el usuario.
 *  `proof` es el comprobante de PlacetaID: Placeta One lo verifica y guarda la fecha de nacimiento. */
export async function startSession(res, { uid, name, dip, verify, proof }) {
  if (!dip) return 'Falta el DIP.'
  const mins = minutes()
  const r = await upstream('sessions', { method: 'POST', signed: true, body: { dip, minutos: mins, permisos: PERMISOS, ...(proof ? { placetaid_token: proof } : {}) } })
  if (r.status >= 300 || !r.json?.token) {
    if (r.status === 404 || r.status === 422) return errMsg(r.json, 'No tienes cuentas en esta entidad.')
    if (r.status === 401) {
      // Motivo que devuelve el banco (p. ej. «Clave de API ausente o inválida» o «Firma no válida»).
      const motivo = errMsg(r.json, '')
      console.error('[login] El banco rechazó POST /sessions (401):', motivo || '(sin mensaje)')
      return 'El servidor no tiene una clave o firma válida para el banco.' + (motivo ? ' Motivo del banco: ' + motivo : '')
    }
    return errMsg(r.json, 'No se ha podido abrir tu sesión bancaria.')
  }
  // Solo se exige cuando el banco confirma que falta; si no lo sabe (null) o no lo informa, se deja entrar.
  if (r.json.nacimiento_registrado === false) { await upstream('sessions', { method: 'DELETE', token: r.json.token }).catch(() => {}); return SIN_FECHA }
  // DIP escrito a mano: se exige que el titular (enmascarado, p. ej. «Ma***») de alguna cuenta propia encaje con el nombre
  // de PlacetaID. Activado por defecto; solo VERIFY_HOLDER=0 lo apaga. Es una barrera débil: lo correcto es un DIP verificado.
  if (verify && process.env.VERIFY_HOLDER !== '0') {
    const a = await upstream('me/accounts', { token: r.json.token })
    const own = list(a.json, 'cuentas').filter((c) => /^(holder|titular)$/i.test(String(c.rol || c.role || 'holder'))).slice(0, 5)
    let ok = false
    for (const c of own) {
      const l = await upstream('me/lookup', { token: r.json.token, search: '?iban=' + encodeURIComponent(c.iban) })
      const mask = fold(String(l.json?.titular || '').split('*')[0])
      if (mask.length >= 2 && fold(name).split(' ').some((w) => w.startsWith(mask))) { ok = true; break }
    }
    if (!ok) { await upstream('sessions', { method: 'DELETE', token: r.json.token }).catch(() => {}); return 'Ese DIP no coincide con tu PlacetaID.' }
  }
  const expMs = Date.parse(r.json.expira) || Date.now() + mins * 6e4
  try { setSession(res, { uid, name, dip: String(dip).toUpperCase().replace(/[\s-]/g, ''), tok: r.json.token, perms: r.json.permisos || PERMISOS, expMs }) } catch (e) { return e.message }
  return null
}

/** Si el token de Placeta está a punto de caducar, abre otro con el DIP ya verificado en el login (la cookie sigue viva hasta 7 días).
 *  Devuelve la sesión (renovada o no) o null si no se ha podido renovar. `renovada` indica que hay que reescribir la cookie. */
export async function renovar(s, forzar = false) {
  if (!forzar && s.tokExp && s.tokExp - Date.now() > 60_000) return s
  const mins = minutes()
  const r = await upstream('sessions', { method: 'POST', signed: true, body: { dip: s.dip, minutos: mins, permisos: s.perms || PERMISOS } })
  if (r.status >= 300 || !r.json?.token) return null
  upstream('sessions', { method: 'DELETE', token: s.tok }).catch(() => {}) // el token viejo se revoca
  // Sin fecha de nacimiento no se renueva: hay que volver a pasar por PlacetaID, que la pide.
  if (r.json.nacimiento_registrado === false) { upstream('sessions', { method: 'DELETE', token: r.json.token }).catch(() => {}); return null }
  return { ...s, tok: r.json.token, tokExp: Date.parse(r.json.expira) || Date.now() + mins * 6e4, renovada: true }
}
export const guardar = (res, s) => setSession(res, { uid: s.uid, name: s.name, dip: s.dip, tok: s.tok, perms: s.perms, expMs: s.tokExp, exp: s.exp })
