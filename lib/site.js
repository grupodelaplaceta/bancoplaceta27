// Datos públicos del sitio para el SEO (metadatos, sitemap, robots y datos estructurados).
export const SITE_URL = (process.env.APP_URL || 'https://banco.laplaceta.org').replace(/\/+$/, '')
export const SITE_NAME = 'Banco del Grupo de La Placeta'
export const SHORT_NAME = 'Banco de La Placeta'
export const SITE_DESC = 'Cuentas, tarjetas, transferencias, bonos y pagos en Pz (Placetas) con tu PlacetaID. El banco del Grupo de La Placeta, en el ordenador y en el móvil.'
export const abs = (path = '/') => SITE_URL + (path.startsWith('/') ? path : '/' + path)
