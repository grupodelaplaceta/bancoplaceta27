// Política de contenido con un nonce distinto en cada petición: ningún script inyectado puede ejecutarse.
import { NextResponse } from 'next/server'

export function middleware(req) {
  if (process.env.NODE_ENV !== 'production') return NextResponse.next()
  const nonce = btoa(crypto.randomUUID())
  const csp = [
    "default-src 'self'", `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`, "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:", "media-src 'self' https:", "font-src 'self'", "connect-src 'self'", "manifest-src 'self'", "worker-src 'self'",
    "object-src 'none'", "frame-src 'none'", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self' https://placetaid-web-plan2027.vercel.app", 'upgrade-insecure-requests',
  ].join('; ')
  const headers = new Headers(req.headers)
  headers.set('x-nonce', nonce); headers.set('content-security-policy', csp)
  const res = NextResponse.next({ request: { headers } })
  res.headers.set('content-security-policy', csp)
  return res
}
export const config = { matcher: ['/((?!api/|_next/static|_next/image|icons/|sw.js|offline.html|.*\\.png$).*)'] }
