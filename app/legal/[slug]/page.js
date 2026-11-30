import { notFound } from 'next/navigation'
import PubShell from '../../components/PubShell'
import { LegalBody } from '../../components/HelpBody'
import { LEGAL, findLegal } from '../../../lib/help'

export const generateStaticParams = () => LEGAL.map((l) => ({ slug: l.slug }))
export const generateMetadata = async ({ params }) => { const { slug } = await params; const l = findLegal(slug); return { title: (l ? l.title : 'Legal') + ' · Banca La Placeta' } }

export default async function Page({ params }) {
  const { slug } = await params
  const l = findLegal(slug); if (!l) notFound()
  return <PubShell back={{ href: '/ayuda', label: 'Centro de ayuda' }}><LegalBody l={l} /></PubShell>
}
