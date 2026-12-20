'use client'
import CotAnterior, { cotVacia, cotEnviar } from './CotAnterior'
import { useState } from 'react'
import { useRes, api } from '../../lib/client'
import { eur, fmtDate } from '../../lib/shape'
import { kindOf } from '../../lib/kinds'
import { useApp, Skel, ErrorBox, Empty, Icon, Spinner, Modal, Badge } from './ui'

const MES = (p) => (p ? new Date(p + '-01T12:00:00').toLocaleDateString('es-ES', { month: 'long' }) : 'este mes')
const hoy = () => new Date().toLocaleDateString('sv-SE')

/** Cuenta de empresa activa: su plantilla. Cualquier cuenta: las nóminas que he cobrado. */
export default function Payroll({ cuenta } = {}) {
  const { accounts, iban: elegida, tick, can, toast, bumpAll } = useApp()
  // Con `cuenta` se gestiona la plantilla de una entidad por cargo, aunque no sea una cuenta propia.
  const iban = cuenta || elegida
  const cur = accounts.find((a) => a.iban === iban)
  const empresa = !!cuenta || kindOf(cur?.raw) === 'empresa'
  const r = useRes('nominas', tick)
  const [modal, setModal] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(null)
  const contratos = (r.data?.contratos || []).filter((c) => c.empresa_iban === iban)
  const gestiona = (r.data?.empresas || []).some((e) => e.iban === iban) && can('me:transfer')
  const mias = r.data?.mis_nominas || []
  const abrir = (m) => { setError(null); setModal(m) }
  const enviar = async (body, ok) => {
    setBusy(true); setError(null)
    try { await api('nominas', { method: 'POST', body }); setModal(null); toast(ok) }
    catch (e) { setError(e) }
    finally { setBusy(false); bumpAll(); r.reload() }
  }
  const verContrato = async (id) => {
    setError(null)
    try { const j = await api(`contratos-laborales/${id}`); setModal({ t: 'contrato', versiones: j.versiones || [] }) } catch (e) { setError(e) }
  }
  const set = (k) => (e) => setModal((m) => ({ ...m, [k]: e.target.value }))

  return (
    <>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && empresa && (
        <section className="panel">
          <h3>Mis trabajadores</h3>
          <p className="muted s">Salario mínimo: {eur(r.data.smi)} al mes. Cada nómina se paga sola en su día. Se retienen cotizaciones e IRP desde el {fmtDate(r.data.retenciones_desde)}.</p>
          {!gestiona && <p className="muted">Solo el titular o cotitular de la cuenta puede gestionar la plantilla.</p>}
          {gestiona && <div className="sheet-f" style={{ justifyContent: 'flex-start' }}>
            <button className="btn primary" onClick={() => abrir({ t: 'alta', trabajador_iban: '', trabajador_dip: '', bruto: '', inicio: hoy(), dia: '5' })}><Icon n="plus" size={18} />Dar de alta</button>
            <button className="btn" onClick={() => abrir({ t: 'externo', trabajador_dip: '', inicio: '', fin: '', sueldo: '', tipo_fin: 'otra', notas: '', cotizado: false, cot: cotVacia() })}>Periodo anterior fuera del sistema</button>
          </div>}
          {gestiona && !contratos.length && <Empty icon="users" title="Sin trabajadores" text="Da de alta a la primera persona con el IBAN de su cuenta personal." />}
          <ul className="rows">
            {contratos.map((c) => (
              <li key={c.id}>
                <button type="button" className="row" onClick={() => abrir({ t: 'ficha', id: c.id, bruto: String(c.bruto), dia: String(c.dia_pago), motivo: '' })}>
                  <span className="dot in"><Icon n="users" size={18} /></span>
                  <span className="row-m"><b>{c.trabajador}</b><small>{c.estado !== 'active' ? 'Baja' : c.aviso ? c.aviso : `Nómina de ${MES(c.periodo_proximo)} · se paga el ${fmtDate(c.proximo_pago)}`}</small></span>
                  <strong className="amt sens">{eur(c.bruto)}</strong>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {r.data && !cuenta && (!empresa || mias.length > 0) && (
        <section className="panel">
          <h3>Mis nóminas</h3>
          {!mias.length && <Empty icon="receipt" title="Todavía no has cobrado nóminas" text="Cuando una empresa te pague, aparecerán aquí." />}
          <ul className="rows">
            {mias.map((n, i) => (
              <li key={i} className="row static">
                <span className="dot in"><Icon n="receipt" size={18} /></span>
                <span className="row-m"><b>{n.empresa}{n.tipo === 'extra' && ' · paga extra'}</b><small>{fmtDate(n.fecha)} · bruto {eur(n.bruto)} · retenido {eur(Number(n.cotizacion_trabajador) + Number(n.irp))}</small></span>
                <strong className="amt sens">{eur(n.neto)}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      {modal?.t === 'alta' && (
        <Modal title="Alta de trabajador" onClose={() => setModal(null)}>
          <form onSubmit={(e) => { e.preventDefault(); enviar({ op: 'alta', empresa_iban: iban, trabajador_iban: modal.trabajador_iban, trabajador_dip: modal.trabajador_dip, bruto: modal.bruto, inicio: modal.inicio, dia: modal.dia }, 'Trabajador dado de alta') }}>
            <label>IBAN personal del trabajador<input className="mono" value={modal.trabajador_iban} onChange={set('trabajador_iban')} required autoComplete="off" spellCheck="false" /></label>
            <label>DIP del trabajador <small className="muted">(obligatorio si la cuenta tiene varios titulares)</small><input className="mono" value={modal.trabajador_dip} onChange={set('trabajador_dip')} autoComplete="off" spellCheck="false" /></label>
            <label>Sueldo bruto al mes<input type="number" inputMode="decimal" step="0.01" min="0" value={modal.bruto} onChange={set('bruto')} required /></label>
            <label>Fecha de inicio<input type="date" value={modal.inicio} onChange={set('inicio')} required /></label>
            <p className="muted s">Se paga el día 5 de cada mes, el del mes siguiente al trabajado.</p>
            <ErrorBox error={error} />
            <div className="sheet-f"><button className="btn primary" disabled={busy}>{busy ? <Spinner /> : 'Dar de alta'}</button></div>
          </form>
        </Modal>
      )}
      {modal?.t === 'externo' && (
        <Modal title="Periodo fuera del sistema" onClose={() => setModal(null)}>
          <form onSubmit={(e) => { e.preventDefault(); enviar({ op: 'externo', empresa_iban: iban, trabajador_dip: modal.trabajador_dip, inicio: modal.inicio, fin: modal.fin, sueldo: modal.sueldo, tipo_fin: modal.tipo_fin, notas: modal.notas, cotizado: !!modal.cotizado, cot: cotEnviar(modal.cot || cotVacia()) }, 'Periodo registrado') }}>
            <p className="muted s">Tiempo que esta persona trabajó para tu empresa antes de Placeta One. Consta en su vida laboral; no cotiza, pero ella puede abonar la cotización si quiere.</p>
            <label>DIP del trabajador<input className="mono" value={modal.trabajador_dip} onChange={set('trabajador_dip')} required autoComplete="off" spellCheck="false" /></label>
            <label>Desde<input type="date" value={modal.inicio} onChange={set('inicio')} required /></label>
            <label>Hasta<input type="date" value={modal.fin} onChange={set('fin')} required /></label>
            <label>Sueldo bruto al mes<input type="number" inputMode="decimal" step="0.01" min="0" value={modal.sueldo} onChange={set('sueldo')} required /></label>
            <label>Cómo terminó<select value={modal.tipo_fin} onChange={set('tipo_fin')}><option value="despido">Despido</option><option value="fin_contrato">Fin de contrato</option><option value="voluntaria">Baja voluntaria</option><option value="mutuo_acuerdo">Mutuo acuerdo</option><option value="otra">Otra</option></select></label>
            <label><input type="checkbox" checked={!!modal.cotizado} onChange={(e) => setModal((m) => ({ ...m, cotizado: e.target.checked }))} /> Ya cotizó en un sistema anterior (consta registrado): cuenta como cotizado</label>
            {modal.cotizado && <CotAnterior v={modal.cot || cotVacia()} set={(c) => setModal((m) => ({ ...m, cot: c }))} />}
            <label>Notas<input value={modal.notas} onChange={set('notas')} maxLength={280} /></label>
            <ErrorBox error={error} />
            <div className="sheet-f"><button className="btn primary" disabled={busy}>{busy ? <Spinner /> : 'Registrar periodo'}</button></div>
          </form>
        </Modal>
      )}
      {modal?.t === 'contrato' && (
        <Modal title="Contrato de trabajo" onClose={() => setModal(null)}>
          {!modal.versiones.length && <p className="muted">Este contrato no tiene documento todavía.</p>}
          {modal.versiones.map((v, i) => (
            <details key={v.version} open={i === 0}><summary>Versión {v.version} · {fmtDate(v.emision)} · {v.motivo}</summary>
              <pre className="mono s" style={{ whiteSpace: 'pre-wrap' }}>{v.texto}</pre><p className="muted s">Huella: {v.huella}</p></details>))}
        </Modal>
      )}
      {modal?.t === 'ficha' && (() => {
        const c = contratos.find((x) => x.id === modal.id)
        if (!c) return null
        const k = c.proxima, activo = c.estado === 'active' && gestiona
        return (
          <Modal title={c.trabajador} onClose={() => setModal(null)}>
            <p className="mono s">{c.trabajador_iban}</p>
            {c.estado !== 'active' && <p><Badge>Baja</Badge> {c.motivo_baja}</p>}
            {k && <p>Próxima nómina {fmtDate(c.proximo_pago)}: recibe <b>{eur(k.neto)}</b> y a la empresa le cuesta <b>{eur(k.coste_empresa)}</b> (IRP {eur(k.irp)}, cotizaciones {eur(Number(k.cotizacion_trabajador) + Number(k.cotizacion_empresa))}).</p>}
            {c.aviso && <p role="alert">{c.aviso}</p>}
            <p className="muted s">{c.pagas || 12} pagas al año{c.pagas_extra ? ': las extras (verano y Navidad) se pagan con la nómina de junio y la de diciembre.' : '.'}</p>
            <div className="sheet-f" style={{ justifyContent: 'flex-start' }}><button className="btn" onClick={() => verContrato(c.id)}>Ver contrato de trabajo</button></div>
            <ErrorBox error={error} />
            {activo && (
              <>
                {c.pagable && (modal.confirmar === 'pagar'
                  ? <div className="sheet-f"><button className="btn primary" disabled={busy} onClick={() => enviar({ op: 'pagar', contrato: c.id, fecha: c.proximo_pago }, 'Nómina pagada')}>{busy ? <Spinner /> : 'Confirmar pago'}</button></div>
                  : <div className="sheet-f"><button className="btn primary" onClick={() => setModal({ ...modal, confirmar: 'pagar' })}>Pagar ahora</button></div>)}
                {c.estado === 'active' && <div className="sheet-f" style={{ justifyContent: 'flex-start' }}><button className="btn" disabled={busy} onClick={() => { if (window.confirm(c.pagas_extra ? 'Se quitarán las pagas extra: volverá a cobrar 12 pagas.' : 'Cobrará 14 pagas: las dos extras (verano y Navidad) se pagan con la nómina de junio y la de diciembre, por el mismo bruto.')) enviar({ op: 'extras', contrato: c.id, activar: !c.pagas_extra }, c.pagas_extra ? 'Pagas extra desactivadas' : 'Pagas extra activadas') }}>{c.pagas_extra ? 'Quitar pagas extra' : 'Activar pagas extra (14 pagos)'}</button></div>}
                <label>Sueldo bruto al mes<input type="number" step="0.01" min="0" value={modal.bruto} onChange={set('bruto')} /></label>
                <p className="muted s">Día de pago: el 5 de cada mes.</p>
                <div className="sheet-f"><button className="btn" disabled={busy} onClick={() => enviar({ op: 'cambiar', contrato: c.id, bruto: modal.bruto }, 'Contrato actualizado')}>Guardar cambios</button></div>
                <label>Cómo termina el contrato<select value={modal.tipo_baja || 'otra'} onChange={set('tipo_baja')}><option value="despido">Despido</option><option value="fin_contrato">Fin de contrato</option><option value="voluntaria">Baja voluntaria</option><option value="mutuo_acuerdo">Mutuo acuerdo</option><option value="otra">Otra</option></select><small className="muted">Despido y fin de contrato dan derecho a bono de desempleo a la persona.</small></label>
                <label>Motivo de la baja<input value={modal.motivo} onChange={set('motivo')} maxLength={280} /></label>
                <div className="sheet-f"><button className="btn" disabled={busy || modal.motivo.trim().length < 5} onClick={() => enviar({ op: 'baja', contrato: c.id, motivo: modal.motivo, tipo_baja: modal.tipo_baja || 'otra' }, 'Baja registrada')}>Dar de baja</button></div>
              </>
            )}
            {gestiona && (
              <details><summary>Registrar una nómina retrasada</summary>
                <p className="muted s">Una nómina de un mes anterior que no se pagó por Placeta One. No mueve dinero y no cotiza: el trabajador puede abonar su cotización si quiere.</p>
                <label>Fecha de la nómina<input type="date" value={modal.rfecha || ''} onChange={set('rfecha')} /></label>
                <label>Sueldo bruto<input type="number" step="0.01" min="0" value={modal.rbruto || ''} onChange={set('rbruto')} /></label>
                <label><input type="checkbox" checked={!!modal.rextra} onChange={(e) => setModal((m) => ({ ...m, rextra: e.target.checked }))} /> Es una paga extra (junio o diciembre)</label>
                <label><input type="checkbox" checked={!!modal.rcot} onChange={(e) => setModal((m) => ({ ...m, rcot: e.target.checked }))} /> Ya cotizó en un sistema anterior (consta registrado)</label>
                {modal.rcot && <CotAnterior v={modal.rcotd || cotVacia()} set={(c) => setModal((m) => ({ ...m, rcotd: c }))} />}
                <div className="sheet-f"><button className="btn" disabled={busy || !modal.rfecha || !modal.rbruto} onClick={() => enviar({ op: 'retrasada', contrato: c.id, fecha: modal.rfecha, bruto: modal.rbruto, extra: !!modal.rextra, cotizado: !!modal.rcot, cot: cotEnviar(modal.rcotd || cotVacia()) }, 'Nómina retrasada registrada')}>Registrar</button></div>
              </details>)}
            {c.nominas.length > 0 && (
              <>
                <h4 className="mt">Nóminas</h4>
                <ul className="rows">{c.nominas.map((n) => <li key={n.fecha + n.tipo} className="row static"><span className="row-m"><b>{fmtDate(n.fecha)}{n.tipo === 'extra' && ' · paga extra'}</b><small>bruto {eur(n.bruto)}{n.pagada === false && ' · registrada, sin pago'}</small></span><strong className="amt sens">{eur(n.neto)}</strong></li>)}</ul>
              </>
            )}
          </Modal>
        )
      })()}
    </>
  )
}
