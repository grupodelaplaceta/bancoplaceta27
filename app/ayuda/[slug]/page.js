import { notFound } from 'next/navigation'
import PubShell from '../../components/PubShell'
import { ArticleBody } from '../../components/HelpBody'
import { ARTICLES, findArticle } from '../../../lib/help'

export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }))
export const generateMetadata = ({ params }) => { const a = findArticle(params.slug); return { title: (a ? a.title : 'Ayuda') + ' · Banca La Placeta' } }

export default function Page({ params }) {
  const a = findArticle(params.slug); if (!a) notFound()
  return (
    <PubShell back={{ href: '/ayuda', label: 'Centro de ayuda' }}>
      <ArticleBody a={a} actions={<div className="hactions"><a className="btn primary" href="/api/auth/login">Entrar en Banca online</a></div>} />
    </PubShell>
  )
}
