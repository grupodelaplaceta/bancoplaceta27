import { NextResponse } from 'next/server'
import { appBase, readSession, sameOrigin } from '../../../../lib/session'
import { upstream } from '../../../../lib/upstream'

export const dynamic = 'force-dynamic'

// Cierra la sesión en el banco (revoca el token) y borra la cookie.
async function out(req) {
  if (!sameOrigin(req)) return NextResponse.redirect(appBase(req) + '/', 303)
  const s = readSession((n) => req.cookies.get(n)?.value)
  if (s) await upstream('sessions', { method: 'DELETE', token: s.tok }).catch(() => {})
  const r = NextResponse.redirect(appBase(req) + '/', 303)
  r.cookies.delete('sess')
  return r
}
// Solo POST: un enlace o imagen de otra web no puede cerrar la sesión (DEVAI Art. 14-16). GET solo redirige.
export const POST = out
export const GET = (req) => NextResponse.redirect(appBase(req) + '/', 303)
