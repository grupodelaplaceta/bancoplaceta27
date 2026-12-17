import { notFound } from 'next/navigation'
import PubShell from '../../components/PubShell'
import { ArticleBody } from '../../components/HelpBody'
import { ARTICLES, findArticle } from '../../../lib/help'
import JsonLd from '../../components/JsonLd'
import { SITE_NAME, abs } from '../../../lib/site'

export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }))
export const generateMetadata = async ({ params }) => {
  const { slug } = await params; const a = findArticle(slug)
  if (!a) return { title: 'Ayuda', robots: { index: false } }
  return { title: a.title, description: a.summary, alternates: { canonical: '/ayuda/' + slug }, openGraph: { type: 'article', url: '/ayuda/' + slug, title: a.title + ' · Banco del Grupo de La Placeta', description: a.summary } }
}

export default async function Page({ params }) {
  const { slug } = await params
  const a = findArticle(slug); if (!a) notFound()
  return (
    <PubShell back={{ href: '/ayuda', label: 'Centro de ayuda' }}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: abs('/') },
          { '@type': 'ListItem', position: 2, name: 'Centro de ayuda', item: abs('/ayuda') },
          { '@type': 'ListItem', position: 3, name: a.title, item: abs('/ayuda/' + a.slug) }] },
        { '@type': 'HowTo', name: a.title, description: a.summary, inLanguage: 'es',
          step: (a.steps || []).map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.t, text: s.d })) },
      ] }} />
      <ArticleBody a={a} actions={<div className="hactions"><a className="btn primary" href="/api/auth/login">Entrar en el banco online</a></div>} />
    </PubShell>
  )
}
