// Piezas de presentación del centro de ayuda. Sin estado: valen en servidor (páginas públicas) y en cliente (la app).
import { ERROR_CODES } from '../../lib/errors'
import { Icon } from './ui'

export function Steps({ steps }) {
  return (
    <ol className="hsteps">
      {steps.map((s, i) => (
        <li key={i} style={{ '--i': i }} className={s.img ? 'has-shot' : ''}>
          <span className="hs-n" aria-hidden="true">{i + 1}</span>
          <div className="hs-b">
            <b>{s.t}</b>
            <p>{s.d}</p>
            {s.img && <figure className="hs-shot"><img src={s.img} width="390" height="780" loading="lazy" decoding="async" alt={'Captura del paso ' + (i + 1) + ': ' + s.t + '. Lo que tienes que pulsar está señalado en amarillo.'} /></figure>}
          </div>
        </li>
      ))}
    </ol>
  )
}

export function ErrorTable() {
  return (
    <div className="etable" role="table" aria-label="Códigos de error">
      {ERROR_CODES.map((e) => (
        <div className="erow" role="row" key={e.code} id={e.code}>
          <code role="cell">{e.code}</code>
          <div role="cell"><b>{e.title}</b><p>{e.hint}</p></div>
        </div>
      ))}
    </div>
  )
}

export function ArticleBody({ a, onLink, actions }) {
  return (
    <article className="harticle">
      <header>
        <span className="hicon"><Icon n={a.icon} size={26} /></span>
        <h1>{a.title}</h1>
        <p className="lead">{a.summary}</p>
      </header>
      {a.special === 'errors' ? <ErrorTable /> : <Steps steps={a.steps} />}
      {a.tips?.length > 0 && <div className="htips"><b><Icon n="spark" size={16} />Bueno saber</b><ul>{a.tips.map((t) => <li key={t}>{t}</li>)}</ul></div>}
      {actions}
    </article>
  )
}

export function LegalBody({ l }) {
  return (
    <article className="harticle legal">
      <header><span className="hicon"><Icon n="scale" size={26} /></span><h1>{l.title}</h1><p className="lead">{l.summary}</p></header>
      <p className="legal-note"><Icon n="alert" size={16} />{l.note}</p>
      {l.sections.map((s) => <section key={s.h}><h2>{s.h}</h2><p>{s.p}</p></section>)}
    </article>
  )
}
