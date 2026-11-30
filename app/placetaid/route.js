import { NextResponse } from 'next/server'
import { appBase, readDip, setPending } from '../../lib/session'
import { startSession } from '../../lib/login'

export const dynamic = 'force-dynamic'

// El DIP (documento de identidad del cliente) viene en el perfil de PlacetaID.
// Si tu PlacetaID lo devuelve con otro nombre, indícalo en PLACETAID_DIP_FIELD.
const dipOf = (u) => {
  const keys = [process.env.PLACETAID_DIP_FIELD, 'dip', 'DIP', 'dni', 'nif', 'document', 'document_number', 'documento'].filter(Boolean)
  for (const k of keys) { const v = u?.[k]; if (typeof v === 'string' && v.trim()) return v.trim().toUpperCase() }
  return ''
}

const idOf = (u) => {
  for (const k of ['id', 'sub', 'user_id', 'userId', 'uid', '_id', 'uuid', 'placetaid', 'placeta_id', 'email']) {
    const v = u?.[k]
    if ((typeof v === 'string' && v.trim()) || Number.isFinite(v)) return String(v).trim()
  }
  return ''
}

export async function GET(req) {
  const base = appBase(req)
  const q = req.nextUrl.searchParams
  const fail = (m) => { const r = NextResponse.redirect(base + '/?error=' + encodeURIComponent(m)); r.cookies.delete('pid_state'); return r }

  if (q.get('error')) return fail('Has cancelado el acceso con PlacetaID.')
  const state = req.cookies.get('pid_state')?.value
  if (!state || q.get('state') !== state || !q.get('code')) return fail('Sesión no válida. Inténtalo de nuevo.')
  if (!process.env.PLACETAID_CLIENT_ID || !process.env.PLACETAID_CLIENT_SECRET) return fail('Falta configurar PlacetaID en el servidor.')

  let d
  try {
    const res = await fetch('https://placetaid-web-plan2027.vercel.app/api/public/exchange', {
      method: 'POST', headers: { 'content-type': 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ client_id: process.env.PLACETAID_CLIENT_ID, client_secret: process.env.PLACETAID_CLIENT_SECRET, code: q.get('code'), redirect_uri: base + '/placetaid' }),
    })
    if (!res.ok) return fail('PlacetaID no ha podido validar el acceso.')
    d = await res.json()
  } catch { return fail('No se ha podido contactar con PlacetaID.') }

  // Formato actual: { login_correct, claims, identity_proof, identity_proof_expires_at }. La identidad va en `claims`.
  if (d.login_correct !== undefined && d.login_correct !== true) return fail('PlacetaID no ha podido validar el acceso.')
  const u = d.claims || d.user || d.profile || d
  const name = u.name || u.nombre || [u.first_name || u.given_name, u.last_name || u.family_name].filter(Boolean).join(' ') || u.display_name || 'Cliente'
  // Sin identificador estable no se sigue: usar el nombre mezclaría a personas que se llaman igual.
  const verified = dipOf(u) || dipOf(d)
  // El DIP que entrega el propio PlacetaID también identifica de forma estable a la persona; el nombre nunca.
  const uid = idOf(u) || idOf(d) || (verified && 'dip:' + verified)
  if (!uid) {
    // Solo nombres de campos, nunca valores: sirve para saber cómo llama PlacetaID al identificador.
    console.error('[placetaid] respuesta sin identificador. Campos:', Object.keys(d || {}).join(','), '| datos:', Object.keys(u || {}).join(','))
    return fail('PlacetaID no ha devuelto un identificador de usuario.')
  }
  const dip = verified || readDip((n) => req.cookies.get(n)?.value, String(uid))

  // Si PlacetaID no trae el DIP, se lo pedimos al usuario (una sola vez).
  if (!dip) { const r = NextResponse.redirect(base + '/dip'); setPending(r, { uid, name }); r.cookies.delete('pid_state'); return r }

  const r = NextResponse.redirect(base + '/')
  const err = await startSession(r, { uid, name, dip, verify: !verified })
  if (err) return fail(err)
  r.cookies.delete('pid_state')
  return r
}
