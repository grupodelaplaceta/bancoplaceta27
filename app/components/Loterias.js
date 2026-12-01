'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRes, api, newKey80 } from '../../lib/client'
import { eur, fmtDate } from '../../lib/shape'
import { kindOf, KIND_LABEL } from '../../lib/kinds'
import { decimoUrl, descargarDecimo } from '../../lib/decimo'
import { useApp, Skel, ErrorBox, Empty, Icon, Spinner, Modal } from './ui'

const HEX = /^#[0-9a-f]{6}$/i
const imgOk = (u) => typeof u === 'string' && /^(data:image\/(png|jpeg|webp);base64,|https:\/\/)/.test(u)
const familia = () => (typeof document === 'undefined' ? 'Sora' : getComputedStyle(document.documentElement).getPropertyValue('--f-display').trim() || 'Sora')

// Las imágenes del diseño (foto y logos) vienen aparte de la lista y se guardan por versión: se descargan una vez por sorteo.
const IMG = new Map()
const guardado = (id, v) => { try { const j = JSON.parse(localStorage.getItem('pz:img:' + id) || 'null'); return j && j.v === v ? j : null } catch { return null } }
async function cargarImagenes(l) {
  const v = l.diseno?.v
  if (!v || IMG.get(l.id)?.v === v) return false
  let j = guardado(l.id, v)
  if (!j) {
    j = await api(`loterias?imagenes=${l.id}`)
    try { localStorage.setItem('pz:img:' + l.id, JSON.stringify(j)) } catch { /* sin espacio: no pasa nada */ }
  }
  IMG.set(l.id, j); return true
}

/** Opciones de la imagen del décimo: las mismas que usa el panel en su vista previa. */
function opcionesDecimo(lot, b, escala) {
  const dd = lot.diseno || {}
  const im = dd.v && IMG.get(lot.id)?.v === dd.v ? IMG.get(lot.id) : null
  const d = im ? { ...dd, foto: im.foto, logo: im.logo, patrocinadores: (dd.patrocinadores || []).map((p, i) => ({ ...p, logo: im.patrocinadores?.[i] || null })) } : dd
  const revelado = lot.revelados !== false
  const gana = revelado && !!b.premio, pierde = revelado && lot.estado === 'sorteada' && !b.premio && b.estado !== 'reembolsado'
  return {
    numero: String(b.numero).padStart(5, '0'), codigo: lot.codigo, organiza: lot.organiza, lema: d.lema || lot.nombre, precio: eur(lot.precio), sorteo: fmtDate(lot.sorteo),
    estado: b.estado === 'reembolsado' ? 'Reembolsado' : gana ? (b.premio.estado === 'pagado' ? 'Cobrado' : 'Premiado') : pierde ? 'Sin premio' : lot.estado === 'sorteada' ? 'Revelación' : 'Participa',
    premio: gana ? eur(b.premio.neto) : '', revelacion: !revelado && lot.revelacion ? fmtDate(lot.revelacion) : '',
    ...(escala ? { escala } : {}), imgk: lot.id + ':' + (im ? dd.v : '-'),
    estilo: b.estado === 'reembolsado' ? 'refund' : gana ? 'win' : pierde ? 'lose' : 'normal',
    color1: HEX.test(d.color1 || '') ? d.color1 : undefined, color2: HEX.test(d.color2 || '') ? d.color2 : undefined,
    tinte: HEX.test(d.logos_tinte || '') ? d.logos_tinte : undefined, logo: imgOk(d.logo) ? d.logo : null, foto: imgOk(d.foto) ? d.foto : null, patrocinadores: (d.patrocinadores || []).filter((p) => imgOk(p.logo)).slice(0, 6),
  }
}
const CACHE = new Map()
const claveDe = (o) => { const { logo, foto, patrocinadores, ...r } = o; return JSON.stringify(r) + (patrocinadores || []).length } // sin las imágenes (pesan): basta la versión (imgk)
const guarda = (k, u) => { CACHE.set(k, u); while (CACHE.size > 120) { const [o] = CACHE.keys(); URL.revokeObjectURL(CACHE.get(o)); CACHE.delete(o) } }
/** Imagen del décimo. Con `lazy` solo se dibuja cuando se acerca a la pantalla (con cientos de décimos no se pintan todos). */
function ImgDecimo({ o, alt, className = 'dc-img', lazy = false }) {
  const clave = claveDe(o), ref = useRef(null)
  const [url, setUrl] = useState(CACHE.get(clave) || null)
  const [ver, setVer] = useState(!lazy || CACHE.has(clave))
  useEffect(() => {
    if (ver || typeof IntersectionObserver === 'undefined') { setVer(true); return }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setVer(true); io.disconnect() } }, { rootMargin: '300px' })
    if (ref.current) io.observe(ref.current)
    return () => io.disconnect()
  }, [ver])
  useEffect(() => {
    if (!ver) return
    let vivo = true
    if (CACHE.has(clave)) { setUrl(CACHE.get(clave)); return () => { vivo = false } }
    setUrl(null)
    decimoUrl({ ...o, family: familia() }).then((u) => { guarda(clave, u); if (vivo) setUrl(u) }).catch(() => {})
    return () => { vivo = false }
  }, [clave, ver]) // eslint-disable-line react-hooks/exhaustive-deps
  return url ? <img className={className} src={url} alt={alt} width="1600" height="940" decoding="async" /> : <div ref={ref} className={className + ' dc-wait'} role="img" aria-label={alt} />
}

/** Muestra del décimo de un sorteo (catálogo y detalle). El número real se asigna al comprar. */
function Muestra({ lot, numero, className = 'dc-img', escala = 0.6, lazy = false }) {
  const o = useMemo(() => ({ ...opcionesDecimo({ ...lot, estado: 'venta', revelados: false }, { numero: numero || 0, estado: 'vendido' }, escala), revelacion: lot.revelacion && lot.revelacion !== lot.sorteo ? fmtDate(lot.revelacion) : '' }), [lot, numero, escala])
  return <ImgDecimo o={o} alt={`Décimo de ${lot.nombre}`} className={className} lazy={lazy} />
}

const estadoBoleto = (lot, b) => b.estado === 'reembolsado' ? { t: 'Reembolsado', k: 'gris' }
  : !b.premio ? (lot.estado === 'sorteada' && lot.revelados !== false ? { t: 'Sin premio', k: 'gris' } : { t: 'Participa', k: 'azul' })
  : b.premio.estado === 'pagado' ? { t: 'Cobrado', k: 'ok' } : { t: 'Premiado', k: 'premio' }

/** Loterías de tu banco: comprar boletos con una cuenta personal tuya, ver tus números y cobrar premios. */
export default function Loterias() {
  const { accounts, iban, tick, can, toast, bumpAll } = useApp()
  const r = useRes('loterias', tick)
  const cobro = accounts.filter((a) => kindOf(a.raw) === 'personal')
  const [sel, setSel] = useState(null), [dest, setDest] = useState(''), [cant, setCant] = useState(1), [num, setNum] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState(null), [just, setJust] = useState(null)
  const [, setImgs] = useState(0)
  useEffect(() => { let vivo = true; (async () => { for (const l of r.data?.loterias || []) { try { if (await cargarImagenes(l) && vivo) setImgs((n) => n + 1) } catch { /* sin imágenes: se pinta sin ellas */ } } })(); return () => { vivo = false } }, [r.data])
  const [tab, setTab] = useState('sorteos'), [ver, setVer] = useState(null), [filtro, setFiltro] = useState('todos'), [sorteoF, setSorteoF] = useState(''), [tope, setTope] = useState(24) // ver = { l, b } (décimo abierto en grande)
  const key = useRef({})
  const items = r.data?.loterias || []
  const lot = sel && items.find((l) => l.id === sel)
  const mios = items.flatMap((l) => (l.mis_boletos || []).map((b) => ({ l, b }))).sort((x, y) => (y.b.premio?.estado === 'pendiente') - (x.b.premio?.estado === 'pendiente'))
  const grande = ver && items.find((l) => l.id === ver.l.id) ? { l: items.find((l) => l.id === ver.l.id), b: (items.find((l) => l.id === ver.l.id).mis_boletos || []).find((x) => x.numero === ver.b.numero) || ver.b } : null
  const maxCompra = lot ? Math.max(1, Math.min(10, lot.max_por_persona ? lot.max_por_persona - (lot.mis_boletos || []).filter((x) => x.estado === 'vendido').length : 10, lot.disponibles || 10)) : 1
  const abrir = (l) => { setError(null); setSel(l.id); setCant(1); setNum(''); key.current = {}; setDest(cobro.some((a) => a.iban === iban) ? iban : cobro[0]?.iban || '') }
  const enviar = async (body, ok) => {
    const sig = JSON.stringify(body)
    if (key.current.sig !== sig) key.current = { sig, k: newKey80() } // mismo envío → misma clave
    setBusy(true); setError(null)
    try { await api('loterias', { method: 'POST', body, idem: key.current.k }); key.current = {}; toast(ok); bumpAll(); r.reload() }
    catch (x) { setError(x) } finally { setBusy(false) }
  }
  const justificante = async (id) => { setError(null); try { const d = await api(`loterias?justificante=${id}&formato=pdf`); setJust(d?.justificante ? { ...d.justificante, pdf: d.pdf } : null) } catch (x) { setError(x) } }
  const bajarPdf = () => { if (!just?.pdf) return; const bin = atob(just.pdf), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u], { type: 'application/pdf' })); a.download = `${just.numero}.pdf`; a.click() }
  const comprar = (e) => { e.preventDefault(); enviar({ accion: 'comprar', loteria: lot.id, iban: dest, cantidad: Number(cant), ...(num ? { numero: Number(num) } : {}) }, 'Boletos comprados') }
  const sub = (l) => l.mis_boletos?.length ? `${l.mis_boletos.length} boleto${l.mis_boletos.length > 1 ? 's' : ''} tuyo${l.mis_boletos.length > 1 ? 's' : ''}` : l.impedimento || `Sorteo el ${fmtDate(l.sorteo)} · ${l.disponibles} disponibles`

  return (
    <section className="panel">
      <h2>Loterías</h2>
      <p className="muted">Solo mayores de 18 años. El premio paga un 21 % de ISLG, que se retiene automáticamente.</p>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !items.length && <Empty icon="gift" title="No hay loterías ahora mismo" text="Cuando se abra una venta aparecerá aquí." />}
      {mios.length > 0 && <div className="lt-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'sorteos'} className={tab === 'sorteos' ? 'on' : ''} onClick={() => setTab('sorteos')}>Sorteos</button>
        <button type="button" role="tab" aria-selected={tab === 'mios'} className={tab === 'mios' ? 'on' : ''} onClick={() => setTab('mios')}>Mis décimos <span className="lt-n">{mios.length}</span></button></div>}
      {tab === 'mios' && mios.length > 0 && (() => {
        const cuenta = (k) => mios.filter((x) => k === 'todos' || estadoBoleto(x.l, x.b).k === k).length
        const lista = mios.filter((x) => (filtro === 'todos' || estadoBoleto(x.l, x.b).k === filtro) && (!sorteoF || x.l.id === sorteoF))
        const sorteos = [...new Map(mios.map((x) => [x.l.id, x.l])).values()]
        return <>
          <div className="mt-filtros">
            {[['todos', 'Todos'], ['premio', 'Por cobrar'], ['ok', 'Cobrados'], ['azul', 'Participan'], ['gris', 'Sin premio']].filter(([k]) => cuenta(k) > 0).map(([k, t]) =>
              <button type="button" key={k} className={filtro === k ? 'on' : ''} onClick={() => { setFiltro(k); setTope(24) }}>{t} <small>{cuenta(k)}</small></button>)}
            {sorteos.length > 1 && <select aria-label="Sorteo" value={sorteoF} onChange={(e) => { setSorteoF(e.target.value); setTope(24) }}><option value="">Todos los sorteos</option>{sorteos.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}</select>}
          </div>
          <div className="mt-grid">
            {lista.slice(0, tope).map(({ l, b }) => { const e = estadoBoleto(l, b); return (
              <button type="button" key={l.id + b.numero} className="mt" onClick={() => setVer({ l, b })} aria-label={`Décimo ${b.numero} de ${l.nombre}, ${e.t}`}>
                <ImgDecimo o={opcionesDecimo(l, b, 0.3)} alt="" className="mt-img" lazy />
                <span className={'mt-chip ' + e.k}>{e.t}</span></button>) })}
          </div>
          {lista.length > tope && <button type="button" className="btn mt-mas" onClick={() => setTope((t) => t + 48)}>Ver más ({lista.length - tope})</button>}
          {!lista.length && <p className="muted">No hay décimos con ese filtro.</p>}
        </>
      })()}
      {(tab === 'sorteos' || !mios.length) && <div className="lt-grid">
        {items.map((l) => {
          const d = l.diseno || {}
          const c1 = HEX.test(d.color1 || '') ? d.color1 : '#4B2FA6', c2 = HEX.test(d.color2 || '') ? d.color2 : '#2E1C73'
          const fin = l.estado === 'sorteada' ? 'Sorteada' : l.estado === 'cancelada' ? 'Cancelada' : null
          return (
            <button type="button" key={l.id} className="lt-card" onClick={() => abrir(l)}>
              <span className="lt-img" style={{ background: `linear-gradient(145deg, ${c1}, ${c2})` }}>
                <Muestra lot={l} numero={l.mis_boletos?.[0]?.numero} className="lt-tk" escala={0.4} lazy />
                <span className="lt-price">{eur(l.precio)}</span>
                {fin && <span className="lt-chip">{fin}</span>}
              </span>
              <span className="lt-body"><b>{l.nombre}</b><small>{l.organiza}</small><small>{sub(l)}</small></span>
            </button>
          )
        })}
      </div>}

      {just && <Modal title={just.titulo} onClose={() => setJust(null)}><pre style={{ whiteSpace: 'pre-wrap', font: 'inherit' }}>{just.texto}</pre><p className="muted s">Nº {just.numero}</p>{just.pdf && <button type="button" className="btn" onClick={bajarPdf}>Descargar PDF oficial</button>}</Modal>}
      {grande && (() => { const { l, b } = grande, e = estadoBoleto(l, b), id = `${l.codigo}-${String(b.numero).padStart(5, '0')}`; return (
        <Modal title={`Nº ${String(b.numero).padStart(5, '0')} · ${l.nombre}`} onClose={() => setVer(null)}>
          <ImgDecimo o={opcionesDecimo(l, b, 0.6)} alt={`Décimo ${b.numero} de ${l.nombre}`} className="dc-img dc-big" />
          <p className="mt-estado"><span className={'mt-chip ' + e.k}>{e.t}</span> {b.premio ? (b.premio.estado === 'pagado' ? `Cobrado: ${eur(b.premio.neto)}` : `Premio ${eur(b.premio.neto)} (ISLG ${eur(b.premio.islg)})`) : `Sorteo ${fmtDate(l.sorteo)}`}</p>
          <ErrorBox error={error} />
          <div className="mt-acc">
            {b.premio?.estado === 'pendiente' && cobro.length > 0 && can('me:transfer') && <button type="button" className="btn primary" disabled={busy} onClick={() => enviar({ accion: 'cobrar', premio: b.premio.id, iban: dest }, 'Premio ingresado')}>{busy ? <Spinner /> : 'Cobrar'}</button>}
            {b.premio?.estado === 'pagado' && <button type="button" className="btn" onClick={() => { setVer(null); justificante(b.premio.id) }}>Justificante</button>}
            <button type="button" className="btn" onClick={() => descargarDecimo({ ...opcionesDecimo(l, b), family: familia() }, id)}>Imagen</button></div>
        </Modal>) })()}
      {lot && (
        <Modal title={lot.nombre} onClose={() => setSel(null)}>
          <Muestra lot={lot} numero={Number(num) || lot.mis_boletos?.[0]?.numero} className="dc-img dc-big" />
          <p className="muted s dc-note">Así es el décimo. El número se asigna al comprar{lot.estado === 'venta' ? ' (o elige el tuyo abajo)' : ''}.</p>
          <p><b>{eur(lot.precio)}</b> por boleto · {lot.organiza}</p>
          {lot.descripcion && <p style={{ whiteSpace: 'pre-wrap' }}>{lot.descripcion}</p>}
          <p className="muted s">Venta del {fmtDate(lot.desde)} al {fmtDate(lot.hasta)} · sorteo el {fmtDate(lot.sorteo)}{lot.revelacion && lot.revelacion !== lot.sorteo ? ` · premios el ${fmtDate(lot.revelacion)}` : ''}.</p>
          <table className="tbl tbl-c"><thead><tr><th>Premio</th><th>Gan.</th><th>Bruto</th><th>Neto</th></tr></thead>
            <tbody>{lot.premios.map((p, i) => <tr key={i}><td>{p.nombre}</td><td>{p.ganadores}</td><td>{eur(p.premio_bruto)}</td><td><b>{eur(p.premio_neto)}</b></td></tr>)}</tbody></table>
          <p className="muted s">Neto = bruto menos el ISLG del 21 %, que se retiene al cobrar.</p>
          {lot.mis_boletos?.length > 0 && <p className="lt-mine">Tienes <b>{lot.mis_boletos.length}</b> décimo{lot.mis_boletos.length > 1 ? 's' : ''} de este sorteo. <button type="button" className="lnk" onClick={() => { setSel(null); setTab('mios') }}>Verlos</button></p>}
          {lot.estado === 'sorteada' && lot.semilla && <p className="muted s">Compromiso publicado: <span className="mono">{lot.compromiso}</span><br />Semilla: <span className="mono">{lot.semilla}</span>. Se puede recalcular: los boletos se ordenan por sha256(semilla:número) y se asignan a los premios en orden.</p>}
          {lot.estado === 'venta' && (lot.impedimento ? <p className="muted">{lot.impedimento}</p>
            : !can('me:transfer') ? <p className="muted">Tu acceso actual no permite comprar.</p>
            : !cobro.length ? <p className="muted">Necesitas una cuenta personal a tu nombre.</p> : (
              <form onSubmit={comprar}>
                <label>Pagar con<select value={dest} onChange={(e) => setDest(e.target.value)} required>
                  {cobro.map((a) => <option key={a.iban} value={a.iban}>{KIND_LABEL[kindOf(a.raw)]} · {a.iban}</option>)}</select></label>
                <div className="buy-qty"><span>Boletos{lot.max_por_persona ? <small className="muted"> · máx. {lot.max_por_persona} por persona</small> : null}</span>
                  <span className="stepper"><button type="button" className="icon-btn" aria-label="Quitar uno" onClick={() => setCant((c) => Math.max(1, Number(c) - 1))}>−</button>
                    <output aria-live="polite">{cant}</output>
                    <button type="button" className="icon-btn" aria-label="Añadir uno" onClick={() => setCant((c) => Math.min(maxCompra, Number(c) + 1))}>+</button></span></div>
                <label>Número (opcional, con un solo boleto)<input type="number" min="1" value={num} disabled={Number(cant) !== 1} onChange={(e) => setNum(e.target.value)} /></label>
                <p className="buy-total"><span>Total</span><b>{eur(lot.precio * (Number(cant) || 0))}</b></p><p className="muted s">Incluye el IVA interno del 7 %. Solo mayores de 18 años.</p>
                <ErrorBox error={error} />
                <div className="sheet-f"><button className="btn primary big" disabled={busy}>{busy ? <Spinner /> : `Comprar ${cant} boleto${Number(cant) > 1 ? 's' : ''}`}</button></div>
              </form>))}
          {lot.estado !== 'venta' && <ErrorBox error={error} />}
        </Modal>
      )}
    </section>
  )
}
