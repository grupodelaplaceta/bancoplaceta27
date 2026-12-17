import { notFound } from 'next/navigation'
import PubShell from '../../components/PubShell'
import { LegalBody } from '../../components/HelpBody'
import { LEGAL, findLegal } from '../../../lib/help'

export const generateStaticParams = () => LEGAL.map((l) => ({ slug: l.slug }))
export const generateMetadata = async ({ params }) => {
  const { slug } = await params; const l = findLegal(slug)
  if (!l) return { title: 'Legal', robots: { index: false } }
  return { title: l.title, description: l.summary, alternates: { canonical: '/legal/' + slug }, openGraph: { url: '/legal/' + slug, title: l.title + ' · Banco del Grupo de La Placeta', description: l.summary } }
}

export default async function Page({ params }) {
  const { slug } = await params
  const l = findLegal(slug); if (!l) notFound()
  return <PubShell current="legal" back={{ href: '/ayuda', label: 'Centro de ayuda' }}><LegalBody l={l} /></PubShell>
}
