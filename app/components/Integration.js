'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { runOp } from '../../lib/opsclient'
import { snippets } from '../../lib/snippets'
import { pick, list } from '../../lib/shape'
import { useApp, Tabs, Spinner, Skel, ErrorBox, Empty, Icon, Badge, CopyBtn } from './ui'
import { Table } from './Data'
import { PayStatus } from './PayStatus'
import { OpBtn } from './OpModal'
import { Read } from './Console'

// Pasarela de pago para integrar en TU web: marca (logo, color, nombre, texto legal), dominios autorizados,
// claves y avisos (webhooks), código listo para pegar y pruebas. Las empresas gestionan su comercio; la entidad, todo.
export default function Integration() {
  const { iban, ops, opsKind, accounts } = useApp()
  const has = (id) => ops.some((o) => o.id === id)
  const inst = opsKind === 'institucional'
  const acc = accounts.find((a) => a.iban === iban)
  const [tab, setTab] = useState('web')
  const tabs = [['web', 'Tu web'], ['brand', 'Marca'], ['origins', 'Dominios'], ...(has('clientes_ver') ? [['keys', 'Claves y avisos']] : []), ['code', 'Código'], ['pay', 'Pagos'], ...(inst ? [['rules', 'Tasas y reglas']] : [])]

  if (!ops.length) return (
    <section className="panel"><Empty icon="lock" title="Solo para titulares" text="La pasarela de pago de esta cuenta la configuran su titular o cotitular." /></section>
  )
  return (
    <section className="panel">
      <div className="sec-h"><div><h2>Pasarela de pago</h2><p className="muted">Cobra en tu propia web con tu marca. {acc ? <>Cuenta que cobra: <b>{acc.name}</b> · <span className="mono">{iban}</span></> : null}</p></div></div>
      <Tabs value={tab} onChange={setTab} items={tabs} label="Pasarela" />
      {tab === 'web' && <Overview go={setTab} has={has} inst={inst} />}
      {tab === 'brand' && <Brand inst={inst} has={has} />}
      {tab === 'origins' && <Origins inst={inst} />}
      {tab === 'keys' && <Keys />}
      {tab === 'code' && <Code />}
      {tab === 'pay' && <Pay inst={inst} has={has} />}
      {tab === 'rules' && <Rules />}
    </section>
  )
}

/* ───────────── Tu web: pasos ───────────── */
function Overview({ go, has, inst }) {
  const { iban } = useApp()
  const [o, setO] = useState({ origins: null, keys: null, hooks: null })
  useEffect(() => {
    let dead = false
    const get = (id, k) => has(id) ? runOp(iban, id).then((d) => !dead && setO((x) => ({ ...x, [k]: list(d, 'origenes', 'clientes', 'webhooks').length ? list(d, 'origenes', 'clientes', 'webhooks') : [] }))).catch(() => !dead && setO((x) => ({ ...x, [k]: [] }))) : null
    get('origenes_ver', 'origins'); get('clientes_ver', 'keys'); get('webhooks_ver', 'hooks')
    return () => { dead = true }
  }, [iban]) // eslint-disable-line
  const approved = (o.origins || []).filter((x) => /aprob/i.test(x.estado || '')).length
  const steps = [
    { k: 'brand', t: 'Pon tu marca', d: 'Logo, color y nombre que verá tu cliente en la ventana de pago.', done: null },
    { k: 'origins', t: 'Autoriza el dominio de tu web', d: 'Solo las webs aprobadas pueden abrir la ventana de pago.', done: o.origins === null ? null : approved > 0, note: o.origins ? `${approved} aprobado${approved === 1 ? '' : 's'} · ${o.origins.length - approved} pendiente${o.origins.length - approved === 1 ? '' : 's'}` : '' },
    ...(has('clientes_ver') ? [{ k: 'keys', t: 'Crea la clave de tu servidor', d: 'Con ella tu servidor crea los pagos. Se muestra una sola vez.', done: o.keys === null ? null : o.keys.length > 0, note: o.keys ? `${o.keys.length} clave${o.keys.length === 1 ? '' : 's'}` : '' }, { k: 'keys', t: 'Recibe la confirmación del pago', d: 'Un aviso (webhook) a tu servidor cuando el cliente paga.', done: o.hooks === null ? null : o.hooks.length > 0, note: o.hooks ? `${o.hooks.length} aviso${o.hooks.length === 1 ? '' : 's'}` : '' }] : []),
    { k: 'code', t: 'Pega el código en tu servidor', d: 'Node, PHP o cURL ya rellenados con tu dominio y tu cuenta.', done: null },
    { k: 'pay', t: 'Haz un pago de prueba', d: 'Comprueba que la ventana sale con tu marca.', done: null },
  ]
  return (
    <div className="stack">
      <p className="muted">Así funciona: tu web envía al cliente a la <b>ventana de pago de la entidad con tu marca</b>; el cliente paga y vuelve a tu web; tu servidor recibe la confirmación. {inst ? 'Como entidad configuras la marca general, las claves, los avisos y las tasas.' : 'Como comercio configuras tu marca y tu dominio; la clave de tu servidor te la da la entidad.'}</p>
      <ol className="steps">{steps.map((s, i) => (
        <li key={i} className={s.done ? 'done' : ''}>
          <span className="step-n">{s.done ? <Icon n="check" size={16} /> : i + 1}</span>
          <div><b>{s.t}</b><p className="muted s">{s.d}{s.note ? ' · ' + s.note : ''}</p></div>
          <button className="chipbtn" onClick={() => go(s.k)}>Abrir<Icon n="right" size={14} /></button>
        </li>))}</ol>
    </div>
  )
}

/* ───────────── Marca ───────────── */
const BRAND_KEYS = { nombre: ['nombre_visible', 'nombre_comercial', 'nombre'], logo: ['logo_url', 'logo'], color: ['color_principal', 'color'], texto_legal: ['texto_pie', 'texto_legal'] }
function Brand({ inst, has }) {
  const { iban, toast } = useApp()
  const [target, setTarget] = useState(inst ? 'entidad' : 'comercio')
  const [f, setF] = useState({ nombre: '', logo: '', color: '#4B0096', texto_legal: '' }), [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null), [file, setFile] = useState(null), [preview, setPreview] = useState(''), [shop, setShop] = useState(iban)
  useEffect(() => { setShop(iban) }, [iban])
  const fileRef = useRef(null)
  const opId = target === 'entidad' ? 'branding_fijar' : 'comercio_branding'

  useEffect(() => {
    if (target !== 'entidad' || !has('branding_ver')) return
    let dead = false; setLoading(true)
    runOp(iban, 'branding_ver').then((d) => {
      if (dead) return
      const b = d?.branding || d || {}
      setF((x) => ({ nombre: pick(b, BRAND_KEYS.nombre, x.nombre) || '', logo: pick(b, BRAND_KEYS.logo, '') || '', color: pick(b, BRAND_KEYS.color, x.color) || x.color, texto_legal: pick(b, BRAND_KEYS.texto_legal, '') || '' }))
    }).catch(() => {}).finally(() => !dead && setLoading(false))
    return () => { dead = true }
  }, [iban, target]) // eslint-disable-line

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const pickFile = (e) => {
    const x = e.target.files?.[0]; setErr(null)
    if (!x) { setFile(null); setPreview(''); return }
    if (x.size > 512 * 1024) { setErr({ message: 'El logo no puede pasar de 512 KB.' }); e.target.value = ''; return }
    setFile(x); const r = new FileReader(); r.onload = () => setPreview(String(r.result)); r.readAsDataURL(x)
  }
  const save = async () => {
    setBusy(true); setErr(null)
    try {
      const v = { [target === 'entidad' ? 'nombre_visible' : 'nombre_comercial']: f.nombre, color_principal: f.color }
      if (!file && f.logo) v.logo_url = f.logo
      if (target === 'entidad') v.texto_pie = f.texto_legal
      else v.iban_comercio = inst ? shop : iban
      await runOp(iban, opId, Object.fromEntries(Object.entries(v).filter(([, x]) => x !== '')))
      if (file) {
        const fd = new FormData(); fd.set('iban', iban); fd.set('destino', target); fd.set('logo', file)
        if (target === 'comercio') fd.set('iban_comercio', inst ? shop : iban)
        const r = await fetch('/api/ops/logo', { method: 'POST', body: fd }), d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d?.error?.message || 'No se ha podido subir el logo.')
        setFile(null); if (fileRef.current) fileRef.current.value = ''
      }
      toast('Marca guardada')
    } catch (e) { setErr(e) } finally { setBusy(false) }
  }
  return (
    <div className="brand-grid">
      <div className="stack">
        {inst && <Tabs value={target} onChange={setTarget} items={[['entidad', 'Marca de la entidad'], ['comercio', 'Marca de un comercio']]} label="Qué marca" />}
        {loading && <Spinner />}
        {inst && target === 'comercio' && <label>IBAN del comercio<input value={shop} onChange={(e) => setShop(e.target.value.toUpperCase())} className="mono" placeholder="PZ-0001-0004" /></label>}
        <label>Nombre que ve el cliente<input value={f.nombre} onChange={set('nombre')} maxLength={80} placeholder="Mi tienda" /></label>
        <label>Logo (PNG, JPG, o WebP · máx. 512 KB)<input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={pickFile} /></label>
        <label>…o URL del logo (https)<input value={f.logo} onChange={set('logo')} placeholder="https://tu-web.com/logo.png" disabled={!!file} className="mono" /></label>
        <label>Color de marca<span className="colorrow"><input type="color" value={/^#[0-9a-f]{6}$/i.test(f.color) ? f.color : '#4B0096'} onChange={set('color')} aria-label="Color de marca" /><input value={f.color} onChange={set('color')} maxLength={7} className="mono" /></span></label>
        {target === 'entidad' && <label>Texto legal<textarea rows={3} value={f.texto_legal} onChange={set('texto_legal')} maxLength={500} placeholder="Pago seguro procesado por…" /></label>}
        <ErrorBox error={err} />
        <div><button className="btn primary" onClick={save} disabled={busy || !f.nombre}>{busy ? <Spinner /> : <><Icon n="check" size={18} />Guardar marca</>}</button></div>
        <p className="muted s">El logo se sube con la clave firmada del servidor. Si el banco lo rechaza, usa la URL del logo.</p>
      </div>
      <PayPreview name={f.nombre || 'Tu marca'} logo={preview || f.logo} color={f.color} legal={target === 'entidad' ? f.texto_legal : ''} />
    </div>
  )
}

/** Así verá tu cliente la ventana de pago, con sus estados animados (vista previa fiel a los datos, no al diseño exacto del banco). */
export function PayPreview({ name, logo, color, legal, amount = '25,00 Pz' }) {
  const c = /^#[0-9a-f]{6}$/i.test(color || '') ? color : '#6D3BF2'
  const [st, setSt] = useState('idle'), timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const demo = (final = 'ok') => { clearTimeout(timer.current); setSt('processing'); timer.current = setTimeout(() => setSt(final), 1500) }
  return (
    <figure className="paywin" aria-label="Vista previa de la ventana de pago">
      <div className="pw-h" style={{ background: `${c}` }}>
        {logo ? <img src={logo} alt="" className="pw-logo" onError={(e) => { e.currentTarget.style.display = 'none' }} /> : <span className="pw-ini">{String(name).slice(0, 1).toUpperCase()}</span>}
        <b>{name}</b>
      </div>
      <div className="pw-b">
        {st === 'idle' ? (
          <><small>Importe a pagar</small><strong>{amount}</strong><small>Pedido 1001</small>
            <button type="button" className="pw-btn" style={{ background: c }} onClick={() => demo('ok')}>Pagar</button>
            {legal && <p className="pw-legal">{legal}</p>}</>
        ) : (
          <><PayStatus compact state={st} amount={st === 'processing' ? undefined : amount} />
            {st !== 'processing' && <button type="button" className="pw-btn" style={{ background: c }} onClick={() => setSt('idle')}>{st === 'ok' ? 'Volver a la tienda' : 'Volver a intentarlo'}</button>}</>
        )}
      </div>
      <figcaption className="pw-demo" role="group" aria-label="Probar estados">
        <span className="s muted">Probar:</span>
        {[['idle', 'Pago'], ['processing', 'Procesando'], ['ok', 'Aceptado'], ['rejected', 'Rechazado'], ['pending', 'Pendiente']].map(([k, l]) => <button key={k} type="button" className={'chipbtn' + (st === k ? ' on' : '')} onClick={() => { clearTimeout(timer.current); setSt(k) }}>{l}</button>)}
      </figcaption>
    </figure>
  )
}

/* ───────────── Dominios ───────────── */
function Origins({ inst }) {
  const { iban, ops } = useApp()
  const [st, setSt] = useState({ data: null, error: null, loading: true }), [n, setN] = useState(0)
  useEffect(() => {
    let dead = false
    runOp(iban, 'origenes_ver').then((d) => !dead && setSt({ data: d, error: null, loading: false })).catch((e) => !dead && setSt({ data: null, error: e, loading: false }))
    return () => { dead = true }
  }, [iban, n])
  const rows = list(st.data, 'origenes')
  const reload = () => setN((x) => x + 1)
  return (
    <div className="stack">
      <p className="muted">Solo las webs de esta lista pueden abrir tu ventana de pago. Al solicitar un dominio queda <b>pendiente</b> hasta que la entidad lo aprueba.</p>
      <div className="actgrid"><OpBtn id="origen_pedir" primary icon="plus" label="Añadir mi dominio" onDone={reload} /></div>
      <ErrorBox error={st.error} onRetry={reload} />
      {st.loading && <Skel n={2} />}
      {!st.loading && !st.error && <Table rows={rows} rowActions={ops.some((o) => o.id === 'origen_retirar') ? (r) => <OpBtn id="origen_retirar" small icon="trash" label="Retirar" prefill={{ origen: r.origin || r.origen }} onDone={reload} /> : undefined} />}
    </div>
  )
}

/* ───────────── Claves y avisos (solo entidad) ───────────── */
function Keys() {
  const { ops } = useApp(); const def = (id) => ops.find((o) => o.id === id)
  return (
    <div className="stack">
      <section><h3 className="sub">Claves de API</h3>
        <p className="muted s">La clave la usa tu <b>servidor</b> (nunca el navegador). Para una web basta el permiso <code className="mono">checkout:crear</code>.</p>
        <div className="actgrid"><OpBtn id="cliente_crear" primary icon="plus" label="Crear clave para una web" prefill={{ permisos: 'checkout:crear' }} /></div>
        {def('clientes_ver') && <Read op={def('clientes_ver')} title="Claves de la entidad" />}</section>
      <section><h3 className="sub">Avisos de pago (webhooks)</h3>
        <p className="muted s">El banco avisa a tu servidor cuando el cliente recibe su código (<code className="mono">checkout.codigo</code>) y cuando paga (<code className="mono">checkout.pagado</code>).</p>
        <div className="actgrid"><OpBtn id="webhook_alta" primary icon="plus" label="Añadir aviso" prefill={{ eventos: 'checkout.pagado' }} /></div>
        {def('webhooks_ver') && <Read op={def('webhooks_ver')} title="Avisos configurados" />}
        {def('webhook_entregas') && <Read op={def('webhook_entregas')} title="Últimas entregas" />}</section>
    </div>
  )
}

/* ───────────── Código ───────────── */
function Code() {
  const { iban, api } = useApp()
  const [origins, setOrigins] = useState([]), [lang, setLang] = useState('node')
  const [f, setF] = useState({ origin: '', ret: '', cancel: '', prefix: 'Pedido ', webhook: '' })
  useEffect(() => {
    runOp(iban, 'origenes_ver').then((d) => { const a = list(d, 'origenes').filter((o) => /aprob/i.test(o.estado || '')).map((o) => o.origin || o.origen); setOrigins(a); setF((x) => ({ ...x, origin: x.origin || a[0] || '' })) }).catch(() => {})
  }, [iban])
  const base = f.origin || 'https://tu-web.com'
  const code = useMemo(() => snippets({ api: api || 'https://placetaone.vercel.app/api/v1', origin: base, iban, ret: f.ret || base + '/gracias', cancel: f.cancel || base + '/carrito', prefix: f.prefix, webhook: f.webhook || base + '/webhooks/placeta' }), [api, base, iban, f.ret, f.cancel, f.prefix, f.webhook])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const items = [['node', 'Node.js'], ['php', 'PHP'], ['curl', 'cURL'], ['hook', 'Webhook'], ['html', 'Botón HTML']]
  return (
    <div className="stack">
      <div className="field-row">
        <label>Dominio de tu web{origins.length ? <select value={f.origin} onChange={set('origin')}>{origins.map((o) => <option key={o}>{o}</option>)}</select> : <input value={f.origin} onChange={set('origin')} placeholder="https://tu-web.com" className="mono" />}</label>
        <label>Cuenta que cobra<input value={iban} readOnly className="mono" /></label>
      </div>
      <div className="field-row">
        <label>URL de vuelta tras pagar<input value={f.ret} onChange={set('ret')} placeholder={base + '/gracias'} className="mono" /></label>
        <label>URL si cancela<input value={f.cancel} onChange={set('cancel')} placeholder={base + '/carrito'} className="mono" /></label>
      </div>
      <Tabs value={lang} onChange={setLang} items={items} label="Lenguaje" />
      <div className="codebox"><div className="codebar"><span className="s muted">{items.find((i) => i[0] === lang)[1]}</span><CopyBtn text={code[lang]} label="Copiar código" /></div><pre className="mono"><code>{code[lang]}</code></pre></div>
      <p className="muted s"><Icon n="info" size={14} /> Plantillas sin claves: leen <span className="mono">PLACETA_API_KEY</span> y <span className="mono">PLACETA_API_SECRET</span> del entorno de tu servidor. El importe siempre lo calcula tu servidor, nunca el navegador.</p>
    </div>
  )
}

/* ───────────── Pagos ───────────── */
function Pay({ inst, has }) {
  const { iban, ops } = useApp(); const def = (id) => ops.find((o) => o.id === id)
  const [res, setRes] = useState(null)
  return (
    <div className="stack">
      <section><h3 className="sub">Pago de prueba</h3>
        <p className="muted s">Crea un pago real desde aquí y ábrelo para ver tu ventana con tu marca. Usa un dominio ya aprobado.</p>
        <div className="actgrid"><OpBtn id="checkout_crear" primary icon="plus" label="Crear pago de prueba" prefill={{ client_ref: 'prueba-' + Date.now().toString(36), minutos: '15' }} onDone={(d) => setRes(d)} /></div>
        {res?.url && <PayStatus compact state="pending" title="Pago de prueba creado" text="Esperando a que alguien lo pague en tu ventana de pago." />}
        {res?.url && <div className="status-card"><div className="status-top"><div><small className="muted">Ventana de pago</small><b className="mono" style={{ wordBreak: 'break-all' }}>{res.url}</b></div><Badge s="pending">Pendiente</Badge></div>
          <div className="sheet-f" style={{ justifyContent: 'flex-start' }}><CopyBtn text={res.url} label="Copiar enlace" /><a className="chipbtn" href={res.url} target="_blank" rel="noopener noreferrer">Abrir<Icon n="link" size={14} /></a></div></div>}</section>
      {inst && has('checkouts_ver') && <Read op={def('checkouts_ver')} title="Pagos recibidos" />}
      {inst && has('pagos_ver') && <section><h3 className="sub">Pagos pendientes de confirmación del banco</h3><div className="actgrid"><OpBtn id="pagos_canjear" small icon="search" /></div><Read op={def('pagos_ver')} title="Pendientes" /></section>}
    </div>
  )
}

/* ───────────── Tasas y reglas (entidad) ───────────── */
function Rules() {
  const { ops } = useApp(); const def = (id) => ops.find((o) => o.id === id)
  return (
    <div className="stack">
      <section><h3 className="sub">Producto y comisiones</h3>
        <div className="actgrid"><OpBtn id="pasarela_fijar" small icon="plus" /><OpBtn id="comisiones_fijar" small icon="plus" /><OpBtn id="restr_fijar" small icon="shield" /><OpBtn id="tasa_crear" small icon="plus" /></div></section>
      {['pasarela_ver', 'comisiones_ver', 'restr_ver', 'tasas_ver'].map((id) => def(id) && <Read key={id} op={def(id)} />)}
    </div>
  )
}
