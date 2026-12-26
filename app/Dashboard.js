'use client'
import { PLAY_URL } from '../lib/store'
import { Brand, Mark } from './components/Brand'
import { useCallback, useEffect, useRef, useState } from 'react'
import { api, store } from '../lib/client'
import { account, tone, list, eur } from '../lib/shape'
import { useInstall, useOnline, usePullToRefresh } from '../lib/pwa'
import { AppCtx, useApp, Icon, Modal, Spinner, ErrorBox } from './components/ui'
import { BrandLoader } from './components/PayStatus'
import Overview from './components/Overview'
import Movements from './components/Movements'
import Transfers from './components/Transfers'
import Cards from './components/Cards'
import VidaLaboral from './components/VidaLaboral'
import Becas from './components/Becas'
import Familia from './components/Familia'
import Receipts from './components/Receipts'
import Plans from './components/Plans'
import Notifications from './components/Notifications'
import Security from './components/Security'
import Integration from './components/Integration'
import Documents from './components/Documents'
import Alta from './components/Alta'
import Console from './components/Console'
import Org from './components/Org'
import Budgets from './components/Budgets'
import Payroll from './components/Payroll'
import Bonos from './components/Bonos'
import Loterias from './components/Loterias'
import Cargo from './components/Cargo'
import Help from './components/Help'
import Services from './components/Services'
import NfcPay from './components/NfcPay'
import { soundEnabled, setSound } from '../lib/sound'
import { useIsApp, detectApp } from '../lib/appenv'
import { kindOf, HIDE, OPS_LABEL } from '../lib/kinds'
import { TransferModal, DetailModal } from './components/Modals'
import { sincronizar } from '../lib/archivo'

const VIEWS = {
  overview:      { slug: 'inicio',         label: 'Inicio',         icon: 'home',    C: Overview },
  movements:     { slug: 'movimientos',    label: 'Movimientos',    icon: 'list',    C: Movements },
  transfers:     { slug: 'transferencias', label: 'Transferencias', icon: 'swap',    C: Transfers },
  cards:         { slug: 'tarjetas',       label: 'Tarjetas',       icon: 'card',    C: Cards },
  gateway:       { slug: 'pasarela',       label: 'Pasarela de pago', icon: 'bag',   C: Integration },
  documents:     { slug: 'documentos',     label: 'Documentos',     icon: 'doc',     C: Documents },
  receipts:      { slug: 'recibos',        label: 'Recibos',        icon: 'receipt', C: Receipts },
  plans:         { slug: 'planes',         label: 'Planes y ayudas', icon: 'gift',   C: Plans },
  cargo:         { slug: 'cargo',          label: 'Por tu cargo',   icon: 'building', C: Cargo, need: 'cargo' },
  bonos:         { slug: 'bonos',          label: 'Bonos',          icon: 'gift',    C: Bonos },
  loterias:      { slug: 'loterias',       label: 'Loterías',       icon: 'gift',    C: Loterias },
  org:           { slug: 'organigrama',    label: 'Organigrama',    icon: 'tree',    C: Org,         need: 'op:org_ver' },
  budgets:       { slug: 'presupuestos',   label: 'Presupuestos',   icon: 'pie',     C: Budgets,     need: 'op:pres_ver' },
  familia:       { slug: 'familia',        label: 'Mis hijos',      icon: 'users',   C: Familia,     need: 'menores' },
  becas:         { slug: 'becas',          label: 'Becas',          icon: 'gift',    C: Becas },
  laboral:       { slug: 'vida-laboral',   label: 'Vida laboral',   icon: 'users',   C: VidaLaboral },
  payroll:       { slug: 'nominas',        label: 'Nóminas',        icon: 'users',   C: Payroll },
  ops:           { slug: 'entidad',        label: 'Entidad',        icon: 'users',   C: Console,     need: 'ops' },
  nfc:           { slug: 'nfc',            label: 'Cobrar con NFC', icon: 'nfc',     C: NfcPay,      need: 'op:cargo_crear' },
  services:      { slug: 'productos',      label: 'Productos',      icon: 'wallet',  C: Services },
  help:          { slug: 'ayuda',          label: 'Ayuda',          icon: 'help',    C: Help },
  notifications: { slug: 'avisos',         label: 'Avisos',         icon: 'bell',    C: Notifications },
  security:      { slug: 'seguridad',      label: 'Seguridad',      icon: 'lock',    C: Security },
}
// Menú lateral agrupado: lo de cada día a la vista; el resto, plegado en dos grupos. Ayuda, avisos y seguridad quedan abajo.
const GROUPS = [
  ['main', null, ['overview', 'movements', 'transfers', 'cards']],
  ['dinero', 'Mi dinero', ['familia', 'bonos', 'plans', 'becas', 'loterias', 'payroll', 'laboral']],
  ['gestion', 'Gestión', ['services', 'documents', 'cargo', 'gateway', 'nfc', 'org', 'budgets', 'ops']],
]
const FOOT = ['help', 'notifications', 'security']
function BootShell() { // esqueleto con la forma de la app mientras llegan los datos: las barras no «saltan»
  return (
    <div className="shell boot" role="status" aria-label="Abriendo tu banca">
      <aside className="rail"><Brand />{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="sk boot-nav" />)}</aside>
      <div className="main">
        <header className="topbar"><span className="sk boot-t" /></header>
        <div className="sk-page"><span className="sk" style={{ height: 150, borderRadius: 28 }} /><span className="sk" style={{ height: 64, borderRadius: 99 }} /><span className="sk" style={{ height: 190 }} /></div>
      </div>
      <nav className="tabbar boot-bar" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="sk boot-tab" />)}</nav>
    </div>
  )
}
const ALIAS = { solicitar: 'productos' } // enlaces antiguos
const parseHash = () => { const h = (typeof location !== 'undefined' ? location.hash : '').replace(/^#\/?/, '').split('/'); const slug = ALIAS[h[0]] || h[0]; return { v: Object.keys(VIEWS).find((k) => VIEWS[k].slug === slug) || 'overview', sub: h[1] || '' } }

export default function Dashboard({ name }) {
  const [raw, setRaw] = useState(null), [iban, setIbanS] = useState(''), [info, setInfo] = useState(null), [unread, setUnread] = useState(0)
  const [tick, setTick] = useState(0), [view, setView] = useState('overview'), [modal, setModal] = useState(null)
  const [toastMsg, setToastMsg] = useState(''), [loadErr, setLoadErr] = useState(null)
  const [hide, setHide] = useState(false), [grp, setGrp] = useState({})
  const [noInstall, setNoInstall] = useState(true), [snd, setSnd] = useState(true)
  const lastSync = useRef(Date.now()), toastT = useRef(null)
  const [opsInfo, setOpsInfo] = useState(null), [sub, setSub] = useState(''), [hint, setHint] = useState(null)
  const isApp = useIsApp()
  // La sección «Por tu cargo» solo aparece si el banco devuelve alguna cuenta (con un Plone anterior a 0110 se oculta).
  const [hayCargo, setHayCargo] = useState(false), [hayMenores, setHayMenores] = useState(false)
  useEffect(() => { api('menores').then((d) => setHayMenores(!!d?.menores?.length)).catch(() => setHayMenores(false)) }, [tick])
  useEffect(() => {
    // Quien ya es titular de la cuenta de su entidad no la ve «por cargo», pero sí puede tener gastos o nóminas.
    Promise.all(['cargo', 'cargo/gastos', 'cargo/nominas', 'cargo/gestion'].map((p) => api(p).catch(() => null)))
      .then(([c, g, n, m]) => setHayCargo(!!(c?.cuentas?.length || g?.gastos?.length || g?.unidades?.length || n?.nominas?.length || m?.entidades?.length)))
  }, [tick])

  const toast = useCallback((m) => { setToastMsg(m); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToastMsg(''), 3200) }, [])
  const setIban = useCallback((i) => { setIbanS(i); store.set('pz:iban', i) }, [])
  const accounts = (raw || []).map((a) => account(a))

  // Cuentas del usuario (las decide el banco) + datos de la sesión + avisos sin leer.
  const loadAccounts = useCallback(async (prefer) => {
    try {
      const d = await api('accounts'), l = list(d, 'cuentas')
      setRaw(l); setLoadErr(null)
      setIbanS((cur) => { const ok = (i) => l.some((a) => a.iban === i); return prefer && ok(prefer) ? prefer : ok(cur) ? cur : ok(store.get('pz:iban', '')) ? store.get('pz:iban', '') : l[0]?.iban || '' })
    } catch (e) { setLoadErr(e); setRaw((r) => r || []) }
  }, [])
  const loadUnread = useCallback(() => { api('notifications?solo_nuevas=1&limite=200').then((d) => setUnread(list(d, 'notificaciones').length)).catch(() => {}) }, [])

  useEffect(() => {
    setHide(store.get('pz:hide', false))
    setGrp(store.get('pz:nav', {}))
    { const p = parseHash(); const last = store.get('pz:last', ''); if (!location.hash && detectApp() && VIEWS[last] && last !== 'receipts') { setView(last); history.replaceState(null, '', '#/' + VIEWS[last].slug) } else { setView(p.v); setSub(p.sub) } } setSnd(soundEnabled()); setNoInstall(store.get('pz:noinstall', false))
    const onHash = () => { const p = parseHash(); setView(p.v); setSub(p.sub); setHint(null) }
    window.addEventListener('hashchange', onHash)
    loadAccounts(); loadUnread(); api('info').then(setInfo).catch(() => {})
    return () => window.removeEventListener('hashchange', onHash)
  }, [loadAccounts, loadUnread])

  useEffect(() => { store.set('pz:hide', hide) }, [hide])
  useEffect(() => { sincronizar(name) }, [name]) // archiva en la entidad los contratos que queden solo en este navegador

  const bump = useCallback(() => setTick((t) => t + 1), [])
  const bumpAll = useCallback(() => { lastSync.current = Date.now(); setTick((t) => t + 1); loadAccounts(); loadUnread() }, [loadAccounts, loadUnread])

  // Al volver a la pestaña tras un rato, se refresca todo.
  const bumpRef = useRef(bumpAll); bumpRef.current = bumpAll
  useEffect(() => {
    const f = () => { if (document.visibilityState === 'visible' && Date.now() - lastSync.current > 60000) bumpRef.current() }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])

  const go = useCallback((v, o = {}) => { setView(v); setSub(o.sub || ''); setHint(o.tab ? { tab: o.tab } : null); setModal(null); history.replaceState(null, '', '#/' + VIEWS[v].slug + (o.sub ? '/' + o.sub : '')); window.scrollTo({ top: 0 }) }, [])
  const afterOpen = useCallback(async (newIban) => {
    await loadAccounts(newIban); bump(); setModal(null); go('overview'); toast('Cuenta abierta')
  }, [loadAccounts, bump, go, toast])

  const inst = useInstall(), online = useOnline()
  const { pull, busy: pulling } = usePullToRefresh(bumpAll, !!modal)
  // Dentro de la app (Android o instalada) nunca se ofrece instalar.
  const installable = !isApp && !inst.standalone
  const install = async () => { if (!(await inst.prompt())) setModal({ t: 'install' }) }
  const closeModal = useCallback(() => setModal(null), [])
  const cur = accounts.find((a) => a.iban === iban)
  const can = useCallback((p) => p === 'gestion' ? !!opsInfo : !info || !Array.isArray(info.permisos) || info.permisos.includes(p), [info, opsInfo])

  const ctx = {
    isApp, ops: opsInfo?.ops || [], opsKind: opsInfo?.kind || '', api: opsInfo?.api || '',
    sub, hint, name, accounts, ibans: accounts.map((a) => a.iban), iban, setIban, info, can, unread, tick, bump, bumpAll, toast, go, afterOpen,
    openTransfer: (preset) => setModal({ t: 'transfer', preset }),
    openAlta: (mode = 'producto') => setModal({ t: 'alta', mode }),
    openAccount: () => setModal({ t: 'alta', mode: 'cuenta' }),
    openDetail: (title, item, opts = {}) => setModal({ t: 'detail', title, item, ...opts }),
  }

  const kind = kindOf(cur?.raw)
  // La gestión depende de la cuenta activa: solo si eres su titular o cotitular y su tipo tiene funciones (lo decide el servidor).
  useEffect(() => {
    if (!iban) { setOpsInfo(null); return }
    let on = true
    fetch('/api/ops?iban=' + encodeURIComponent(iban), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => (d && d.none ? null : d)).then((d) => on && setOpsInfo(d)).catch(() => on && setOpsInfo(null))
    return () => { on = false }
  }, [iban, tick])
  useEffect(() => { if (raw !== null) store.set('pz:last', view) }, [view, raw])
  const toggleGrp = (id, open) => setGrp((g) => { const n = { ...g, [id]: !open }; store.set('pz:nav', n); return n })
  const lab = (k) => (k === 'ops' ? OPS_LABEL[kind] || VIEWS.ops.label : VIEWS[k].label)
  const nav = Object.entries(VIEWS).filter(([k, v]) => !(HIDE[kind] || []).includes(k) && (k !== 'receipts') && (k !== 'nfc' || isApp) && (!v.need || (v.need === 'cargo' ? hayCargo : v.need === 'menores' ? hayMenores : v.need === 'ops' ? !!opsInfo : !!opsInfo?.ops?.some((o) => o.id === v.need.slice(3)))))
  const mobileMain = ['overview', 'movements', 'transfers', 'cards']
  const needsAccount = !accounts.length && !['notifications', 'security'].includes(view)
  const Vk = (nav.some(([k]) => k === view) || view === 'receipts') ? view : 'overview'
  const SECONDARY = ['help', 'services']
  const V = VIEWS[Vk]
  const navBtn = ([k, v]) => <button key={k} className={'nav' + (view === k ? ' on' : '')} aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}><Icon n={v.icon} size={20} />{lab(k)}{k === 'notifications' && unread > 0 && <span className="nav-n">{unread}</span>}</button>

  if (raw === null) return <BootShell />

  return (
    <AppCtx.Provider value={ctx}>
      <div className="shell" data-hide={hide ? '1' : '0'} data-view={Vk}>
        {(pull > 0 || pulling) && <div className="ptr" style={{ transform: `translate(-50%, ${pulling ? 14 : pull - 44}px)`, opacity: pulling ? 1 : Math.min(1, pull / 60) }} aria-hidden="true"><span className={pulling ? 'spin' : ''} style={pulling ? undefined : { display: 'inline-block', transform: `rotate(${pull * 4}deg)` }}><Icon n="refresh" size={20} /></span></div>}
        <aside className="rail">
          <Brand />
          <nav aria-label="Principal">
            {GROUPS.map(([id, title, keys]) => {
              const items = nav.filter(([k]) => keys.includes(k))
              if (!items.length) return null
              const open = !title || (id in grp ? grp[id] : items.some(([k]) => k === view))
              return (
                <div className="grp" key={id}>
                  {title && <button className="grp-h" aria-expanded={open} onClick={() => toggleGrp(id, open)}>{title}<Icon n="chev" size={16} /></button>}
                  <div className="grp-b" hidden={!open}>{items.map(navBtn)}</div>
                </div>
              )
            })}
          </nav>
          <div className="rail-f">
            {nav.filter(([k]) => FOOT.includes(k)).map(navBtn)}
            <div className="who"><span className="avatar">{String(name).slice(0, 1).toUpperCase()}</span><span className="who-n">{name}</span><button className="icon-btn" aria-label={snd ? 'Silenciar sonidos' : 'Activar sonidos'} title={snd ? 'Sonidos: sí' : 'Sonidos: no'} onClick={() => { setSound(!snd); setSnd(!snd) }}><Icon n={snd ? 'volume' : 'volumeoff'} size={18} /></button><form method="post" action="/api/auth/logout" style={{ display: 'contents' }}><button className="icon-btn" aria-label="Salir" title="Salir"><Icon n="logout" size={18} /></button></form></div>
          </div>
        </aside>

        <div className="main">
          <header className="topbar">
            <Mark size={40} className="top-mark" /><div className="top-t"><span className="top-eyebrow">Hola, {String(name).split(' ')[0]}</span><h1>{lab(Vk)}</h1></div>
            <div className="top-a">
              {!!accounts.length && (
                <button type="button" className={'acsel tone-' + tone(cur)} onClick={() => setModal({ t: 'accounts' })} aria-haspopup="dialog" aria-label={'Cambiar de cuenta. Activa: ' + (cur?.name || '') + ' ' + iban}>
                  <i className="swatch" aria-hidden="true" />
                  <span className="acsel-t"><b>{cur?.name}</b><small className="mono">{iban}</small></span>
                  {cur && <strong className="sens">{eur(cur.balance, cur.currency)}</strong>}
                  <Icon n="chev" size={16} />
                </button>
              )}
              <button className="icon-btn round" onClick={() => setHide(!hide)} aria-pressed={hide} aria-label={hide ? 'Mostrar saldos' : 'Ocultar saldos'} title={hide ? 'Mostrar saldos' : 'Ocultar saldos'}><Icon n={hide ? 'eyeoff' : 'eye'} size={19} /></button>
              <button className="icon-btn round" onClick={bumpAll} aria-label="Actualizar" title="Actualizar"><Icon n="refresh" size={19} /></button>
            </div>
          </header>

          {!online && <div className="offline" role="status"><Icon n="alert" size={16} />Sin conexión. Los datos mostrados pueden estar desactualizados y no podrás enviar dinero.</div>}
          {installable && !noInstall && (
            <div className="install">
              <span className="install-i"><Icon n="download" size={20} /></span>
              <span><b>Instala la app</b><small>Ábrela a pantalla completa desde tu inicio.</small></span>
              <button className="btn primary" onClick={install}>{inst.can ? 'Instalar' : 'Cómo'}</button>
              <button className="icon-btn" aria-label="No volver a mostrar" onClick={() => { setNoInstall(true); store.set('pz:noinstall', true) }}><Icon n="x" size={18} /></button>
            </div>
          )}
          <main id="content">
            <ErrorBox error={loadErr} />
            {needsAccount ? <Onboarding /> : <V.C key={view} />}
          </main>
          <footer className="foot">
            <div><Brand /><p>Tu banca de siempre, con la calma de hoy. Cuentas, tarjetas, transferencias y pagos en un único sitio.</p></div>
            <div><h4>Tu banca</h4><a href="#/transferencias">Transferencias</a><a href="#/tarjetas">Tarjetas</a><a href="#/documentos">Documentos</a><a href="#/productos">Productos</a></div>
            <div><h4>Seguridad</h4><p>Conexión cifrada</p><p>Operaciones sin duplicados</p><a href="#/seguridad">Revisar mi seguridad</a></div>
            <div><h4>Ayuda</h4><a href="#/ayuda">Centro de ayuda</a><a href="/legal/terminos">Términos y condiciones</a><a href="/legal/privacidad">Privacidad</a></div>
            <div><h4>Cuenta</h4><a href="#/avisos">Avisos</a>{!isApp && <a href={PLAY_URL} target="_blank" rel="noopener noreferrer">App en Google Play</a>}<form method="post" action="/api/auth/logout"><button className="link-btn">Cerrar sesión</button></form></div>
            <div className="copy">© {new Date().getFullYear()} Banco del Grupo de La Placeta · Operada sobre Placeta One</div>
          </footer>
        </div>

        <nav className="tabbar" aria-label="Principal">
          {mobileMain.map((k) => <button key={k} className={view === k ? 'on' : ''} aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}><Icon n={VIEWS[k].icon} size={22} /><span>{VIEWS[k].label.replace('Transferencias', 'Enviar')}</span></button>)}
          <button className={!mobileMain.includes(view) ? 'on' : ''} onClick={() => setModal({ t: 'more' })}><Icon n="dots" size={22} /><span>Más</span>{unread > 0 && <span className="nav-n">{unread}</span>}</button>
        </nav>

        {modal?.t === 'transfer' && <TransferModal preset={modal.preset} onClose={closeModal} />}
        {modal?.t === 'alta' && <Alta mode={modal.mode} onClose={closeModal} />}
        {modal?.t === 'detail' && <DetailModal title={modal.title} item={modal.item} onClose={closeModal} />}
        {modal?.t === 'accounts' && (
          <Modal title="Elige una cuenta" onClose={closeModal}>
            <ul className="rows aclist">
              {accounts.map((a) => (
                <li key={a.iban}><button type="button" className={'row tone-' + tone(a) + (a.iban === iban ? ' on' : '')} aria-current={a.iban === iban ? 'true' : undefined} onClick={() => { setIban(a.iban); closeModal() }}>
                  <i className="swatch" aria-hidden="true" />
                  <span className="row-m"><b>{a.name}</b><small className="mono">{a.iban}</small></span>
                  <strong className="amt sens">{eur(a.balance, a.currency)}</strong>
                  <span className="ac-ok" aria-hidden="true">{a.iban === iban && <Icon n="check" size={16} />}</span>
                </button></li>
              ))}
            </ul>
            {can('me:contratar') && <div className="sheet-f"><button className="btn" onClick={() => setModal({ t: 'alta', mode: 'producto' })}><Icon n="plus" size={18} />Abrir cuenta nueva</button></div>}
          </Modal>
        )}
        {modal?.t === 'more' && (
          <Modal title="Más" onClose={closeModal}>
            <ul className="rows">
              {[...GROUPS.slice(1), ['pie', 'Ayuda y cuenta', FOOT]].map(([id, title, keys]) => {
                const items = nav.filter(([k]) => keys.includes(k) && !mobileMain.includes(k))
                return items.length ? [<li key={id + 'h'} className="rows-h">{title}</li>, ...items.map(([k, v]) => <li key={k}><button className="row" onClick={() => go(k)}><span className="dot in"><Icon n={v.icon} size={18} /></span><span className="row-m"><b>{lab(k)}</b>{k === 'notifications' && unread > 0 && <small>{unread} sin leer</small>}</span></button></li>)] : null
              })}
              <li><button className="row" onClick={() => { setSound(!snd); setSnd(!snd) }}><span className="dot in"><Icon n={snd ? 'volume' : 'volumeoff'} size={18} /></span><span className="row-m"><b>Sonidos</b><small>{snd ? 'Activados' : 'Silenciados'}</small></span></button></li>
              {!isApp && <li><a className="row" href={PLAY_URL} target="_blank" rel="noopener noreferrer"><span className="dot in"><Icon n="phone" size={18} /></span><span className="row-m"><b>App para Android</b><small>Disponible en Google Play</small></span></a></li>}
              {installable && <li><button className="row" onClick={install}><span className="dot in"><Icon n="download" size={18} /></span><span className="row-m"><b>Instalar app</b><small>Pantalla completa, sin barra del navegador</small></span></button></li>}
              <li><form method="post" action="/api/auth/logout"><button className="row"><span className="dot out"><Icon n="logout" size={18} /></span><span className="row-m"><b>Salir</b><small>{name}</small></span></button></form></li>
            </ul>
          </Modal>
        )}
        {modal?.t === 'install' && (
          <Modal title="Instalar La Placeta" onClose={closeModal}>
            {inst.ios ? (
              <ol className="howto"><li>Abre esta página en <b>Safari</b>.</li><li>Pulsa <b>Compartir</b> <Icon n="up" size={16} /> en la barra inferior.</li><li>Elige <b>Añadir a pantalla de inicio</b>.</li><li>Pulsa <b>Añadir</b>. Se abrirá como una app.</li></ol>
            ) : (
              <ol className="howto"><li>Abre el menú del navegador (<b>⋮</b> o <b>Compartir</b>).</li><li>Pulsa <b>Instalar aplicación</b> o <b>Añadir a la pantalla de inicio</b>.</li><li>Confirma. Se abrirá a pantalla completa.</li></ol>
            )}
            <div className="sheet-f"><button className="btn primary" onClick={closeModal}>Entendido</button></div>
          </Modal>
        )}
        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      </div>
    </AppCtx.Provider>
  )
}

function Onboarding() {
  const { openAccount, can } = useApp()
  return (
    <section className="panel onboard">
      <div className="onboard-i"><Icon n="card" size={30} /></div>
      <h2>Aún no tienes cuentas en esta entidad</h2>
      <p className="muted">Abre tu primera cuenta personal en un paso. Después podrás enviar dinero, pedir tarjetas y mucho más.</p>
      {can('me:contratar') ? <button className="btn primary big" onClick={openAccount}><Icon n="plus" size={18} />Abrir mi primera cuenta</button> : <ErrorBox error={{ message: 'Tu sesión no puede contratar productos.' }} />}
    </section>
  )
}
