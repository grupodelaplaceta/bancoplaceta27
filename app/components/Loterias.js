'use client'
import { useRef, useState } from 'react'
import { useRes, api, newKey80 } from '../../lib/client'
import { eur, fmtDate } from '../../lib/shape'
import { kindOf, KIND_LABEL } from '../../lib/kinds'
import { useApp, Skel, ErrorBox, Empty, Icon, Spinner, Modal } from './ui'

const ESTADO_D = { vendido: 'Participa', reembolsado: 'Reembolsado' }
const HEX = /^#[0-9a-f]{6}$/i
const imgOk = (u) => typeof u === 'string' && /^(data:image\/(png|jpeg|webp);base64,|https:\/\/)/.test(u)
/** Décimo: foto de fondo, organizador y patrocinadores, número y talón con la fecha de revelación de premios. */
function Decimo({ lot, b, onClick }) {
  const d = lot.diseno || {}
  const revelado = lot.revelados !== false
  const gana = revelado && !!b.premio, pierde = revelado && lot.estado === 'sorteada' && !b.premio && b.estado !== 'reembolsado'
  const cls = `dc${gana ? ' win' : ''}${pierde ? ' lose' : ''}${b.estado === 'reembolsado' ? ' refund' : ''}`
  const style = { ...(HEX.test(d.color1 || '') ? { '--c1': d.color1 } : {}), ...(HEX.test(d.color2 || '') ? { '--c2': d.color2 } : {}) }
  const pats = (d.patrocinadores || []).filter((p) => imgOk(p.logo)).slice(0, 6)
  const estado = b.estado === 'reembolsado' ? 'Reembolsado' : gana ? (b.premio.estado === 'pagado' ? 'Cobrado' : 'Premiado') : pierde ? 'Sin premio' : lot.estado === 'sorteada' ? 'Revelación' : 'Participa'
  const body = (
    <div className={cls} style={style} role="img" aria-label={`Décimo número ${b.numero} de ${lot.nombre}. Sorteo ${fmtDate(lot.sorteo)}${lot.revelacion ? `, premios el ${fmtDate(lot.revelacion)}` : ''}${gana ? '. Premiado' : ''}`}>
      <div className="dc-main">
        <div className="dc-top">
          <div className="dc-org">{imgOk(d.logo) && <img src={d.logo} alt="" />}<span>{lot.organiza}</span></div>
          <span className="dc-cod">{lot.codigo}</span>
        </div>
        <div className="dc-mid"><div><small>Décimo nº</small><div className="dc-num">{String(b.numero).padStart(5, '0')}</div></div>{imgOk(d.foto) && <img className="dc-foto" src={d.foto} alt="" loading="lazy" />}</div>
        <div>
          <div className="dc-lema">{d.lema || lot.nombre} · {eur(lot.precio)}</div>
          {pats.length > 0 && <div className="dc-pat"><em>Con</em>{pats.map((p, i) => <img key={i} src={p.logo} alt={p.nombre} title={p.nombre} loading="lazy" />)}</div>}
        </div>
      </div>
      <div className="dc-stub">
        <small>Sorteo</small><span className="dc-fecha">{fmtDate(lot.sorteo)}</span>
        <small>{estado}</small>
        {gana ? <b>{eur(b.premio.neto)}</b> : lot.revelacion && !revelado ? <span className="dc-rev">Premios el {fmtDate(lot.revelacion)}</span> : null}
      </div>
    </div>)
  return onClick ? <button type="button" className="dc-btn" onClick={onClick}>{body}</button> : body
}

/** Loterías de tu banco: comprar boletos con una cuenta personal tuya, ver tus números y cobrar premios. */
export default function Loterias() {
  const { accounts, iban, tick, can, toast, bumpAll } = useApp()
  const r = useRes('loterias', tick)
  const cobro = accounts.filter((a) => kindOf(a.raw) === 'personal')
  const [sel, setSel] = useState(null), [dest, setDest] = useState(''), [cant, setCant] = useState(1), [num, setNum] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState(null), [just, setJust] = useState(null)
  const key = useRef({})
  const items = r.data?.loterias || []
  const lot = sel && items.find((l) => l.id === sel)
  const abrir = (l) => { setError(null); setSel(l.id); setCant(1); setNum(''); key.current = {}; setDest(cobro.some((a) => a.iban === iban) ? iban : cobro[0]?.iban || '') }
  const enviar = async (body, ok) => {
    const sig = JSON.stringify(body)
    if (key.current.sig !== sig) key.current = { sig, k: newKey80() } // mismo envío → misma clave
    setBusy(true); setError(null)
    try { await api('loterias', { method: 'POST', body, idem: key.current.k }); key.current = {}; toast(ok); bumpAll(); r.reload() }
    catch (x) { setError(x) } finally { setBusy(false) }
  }
  const justificante = async (id) => { setError(null); try { const d = await api(`loterias?justificante=${id}`); setJust(d?.justificante || null) } catch (x) { setError(x) } }
  const comprar = (e) => { e.preventDefault(); enviar({ accion: 'comprar', loteria: lot.id, iban: dest, cantidad: Number(cant), ...(num ? { numero: Number(num) } : {}) }, 'Boletos comprados') }
  const sub = (l) => l.mis_boletos?.length ? `${l.mis_boletos.length} boleto${l.mis_boletos.length > 1 ? 's' : ''} tuyo${l.mis_boletos.length > 1 ? 's' : ''}` : l.impedimento || `Sorteo el ${fmtDate(l.sorteo)} · ${l.disponibles} disponibles`

  return (
    <section className="panel">
      <h2>Loterías</h2>
      <p className="muted">Solo mayores de 18 con la edad verificada. El premio paga un 21 % de ISLG, que se retiene automáticamente.</p>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !items.length && <Empty icon="gift" title="No hay loterías ahora mismo" text="Cuando se abra una venta aparecerá aquí." />}
      <ul className="rows">
        {items.map((l) => (
          <li key={l.id}>
            <button type="button" className="row" onClick={() => abrir(l)}>
              <span className="dot in"><Icon n="gift" size={18} /></span>
              <span className="row-m"><b>{l.nombre}</b><small>{l.estado === 'sorteada' ? 'Sorteada' : l.estado === 'cancelada' ? 'Cancelada' : sub(l)}</small></span>
              <strong className="amt">{eur(l.precio)}</strong>
            </button>
          </li>
        ))}
      </ul>

      {just && <Modal title={just.titulo} onClose={() => setJust(null)}><pre style={{ whiteSpace: 'pre-wrap', font: 'inherit' }}>{just.texto}</pre><p className="muted s">Nº {just.numero}</p></Modal>}
      {lot && (
        <Modal title={lot.nombre} onClose={() => setSel(null)}>
          {imgOk(lot.diseno?.foto) && <img className="dc-hero" src={lot.diseno.foto} alt="" />}
          <p><b>{eur(lot.precio)}</b> por boleto · {lot.organiza}</p>
          {lot.descripcion && <p style={{ whiteSpace: 'pre-wrap' }}>{lot.descripcion}</p>}
          <p className="muted s">Venta del {fmtDate(lot.desde)} al {fmtDate(lot.hasta)} · sorteo el {fmtDate(lot.sorteo)}{lot.revelacion && lot.revelacion !== lot.sorteo ? ` · premios el ${fmtDate(lot.revelacion)}` : ''}.</p>
          <table className="tbl"><thead><tr><th>Premio</th><th>Ganadores</th><th>Bruto</th><th>ISLG</th><th>Neto</th></tr></thead>
            <tbody>{lot.premios.map((p, i) => <tr key={i}><td>{p.nombre}</td><td>{p.ganadores}</td><td>{eur(p.premio_bruto)}</td><td>{eur(p.islg)}</td><td>{eur(p.premio_neto)}</td></tr>)}</tbody></table>
          {lot.mis_boletos?.length > 0 && <>
            <h3>Tus décimos</h3>
            <div className="dc-grid">{lot.mis_boletos.map((b) => <Decimo key={b.numero} lot={lot} b={b} onClick={b.premio?.estado === 'pagado' ? () => justificante(b.premio.id) : undefined} />)}</div>
            <ul className="rows">{lot.mis_boletos.map((b) => (
              <li key={b.numero}><div className="row"><span className="row-m"><b>Nº {b.numero}</b>
                <small>{b.estado === 'reembolsado' ? 'Reembolsado' : !b.premio ? (lot.estado === 'sorteada' ? 'Sin premio' : 'Participa') : b.premio.estado === 'pagado' ? `Premio cobrado: ${eur(b.premio.neto)}` : `Premio: ${eur(b.premio.neto)} (tras ISLG ${eur(b.premio.islg)})`}</small></span>
                {b.premio?.estado === 'pagado' && <button type="button" className="btn" onClick={() => justificante(b.premio.id)}>Justificante</button>}
                {b.premio?.estado === 'pendiente' && cobro.length > 0 && can('me:transfer') && <button type="button" className="btn primary" disabled={busy} onClick={() => enviar({ accion: 'cobrar', premio: b.premio.id, iban: dest }, 'Premio ingresado')}>Cobrar</button>}</div></li>))}</ul></>}
          {lot.estado === 'sorteada' && lot.semilla && <p className="muted s">Compromiso publicado: <span className="mono">{lot.compromiso}</span><br />Semilla: <span className="mono">{lot.semilla}</span>. Se puede recalcular: los boletos se ordenan por sha256(semilla:número) y se asignan a los premios en orden.</p>}
          {lot.estado === 'venta' && (lot.impedimento ? <p className="muted">{lot.impedimento}</p>
            : !can('me:transfer') ? <p className="muted">Tu acceso actual no permite comprar.</p>
            : !cobro.length ? <p className="muted">Necesitas una cuenta personal a tu nombre.</p> : (
              <form onSubmit={comprar}>
                <label>Pagar con<select value={dest} onChange={(e) => setDest(e.target.value)} required>
                  {cobro.map((a) => <option key={a.iban} value={a.iban}>{KIND_LABEL[kindOf(a.raw)]} · {a.iban}</option>)}</select></label>
                <label>Boletos<input type="number" min="1" max="10" value={cant} onChange={(e) => setCant(e.target.value)} required /></label>
                <label>Número (opcional, con un solo boleto)<input type="number" min="1" value={num} disabled={Number(cant) !== 1} onChange={(e) => setNum(e.target.value)} /></label>
                <p className="muted s">Total {eur(lot.precio * (Number(cant) || 0))}. Incluye IVA interno del 7 %.</p>
                <ErrorBox error={error} />
                <div className="sheet-f"><button className="btn primary" disabled={busy}>{busy ? <Spinner /> : 'Comprar'}</button></div>
              </form>))}
          {lot.estado !== 'venta' && <ErrorBox error={error} />}
        </Modal>
      )}
    </section>
  )
}
