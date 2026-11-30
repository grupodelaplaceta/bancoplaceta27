import { notFound } from 'next/navigation'
import PubShell from '../../components/PubShell'
import { ArticleBody } from '../../components/HelpBody'
import { ARTICLES, findArticle } from '../../../lib/help'

export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }))
export const generateMetadata = async ({ params }) => { const { slug } = await params; const a = findArticle(slug); return { title: (a ? a.title : 'Ayuda') + ' · Banca La Placeta' } }

export default async function Page({ params }) {
  const { slug } = await params
  const a = findArticle(slug); if (!a) notFound()
  return (
    <PubShell back={{ href: '/ayuda', label: 'Centro de ayuda' }}>
      <ArticleBody a={a} actions={<div className="hactions"><a className="btn primary" href="/api/auth/login">Entrar en Banca online</a></div>} />
    </PubShell>
  )
}
