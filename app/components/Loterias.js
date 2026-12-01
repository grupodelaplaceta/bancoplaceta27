'use client'
import { useRef, useState } from 'react'
import { useRes, api, newKey80 } from '../../lib/client'
import { eur, fmtDate } from '../../lib/shape'
import { kindOf, KIND_LABEL } from '../../lib/kinds'
import { useApp, Skel, ErrorBox, Empty, Icon, Spinner, Modal } from './ui'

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
          <p><b>{eur(lot.precio)}</b> por boleto · {lot.organiza}</p>
          {lot.descripcion && <p style={{ whiteSpace: 'pre-wrap' }}>{lot.descripcion}</p>}
          <p className="muted s">Venta del {fmtDate(lot.desde)} al {fmtDate(lot.hasta)} · sorteo el {fmtDate(lot.sorteo)}.</p>
          <table className="tbl"><thead><tr><th>Premio</th><th>Ganadores</th><th>Bruto</th><th>ISLG</th><th>Neto</th></tr></thead>
            <tbody>{lot.premios.map((p, i) => <tr key={i}><td>{p.nombre}</td><td>{p.ganadores}</td><td>{eur(p.premio_bruto)}</td><td>{eur(p.islg)}</td><td>{eur(p.premio_neto)}</td></tr>)}</tbody></table>
          {lot.mis_boletos?.length > 0 && <>
            <h3>Tus boletos</h3>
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
