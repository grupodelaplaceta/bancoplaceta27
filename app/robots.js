import { SITE_URL } from '../lib/site'

// Se indexa lo público (portada, ayuda y textos legales). La banca, la API y el acceso quedan fuera.
export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: ['/', '/ayuda', '/legal'], disallow: ['/api/', '/placetaid', '/dip', '/bp'] }],
    sitemap: SITE_URL + '/sitemap.xml',
    host: SITE_URL,
  }
}
