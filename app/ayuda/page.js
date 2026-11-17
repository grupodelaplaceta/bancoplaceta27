import PubShell from '../components/PubShell'
import { Icon } from '../components/ui'
import { ARTICLES, CATEGORIES, LEGAL } from '../../lib/help'

export const metadata = { title: 'Ayuda · Banca La Placeta', description: 'Guías paso a paso: contratar, solicitar bonos y ayudas, tarjetas, NFC y más.' }

export default function Page() {
  return (
    <PubShell>
      <h1>Centro de ayuda</h1>
      <p className="lead">Guías paso a paso para todo lo que puedes hacer en La Placeta.</p>
      {CATEGORIES.map((c) => (
        <section key={c.id} style={{ marginTop: 24 }}>
          <h2 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon n={c.icon} size={20} />{c.title}</h2>
          <ul className="hgrid">{ARTICLES.filter((a) => a.cat === c.id).map((a) => <li key={a.slug}><a className="hcard" href={'/ayuda/' + a.slug}><span className="hicon sm"><Icon n={a.icon} size={20} /></span><b>{a.title}</b><small>{a.summary}</small></a></li>)}</ul>
        </section>
      ))}
      <h2 style={{ marginTop: 32 }}>Textos legales</h2>
      <ul className="hgrid">{LEGAL.map((l) => <li key={l.slug}><a className="hcard" href={'/legal/' + l.slug}><span className="hicon sm"><Icon n="scale" size={20} /></span><b>{l.title}</b><small>{l.summary}</small></a></li>)}</ul>
    </PubShell>
  )
}
