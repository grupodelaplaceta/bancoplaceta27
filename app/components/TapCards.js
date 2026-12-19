'use client'
import { useEffect, useRef, useState } from 'react'
import { useRes, api } from '../../lib/client'
import { list } from '../../lib/shape'
import { nfcSupported, readNfc } from '../../lib/nfc'
import { CardFace } from './CardArt'
import { useApp, Skel, ErrorBox, Empty, Icon, Modal, Spinner } from './ui'

const PROD = { banco: 'Banco de La Placeta', joven: 'Placeta Joven', junior: 'Placeta Junior' }
const ESTADO = { vinculada: 'Activa', desactivada: 'Desactivada', bloqueada: 'Bloqueada' }

/** Placeta Tap: tus tarjetas físicas NFC. Se vinculan con el código de activación y se pueden desvincular para usarlas con otra cuenta. */
export default function TapCards() {
  const { tick, bump, toast, can } = useApp()
  const r = useRes('tarjetas-fisicas', tick)
  const cards = list(r.data, 'tarjetas')
  const [link, setLink] = useState(false), [busy, setBusy] = useState('')
  const act = async (t, accion, ok, texto) => {
    if (!window.confirm(texto)) return
    setBusy(t.uid)
    try { await api('tarjetas-fisicas', { method: 'POST', body: { accion, uid: t.uid } }); toast(ok); bump() } catch (e) { toast(e.message) } finally { setBusy('') }
  }
  return (
    <>
      <p className="nfc-note"><Icon n="nfc" size={18} /><span>Tu tarjeta física <b>Placeta Tap</b> paga acercándola al móvil o terminal de quien cobra. Si cambias de cuenta o de situación, la desvinculas y la vinculas a otra.</span></p>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={2} />}
      {can('me:seguridad') && <div className="actgrid"><button className="btn primary" onClick={() => setLink(true)}><Icon n="plus" size={18} />Vincular una tarjeta Placeta Tap</button></div>}
      {!r.loading && !r.error && !cards.length && <Empty icon="nfc" title="Sin tarjetas Placeta Tap" text="Cuando tengas tu tarjeta física, vincúlala aquí con su código de activación." />}
      <div className="cards-grid">
        {cards.map((t) => {
          const off = t.estado !== 'vinculada'
          const card = { estado: 'active', estadoTexto: ESTADO[t.estado] || t.estado, ultimos4: String(t.uid || '').replace(/[^0-9a-f]/gi, '').slice(-4).toUpperCase(), tipo: 'Placeta Tap · ' + (PROD[t.producto] || '') }
          return (
            <div key={t.uid} className="stack" style={{ gap: 8 }}>
              <CardFace card={card} design={t.diseno || null} off={off} />
              <p className="muted s" style={{ margin: 0 }}>{t.nombre} · <span className="mono">{t.iban}</span></p>
              {t.motivo && <p className="err s" role="status" style={{ margin: 0 }}>{t.motivo}</p>}
              {can('me:seguridad') && (
                <div className="sheet-f" style={{ justifyContent: 'flex-start', margin: 0 }}>
                  {t.estado !== 'bloqueada' && <button className="chipbtn danger" disabled={busy === t.uid} onClick={() => act(t, 'bloquear', 'Tarjeta bloqueada', 'Se rechazarán sus pagos. Para desbloquearla tendrás que pedírselo a La Placeta. ¿Bloquear?')}>{busy === t.uid ? <Spinner /> : <><Icon n="lock" size={14} />Bloquear</>}</button>}
                  <button className="chipbtn" disabled={busy === t.uid} onClick={() => act(t, 'desvincular', 'Tarjeta desvinculada', 'La tarjeta dejará de estar asociada a esta cuenta y podrá vincularse a otra. ¿Desvincular?')}><Icon n="swap" size={14} />Desvincular</button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {link && <LinkModal onClose={() => setLink(false)} onDone={() => { setLink(false); toast('Tarjeta vinculada'); bump() }} />}
    </>
  )
}

function LinkModal({ onClose, onDone }) {
  const { accounts, iban } = useApp()
  const [uid, setUid] = useState(''), [codigo, setCodigo] = useState(''), [cuenta, setCuenta] = useState(iban || '')
  const jovenes = accounts.filter((a) => /joven/i.test(a.type || ''))
  const [joven, setJoven] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [leyendo, setLeyendo] = useState(false)
  const ctl = useRef(null)
  const canNfc = nfcSupported()
  useEffect(() => () => ctl.current?.abort(), [])
  const leer = async () => {
    setErr(''); setLeyendo(true); ctl.current = new AbortController()
    try { const x = await readNfc({ signal: ctl.current.signal }); if (!x.serial) throw new Error('Esta tarjeta no da su número de serie.'); setUid(x.serial.toLowerCase()) }
    catch (e) { if (e.nfc !== 'abort') setErr(e.message) } finally { setLeyendo(false) }
  }
  const enviar = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await api('tarjetas-fisicas', { method: 'POST', body: { accion: 'vincular', uid, iban: cuenta, codigo, ...(joven && { iban_joven: joven }) } }); onDone() }
    catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <Modal title="Vincular tarjeta Placeta Tap" onClose={onClose}>
      <form className="stack" onSubmit={enviar}>
        <div className="stack" style={{ alignItems: 'center' }}>
          {leyendo ? <><div className="tap-pulse" aria-hidden="true"><Icon n="nfc" size={40} /></div><p className="muted">Acerca la tarjeta a la parte trasera del móvil…</p></>
            : uid ? <p>Tarjeta leída: <b className="mono">{uid.slice(-8).toUpperCase()}</b></p> : null}
          {canNfc && !leyendo && <button type="button" className="btn" onClick={leer}><Icon n="nfc" size={18} />{uid ? 'Leer otra vez' : 'Acercar la tarjeta'}</button>}
        </div>
        {!canNfc && <label className="field"><span>Número de serie de la tarjeta</span><input value={uid} onChange={(e) => setUid(e.target.value)} placeholder="04:a2:…" /></label>}
        <label className="field"><span>Cuenta a la que se vincula</span>
          <select value={cuenta} onChange={(e) => setCuenta(e.target.value)}>{accounts.map((a) => <option key={a.iban} value={a.iban}>{a.name || a.iban} · {a.iban}</option>)}</select></label>
        {jovenes.length > 0 && <label className="field"><span>Cuenta Placeta Joven de la suscripción (solo tarjetas Placeta Joven)</span>
          <select value={joven} onChange={(e) => setJoven(e.target.value)}><option value="">Ninguna</option>{jovenes.map((a) => <option key={a.iban} value={a.iban}>{a.name || a.iban} · {a.iban}</option>)}</select></label>}
        <label className="field"><span>Código de activación</span><input value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} maxLength={16} autoComplete="off" /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="sheet-f"><button type="button" className="btn" onClick={onClose}>Cancelar</button><button className="btn primary" disabled={busy || !uid || !codigo}>{busy ? <Spinner /> : 'Vincular'}</button></div>
      </form>
    </Modal>
  )
}
