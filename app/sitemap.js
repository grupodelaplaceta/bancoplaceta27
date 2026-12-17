import { ARTICLES, LEGAL } from '../lib/help'
import { abs } from '../lib/site'

export default function sitemap() {
  const now = new Date()
  return [
    { url: abs('/'), lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: abs('/ayuda'), lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    ...ARTICLES.map((a) => ({ url: abs('/ayuda/' + a.slug), lastModified: now, changeFrequency: 'monthly', priority: 0.6 })),
    ...LEGAL.map((l) => ({ url: abs('/legal/' + l.slug), lastModified: now, changeFrequency: 'yearly', priority: 0.3 })),
  ]
}
