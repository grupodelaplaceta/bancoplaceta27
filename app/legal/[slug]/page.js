import { notFound } from 'next/navigation'
import PubShell from '../../components/PubShell'
import { LegalBody } from '../../components/HelpBody'
import { LEGAL, findLegal } from '../../../lib/help'

export const generateStaticParams = () => LEGAL.map((l) => ({ slug: l.slug }))
export const generateMetadata = ({ params }) => { const l = findLegal(params.slug); return { title: (l ? l.title : 'Legal') + ' · Banca La Placeta' } }

export default function Page({ params }) {
  const l = findLegal(params.slug); if (!l) notFound()
  return <PubShell back={{ href: '/ayuda', label: 'Centro de ayuda' }}><LegalBody l={l} /></PubShell>
}
