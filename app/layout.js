import localFont from 'next/font/local'
import './globals.css'
import PwaRegister from './PwaRegister'
import './ui.css'
import { SITE_URL, SITE_NAME, SHORT_NAME, SITE_DESC } from '../lib/site'

// Fuentes incluidas en el proyecto (licencia OFL, ver app/fonts): sin llamadas a terceros ni al compilar ni al usar la app.
const display = localFont({ src: './fonts/sora-latin-wght-normal.woff2', weight: '100 800', variable: '--f-display', display: 'swap' })
const body = localFont({ src: './fonts/plus-jakarta-sans-latin-wght-normal.woff2', weight: '200 800', variable: '--f-body', display: 'swap' })

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME + ' · Cuentas, tarjetas y pagos en Pz', template: '%s · ' + SITE_NAME },
  description: SITE_DESC,
  applicationName: SHORT_NAME,
  keywords: ['Banco del Grupo de La Placeta', 'Banco de La Placeta', 'La Placeta', 'Placetas', 'Pz', 'PlacetaID', 'Placeta One', 'cuentas', 'tarjetas', 'transferencias', 'bonos', 'banca online'],
  authors: [{ name: 'Grupo de La Placeta' }], creator: 'Grupo de La Placeta', publisher: 'Grupo de La Placeta', category: 'finance',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  openGraph: { type: 'website', locale: 'es_ES', siteName: SITE_NAME, url: '/', title: SITE_NAME, description: SITE_DESC },
  twitter: { card: 'summary_large_image', title: SITE_NAME, description: SITE_DESC },
  appleWebApp: { capable: true, title: SHORT_NAME, statusBarStyle: 'default' },
  formatDetection: { telephone: false, email: false, address: false }, // que el móvil no convierta IBAN en enlaces
}
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#F7F6FB', colorScheme: 'light' }

// La CSP lleva un nonce por petición (middleware.js): las páginas se generan en cada visita.
export const dynamic = 'force-dynamic'

export default function Layout({ children }) {
  return (
    <html lang="es" className={display.variable + ' ' + body.variable} data-theme="light">
      <body className={body.className}>{children}<PwaRegister /></body>
    </html>
  )
}
