'use client'
import { useState } from 'react'
import { useRes, api } from '../../lib/client'
import { list, fmtDateTime, pick, download } from '../../lib/shape'
import { buildAuth } from '../../lib/contract'
import Consent from './Consent'
import { useApp, Skel, ErrorBox, Empty, Icon, Spinner, KV, Modal } from './ui'

export default function Security() {
  const { info, tick, bump, toast, can, name } = useApp()
  const r = useRes('sessions', tick)
  const items = list(r.data, 'sesiones').filter((s) => !s.revocada)
  const [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [exp, setExp] = useState(false)
  const closeOthers = async () => {
    setBusy(true)
    try { const d = await api('sessions', { method: 'DELETE' }); toast(`Sesiones cerradas: ${d?.cerradas ?? 0}`); setSure(false); bump() } catch (e) { toast(e.message) } finally { setBusy(false) }
  }
  const PERM = { 'me:read': 'Consultar', 'me:transfer': 'Mover dinero', 'me:contratar': 'Contratar', 'me:seguridad': 'Seguridad', 'me:disputas': 'Reclamar deudas' }
  return (
    <div className="stack">
      {exp && <ExportModal onClose={() => setExp(false)} />}
      <section className="panel">
        <div className="sec-h"><h2>Tu acceso</h2></div>
        <KV rows={[['Cliente', name], ...(info?.banco ? [['Entidad', `${info.banco.nombre || ''} ${info.banco.codigo ? '(' + info.banco.codigo + ')' : ''}`.trim()]] : []), ['Permisos de esta sesión', (info?.permisos || []).map((p) => PERM[p] || p).join(', ') || '—']]} />
        <p className="muted s">Por seguridad tu sesión bancaria dura pocos minutos y se renueva sola al volver a entrar con PlacetaID.</p>
      </section>
      <section className="panel">
        <div className="sec-h"><h2>Mis datos</h2></div>
        <p className="muted">Descarga una copia de los datos que la entidad guarda sobre ti (derecho de acceso y portabilidad), en formato JSON.</p>
        <div className="sheet-f" style={{ justifyContent: 'flex-start' }}><button className="btn" onClick={() => setExp(true)}><Icon n="download" size={18} />Descargar mis datos</button></div>
      </section>
      <section className="panel">
        <div className="sec-h"><h2>Sesiones abiertas</h2></div>
        <ErrorBox error={r.error} onRetry={r.reload} />
        {r.loading && !r.data && <Skel n={3} />}
        {r.data && !items.length && <Empty icon="lock" title="Solo esta sesión" text="No hay otras sesiones abiertas." />}
        <ul className="rows">
          {items.map((s, i) => (
            <li key={s.id || i}><div className="row static"><span className="dot in"><Icon n="lock" size={18} /></span>
              <span className="row-m"><b>{pick(s, ['cliente', 'dispositivo', 'origen'], 'Sesión ' + (i + 1))}</b><small>{[s.creada && 'desde ' + fmtDateTime(s.creada), s.expira && 'caduca ' + fmtDateTime(s.expira)].filter(Boolean).join(' · ') || ' '}</small></span></div></li>
          ))}
        </ul>
        {can('me:seguridad') && items.length > 1 && (
          <div className="sheet-f" style={{ justifyContent: 'flex-start' }}>
            {sure ? <><button className="btn" onClick={() => setSure(false)}>No</button><button className="btn primary" onClick={closeOthers} disabled={busy}>{busy ? <Spinner /> : 'Sí, cerrar las demás'}</button></>
              : <button className="btn" onClick={() => setSure(true)}>Cerrar todas las demás sesiones</button>}
          </div>
        )}
      </section>
    </div>
  )
}

function ExportModal({ onClose }) {
  const { name, info, toast } = useApp()
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const go = async (proof) => {
    setBusy(true); setErr(null)
    try {
      const d = await api('exportar')
      download(`mis-datos-placeta-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(d, null, 2), 'application/json;charset=utf-8')
      proof.save(); toast('Datos descargados'); onClose()
    } catch (e) { setErr(e); setBusy(false) }
  }
  return (
    <Modal title="Descargar mis datos" onClose={onClose} wide>
      <Consent busy={busy} error={err} cta="Firmar y descargar" onAccept={go} onBack={onClose} maxH="30vh" contract={buildAuth({ kind: 'datos', bank: info?.banco, client: name, rows: [['Solicitante', name], ['Formato', 'JSON']] })} />
    </Modal>
  )
}
