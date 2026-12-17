export default function manifest() {
  return {
    id: '/',
    name: 'Banco del Grupo de La Placeta',
    short_name: 'Banco La Placeta',
    description: 'Cuentas, tarjetas, transferencias, bonos y pagos en Pz con tu PlacetaID.',
    lang: 'es',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F6F4FD',
    theme_color: '#4B0096',
    categories: ['finance'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Transferir', url: '/#/transferencias', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Movimientos', url: '/#/movimientos', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Tarjetas', url: '/#/tarjetas', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  }
}
