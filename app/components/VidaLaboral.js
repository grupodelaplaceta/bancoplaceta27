'use client'
import { useState } from 'react'
import { useRes, api } from '../../lib/client'
import { eur, fmtDate } from '../../lib/shape'
import { kindOf } from '../../lib/kinds'
import { useApp, Skel, ErrorBox, Empty, Icon, Spinner, Badge, Modal } from './ui'

const FIN = { despido: 'Despido', fin_contrato: 'Fin de contrato', voluntaria: 'Baja voluntaria', mutuo_acuerdo: 'Mutuo acuerdo', otra: 'Otra' }
const BONO = { activo: 'En curso', suspendido: 'En pausa (tienes contrato)', agotado: 'Cobrado entero' }

/** Vida laboral de la persona (por su DIP): contratos que ha tenido, lo cotizado y el bono de desempleo. */
export default function VidaLaboral() {
  const { tick, can, toast, bumpAll, accounts, iban } = useApp()
  const [sel, setSel] = useState({}), [cta, setCta] = useState('')
  const r = useRes('vida-laboral', tick)
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const d = r.data || {}
  const contratos = d.contratos || [], bonos = d.bonos || [], der = d.derecho_bono
  const pedir = async () => {
    if (!window.confirm(`Pedirás un bono de desempleo de ${eur(der.total)}, que se cobra en cuotas de ${eur(der.cuota)} al mes. La primera se ingresa ahora. ¿Pedirlo?`)) return
    setBusy(true); setErr(null)
    try { await api('desempleo', { method: 'POST', body: {} }); toast('Bono de desempleo solicitado'); bumpAll(); r.reload() } catch (e) { setErr(e) } finally { setBusy(false) }
  }
  const [ver, setVer] = useState(null)
  const verContrato = async (id) => { setErr(null); try { const j = await api(`contratos-laborales/${id}`); setVer(j.versiones || []) } catch (e) { setErr(e) } }
  const pend = d.pendientes || []
  const personales = (accounts || []).filter((a) => kindOf(a.raw) === 'personal')
  const marcados = pend.filter((p) => sel[p.id])
  const totalSel = marcados.reduce((t, p) => t + Number(p.importe || 0), 0)
  const abonar = async () => {
    const cuenta = cta || (personales.find((a) => a.iban === iban) || personales[0] || {}).iban
    if (!marcados.length || !cuenta) return
    if (!window.confirm(`Abonarás ${eur(totalSel)} de cotización de ${marcados.length} periodo(s) desde ${cuenta}. ¿Continuar?`)) return
    setBusy(true); setErr(null)
    try { await api('cotizacion/abonar', { method: 'POST', body: { iban: cuenta, ids: marcados.map((p) => p.id) } }); toast('Cotización abonada'); setSel({}); bumpAll(); r.reload() } catch (e) { setErr(e) } finally { setBusy(false) }
  }
  return (
    <section className="stack">
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && <>
        <div className="panel stack">
          <h3>Lo que has cotizado</h3>
          <p>Como trabajador/a: <b>{eur(d.cotizado_trabajador || 0)}</b> · Tus empresas por ti: <b>{eur(d.cotizado_empresa || 0)}</b></p>
          <p className="muted s">Se registra con tu DIP cada vez que se paga una nómina.</p>
        </div>
        {pend.length > 0 && (
          <div className="panel stack">
            <h3>Periodos sin cotizar</h3>
            <p className="muted s">Estos meses no cotizaron (nóminas retrasadas o trabajo fuera de Placeta One). Si quieres, puedes abonar tú la cotización de cada uno: pasan a contar como cotizados. Es voluntario.</p>
            {pend.map((p) => (
              <label key={p.id} className="row static">
                <input type="checkbox" checked={!!sel[p.id]} onChange={(e) => setSel({ ...sel, [p.id]: e.target.checked })} />
                <span className="row-m"><b>{p.periodo.slice(0, 7)}</b><small>{p.empresa || 'Nómina retrasada'} · cotización {eur(p.importe)}</small></span>
              </label>))}
            <ErrorBox error={err} />
            {can('me:transfer') && <>
              {personales.length > 1 && <label>Pagar desde<select value={cta} onChange={(e) => setCta(e.target.value)}>{personales.map((a) => <option key={a.iban} value={a.iban}>{a.name || a.iban}</option>)}</select></label>}
              <button className="btn primary" disabled={busy || !marcados.length} onClick={abonar}>{busy ? <Spinner /> : `Abonar ${marcados.length ? eur(totalSel) : ''}`}</button>
            </>}
          </div>)}
        {der?.derecho && (
          <div className="panel stack">
            <h3>Bono de desempleo</h3>
            <p>Tienes derecho a <b>{eur(der.total)}</b>, la parte proporcional de lo que cotizaste en tu último contrato. Se cobra en cuotas de {eur(der.cuota)} al mes hasta agotarlo. Puedes pedirlo hasta el {fmtDate(der.plazo_hasta)}.</p>
            <ErrorBox error={err} />
            {can('me:transfer') && <button className="btn primary" disabled={busy} onClick={pedir}>{busy ? <Spinner /> : <><Icon n="gift" size={18} />Pedir el bono</>}</button>}
          </div>)}
        {bonos.map((b) => (
          <div key={b.id} className="panel stack">
            <h3>Tu bono de desempleo <Badge>{BONO[b.estado] || b.estado}</Badge></h3>
            <p>Cobrado {eur(b.pagado)} de {eur(b.total)} · cuota {eur(b.cuota)} al mes{b.estado === 'activo' && <> · próximo pago el {fmtDate(b.proximo_pago)}</>}</p>
          </div>))}
        <div className="panel stack">
          <h3>Tus contratos</h3>
          {!contratos.length && <Empty icon="users" title="Sin contratos todavía" text="Cuando una empresa te dé de alta con tu DIP, aparecerá aquí." />}
          {contratos.map((c) => (
            <div key={c.id || c.contrato} className="row static">
              <span className="row-m"><b>{c.empresa}</b>{c.externo && <> <Badge>Fuera del sistema</Badge></>}
                <small>{fmtDate(c.inicio)} → {c.fin ? fmtDate(c.fin) : 'vigente'}{c.fin && ` · ${FIN[c.tipo_fin] || 'Otra'}`} · {c.nominas} nóminas · cotizado {eur(c.cotizado_trabajador)}{c.periodos_pendientes > 0 && ` · ${c.periodos_pendientes} sin cotizar`}</small></span>
              {c.contrato && <button type="button" className="btn" onClick={() => verContrato(c.contrato)}>Ver contrato</button>}
            </div>))}
        </div>
      </>}
      {ver && (
        <Modal title="Contrato de trabajo" onClose={() => setVer(null)}>
          {!ver.length && <p className="muted">Este contrato no tiene documento todavía.</p>}
          {ver.map((v, i) => (
            <details key={v.version} open={i === 0}><summary>Versión {v.version} · {fmtDate(v.emision)} · {v.motivo}</summary>
              <pre className="mono s" style={{ whiteSpace: 'pre-wrap' }}>{v.texto}</pre><p className="muted s">Huella: {v.huella}</p></details>))}
        </Modal>)}
    </section>
  )
}
