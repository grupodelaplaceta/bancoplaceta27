// Sesión del usuario en una cookie CIFRADA (AES-256-GCM) con el token pus_… de Placeta dentro.
// El navegador nunca lee el token (httpOnly) y, aunque lo viera, está cifrado. Sin base de datos.
import crypto from 'crypto'

const PROD = process.env.NODE_ENV === 'production'
export const minutes = () => Math.min(60, Math.max(5, Number(process.env.SESSION_MINUTES) || 30))
export const PERMISOS = ['me:read', 'me:transfer', 'me:contratar', 'me:seguridad', 'me:disputas']

// El dominio anterior puede seguir en la variable APP_URL: se traduce al definitivo.
export const APP_URL = () => (process.env.APP_URL || 'https://banco.laplaceta.org').replace(/\/$/, '').replace('//bancoplaceta27.vercel.app', '//banco.laplaceta.org')
/** URL base para redirecciones: la configurada en producción, el origen de la petición en local. */
export const appBase = (req) => (PROD ? APP_URL() : req.nextUrl.origin)

const key = () => {
  const s = process.env.SESSION_SECRET
  if (PROD && s && s.length < 32 && !globalThis.__pzWarn) { globalThis.__pzWarn = 1; console.warn('SESSION_SECRET tiene menos de 32 caracteres: rótalo por uno de 32 o más (DEVAI Art. 20).') }
  const k = s && s.length >= 16 ? s : PROD ? null : 'dev-only-secret-change-me'
  return k && crypto.createHash('sha256').update(k).digest()
}

export const seal = (o) => {
  const k = key()
  if (!k) throw new Error('Falta SESSION_SECRET (mínimo 16 caracteres) en el servidor.')
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k, iv)
  const enc = Buffer.concat([c.update(JSON.stringify(o), 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url')
}

export const open = (t) => {
  const k = key()
  if (!k || typeof t !== 'string' || t.length < 40) return null
  try {
    const b = Buffer.from(t, 'base64url')
    const d = crypto.createDecipheriv('aes-256-gcm', k, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28))
    const o = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'))
    return o && o.exp > Date.now() ? o : null
  } catch { return null }
}

/** `get` es (nombre) => valor de cookie. Sirve igual con req.cookies o cookies() de next/headers. */
export const readSession = (get) => { const s = open(get('sess')); return s && s.uid && s.tok ? s : null }

// La sesión del banco dura 7 días (cookie cifrada). El token de Placeta One dura minutos y se renueva solo en el servidor (ver lib/login.js · renovar).
export const SESION_DIAS = 7
export const setSession = (res, { uid, name, dip, tok, perms, expMs, exp: expFija }) => {
  const exp = expFija || Date.now() + SESION_DIAS * 864e5 // los 7 días cuentan desde que entró con PlacetaID; renovar no los alarga
  res.cookies.set('sess', seal({ uid: String(uid).slice(0, 120), name: String(name || 'Cliente').slice(0, 80), dip: String(dip || '').slice(0, 15), tok, perms, tokExp: expMs, exp }),
    { httpOnly: true, secure: PROD, sameSite: 'lax', path: '/', maxAge: Math.max(60, Math.floor((exp - Date.now()) / 1000)) })
}

export const sameOrigin = (req) => {
  // También se rechazan otros subdominios (same-site): solo esta misma aplicación puede modificar datos.
  if (['cross-site', 'same-site'].includes(req.headers.get('sec-fetch-site'))) return false
  const o = req.headers.get('origin')
  if (!o) return true // SameSite=Lax ya bloquea las peticiones entre sitios sin Origin
  return o === req.nextUrl.origin || o === new URL(APP_URL()).origin
}

const COOKIE = (maxAge) => ({ httpOnly: true, secure: PROD, sameSite: 'lax', path: '/', maxAge })
/** Datos de PlacetaID pendientes de que el usuario escriba su DIP (10 min). */
export const setPending = (res, { uid, name }) => res.cookies.set('pid_pending', seal({ uid: String(uid).slice(0, 120), name: String(name || 'Cliente').slice(0, 80), exp: Date.now() + 6e5 }), COOKIE(600))
export const readPending = (get) => { const o = open(get('pid_pending')); return o && o.uid ? o : null }
/** DIP que el usuario declaró, atado a su uid de PlacetaID (1 año): solo se pide una vez. */
export const setDip = (res, uid, dip) => res.cookies.set('dip', seal({ uid, dip, exp: Date.now() + 365 * 864e5 }), COOKIE(365 * 86400))
export const readDip = (get, uid) => { const o = open(get('dip')); return o && o.uid === uid ? o.dip : '' }
