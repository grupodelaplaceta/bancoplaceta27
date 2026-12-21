'use client'
import { useState } from 'react'
import { useRes, api } from '../../lib/client'
import { eur, fmtDate } from '../../lib/shape'
import { useApp, Skel, ErrorBox, Empty, Spinner, Badge } from './ui'

const RECURSO = { pendiente: 'Recurso pendiente', confirmado: 'Recurso desestimado', estimado: 'Recurso estimado' }

/** Reembolsos de PostBecas que te reclaman: audiencia previa de diez días y recurso en treinta (suspende el cobro de la deuda). */
export default function Becas() {
  const { tick, toast, bumpAll } = useApp()
  const r = useRes('postbecas-recurso', tick)
  const [abierto, setAbierto] = useState(null), [texto, setTexto] = useState('')
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const d = r.data || {}
  const reembolsos = d.reembolsos || [], audiencias = d.audiencias || []
  const enviar = async (id) => {
    setBusy(true); setErr(null)
    try { await api('postbecas-recurso', { method: 'POST', body: { reembolso: id, texto } }); toast('Recurso presentado: se suspende el cobro de la deuda'); setAbierto(null); setTexto(''); bumpAll(); r.reload() } catch (e) { setErr(e) } finally { setBusy(false) }
  }
  return (
    <section className="stack">
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !reembolsos.length && !audiencias.length && <Empty title="Sin reclamaciones" text="No te han reclamado ningún reembolso de becas." />}
      {audiencias.length > 0 && (
        <div className="panel stack">
          <h3>Audiencia previa</h3>
          <p className="muted s">Te han comunicado un posible reembolso. Tienes diez días para alegar antes de que se ejecute.</p>
          {audiencias.map((a) => (
            <div key={a.id} className="row static"><span className="row-m"><b>{a.fondo} · {a.curso}</b><small>{a.detalle} · hasta {fmtDate(a.hasta)}</small></span><b>{eur(a.importe)}</b></div>))}
        </div>)}
      {reembolsos.map((x) => (
        <div key={x.id} className="panel stack">
          <h3>{x.motivo_nombre} <small className="muted">· {x.fondo} {x.curso}</small></h3>
          <p>{x.detalle}</p>
          <p className="muted s">Reclamado {eur(x.importe)} · cobrado al momento {eur(x.cobrado)}{Number(x.deuda) > 0 && ` · deuda ${eur(x.deuda)}, pendiente ${eur(x.deuda_pendiente)}`} · {fmtDate(x.fecha)}</p>
          {x.recurso_estado && <p><Badge>{RECURSO[x.recurso_estado] || x.recurso_estado}</Badge> <span className="muted s">{x.recurso_texto}</span></p>}
          {x.puede_recurrir && (abierto === x.id ? <>
            <label>Tu recurso<textarea rows={4} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Explica por qué no procede (mínimo 20 caracteres)" /></label>
            <ErrorBox error={err} />
            <button className="btn primary" disabled={busy || texto.trim().length < 20} onClick={() => enviar(x.id)}>{busy ? <Spinner /> : 'Presentar recurso'}</button>
          </> : <button className="btn" onClick={() => { setAbierto(x.id); setTexto(''); setErr(null) }}>Recurrir (plazo hasta {fmtDate(x.recurso_plazo_hasta)})</button>)}
        </div>))}
    </section>)
}
