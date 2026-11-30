const base = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
]

module.exports = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/(.*)', headers: base },
      { source: '/api/(.*)', headers: [{ key: 'Cache-Control', value: 'no-store' }, { key: 'Content-Security-Policy', value: "default-src 'none'; frame-ancestors 'none'" }] },
      // La CSP de las páginas la pone middleware.js. offline.html es estática y necesita su propio botón.
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }, { key: 'Content-Type', value: 'application/javascript; charset=utf-8' }] },
    ]
  },
}
