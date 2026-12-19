'use client'
import { useState } from 'react'
import { useRes, api } from '../../lib/client'
import { eur, fmtDate } from '../../lib/shape'
import { useApp, Skel, ErrorBox, Empty, Icon, Spinner, Badge } from './ui'

const FIN = { despido: 'Despido', fin_contrato: 'Fin de contrato', voluntaria: 'Baja voluntaria', mutuo_acuerdo: 'Mutuo acuerdo', otra: 'Otra' }
const BONO = { activo: 'En curso', suspendido: 'En pausa (tienes contrato)', agotado: 'Cobrado entero' }

/** Vida laboral de la persona (por su DIP): contratos que ha tenido, lo cotizado y el bono de desempleo. */
export default function VidaLaboral() {
  const { tick, can, toast, bumpAll } = useApp()
  const r = useRes('vida-laboral', tick)
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const d = r.data || {}
  const contratos = d.contratos || [], bonos = d.bonos || [], der = d.derecho_bono
  const pedir = async () => {
    if (!window.confirm(`Pedirás un bono de desempleo de ${eur(der.total)}, que se cobra en cuotas de ${eur(der.cuota)} al mes. La primera se ingresa ahora. ¿Pedirlo?`)) return
    setBusy(true); setErr(null)
    try { await api('desempleo', { method: 'POST', body: {} }); toast('Bono de desempleo solicitado'); bumpAll(); r.reload() } catch (e) { setErr(e) } finally { setBusy(false) }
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
            <div key={c.contrato} className="row static">
              <span className="row-m"><b>{c.empresa}</b>
                <small>{fmtDate(c.inicio)} → {c.fin ? fmtDate(c.fin) : 'vigente'}{c.fin && ` · ${FIN[c.tipo_fin] || 'Otra'}`} · {c.nominas} nóminas · cotizado {eur(c.cotizado_trabajador)}</small></span>
            </div>))}
        </div>
      </>}
    </section>
  )
}
