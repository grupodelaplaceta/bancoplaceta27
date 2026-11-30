import localFont from 'next/font/local'
import './globals.css'
import PwaRegister from './PwaRegister'
import './ui.css'

// Fuentes incluidas en el proyecto (licencia OFL, ver app/fonts): sin llamadas a terceros ni al compilar ni al usar la app.
const display = localFont({ src: './fonts/sora-latin-wght-normal.woff2', weight: '100 800', variable: '--f-display', display: 'swap' })
const body = localFont({ src: './fonts/plus-jakarta-sans-latin-wght-normal.woff2', weight: '200 800', variable: '--f-body', display: 'swap' })

export const metadata = {
  title: 'Banca La Placeta', description: 'Cuentas, tarjetas, recibos y transferencias de La Placeta',
  applicationName: 'La Placeta',
  appleWebApp: { capable: true, title: 'La Placeta', statusBarStyle: 'default' },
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
