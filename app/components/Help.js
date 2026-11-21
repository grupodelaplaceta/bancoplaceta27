'use client'
import { useState } from 'react'
import { useApp, Icon, Empty } from './ui'
import { ARTICLES, CATEGORIES, LEGAL, findArticle, searchHelp } from '../../lib/help'
import { ArticleBody } from './HelpBody'

/** Centro de ayuda dentro de la app. Las rutas son #/ayuda y #/ayuda/<artículo>. */
export default function Help() {
  const { sub, go, openAlta, openTransfer, can, ops, isApp } = useApp()
  const [q, setQ] = useState(''), [cat, setCat] = useState('')
  const art = sub && findArticle(sub) && (isApp || !findArticle(sub).appOnly) ? findArticle(sub) : null

  const run = (c) => {
    if (c.run === 'alta-cuenta') return openAlta('cuenta')
    if (c.run === 'alta-tarjeta') return openAlta('tarjeta')
    if (c.run === 'alta-prestamo') return openAlta('prestamo')
    if (c.run === 'transfer') return openTransfer()
    if (c.view) go(c.view, { tab: c.tab })
  }
  const allowed = (c) => !(c.view === 'nfc') || (isApp && ops.some((o) => o.id === 'cargo_crear'))

  if (art) {
    const acts = (art.cta || []).filter(allowed)
    return (
      <section className="panel help">
        <button className="link back" onClick={() => go('help')}><Icon n="chevright" size={14} className="flip" /> Ayuda</button>
        <ArticleBody a={art} actions={
          <div className="hactions">
            {acts.map((c, i) => <button key={c.label} className={'btn' + (i === 0 ? ' primary' : '')} onClick={() => run(c)}>{c.label}</button>)}
          </div>} />
        {art.related?.length > 0 && (
          <div className="hrel"><h3>Te puede interesar</h3>
            <ul className="rows">{art.related.map((s) => { const r = findArticle(s) || LEGAL.find((l) => l.slug === s); if (!r || (r.appOnly && !isApp)) return null; const legal = !r.steps && !r.special; return <li key={s}>{legal ? <a className="row" href={'/legal/' + s} target="_blank" rel="noreferrer"><span className="dot in"><Icon n="scale" size={18} /></span><span className="row-m"><b>{r.title}</b><small>{r.summary}</small></span></a> : <button className="row" onClick={() => go('help', { sub: s })}><span className="dot in"><Icon n={r.icon} size={18} /></span><span className="row-m"><b>{r.title}</b><small>{r.summary}</small></span></button>}</li> })}</ul>
          </div>)}
      </section>
    )
  }

  const hits = searchHelp(q, isApp).filter((a) => !cat || a.cat === cat)
  return (
    <section className="panel help">
      <div className="help-h">
        <h2>¿En qué te ayudamos?</h2>
        <label className="hsearch"><Icon n="search" size={18} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={isApp ? 'Busca: bono, tarjeta, NFC, error…' : 'Busca: bono, tarjeta, deuda, error…'} aria-label="Buscar en la ayuda" /></label>
      </div>
      <div className="hcats" role="tablist" aria-label="Categorías">
        <button className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>Todo</button>
        {CATEGORIES.map((c) => <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}><Icon n={c.icon} size={14} />{c.title}</button>)}
      </div>
      {hits.length === 0 ? <Empty icon="search" title="Sin resultados" text="Prueba con otra palabra, como «tarjeta» o «bono»." /> : (
        <ul className="hgrid">
          {hits.map((a) => (
            <li key={a.slug}><button className="hcard" onClick={() => go('help', { sub: a.slug })}>
              <span className="hicon sm"><Icon n={a.icon} size={20} /></span>
              <b>{a.title}</b><small>{a.summary}</small>
            </button></li>))}
        </ul>)}
      <h3 className="mt">Textos legales</h3>
      <ul className="rows">
        {LEGAL.map((l) => <li key={l.slug}><a className="row" href={'/legal/' + l.slug} target="_blank" rel="noreferrer"><span className="dot in"><Icon n="scale" size={18} /></span><span className="row-m"><b>{l.title}</b><small>{l.summary}</small></span></a></li>)}
      </ul>
    </section>
  )
}
