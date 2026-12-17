import { Brand } from './Brand'
// Cabecera, pie y barra inferior de móvil compartidos por la portada, la ayuda y los textos legales:
// son los mismos en todas las páginas públicas y no cambian al navegar.
const I = (d) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>

export function SiteHeader({ current }) {
  const a = (href, label, key) => <a href={href} aria-current={current === key ? 'page' : undefined}>{label}</a>
  return (
    <header className="site-nav">
      <Brand href="/" />
      <nav aria-label="Principal">
        {a('/#producto', 'Producto')}{a('/#servicios', 'Servicios')}{a('/#seguridad', 'Seguridad')}{a('/ayuda', 'Ayuda', 'ayuda')}
        <a className="btn primary" href="/api/auth/login">Entrar</a>
      </nav>
    </header>
  )
}

export function SiteFooter({ go = 'Entrar con PlacetaID', inApp = false, playUrl }) {
  return (
    <footer className="foot">
      <div><Brand /><p>Tu banco de siempre, con la calma de hoy.</p></div>
      <div><h4>Producto</h4><a href="/#producto">Qué incluye</a><a href="/#seguridad">Seguridad</a><a href="/#preguntas">Preguntas frecuentes</a></div>
      <div><h4>Ayuda</h4><a href="/ayuda">Centro de ayuda</a><a href="/ayuda/codigos-de-error">Códigos de error</a><a href="/legal/terminos">Términos y condiciones</a><a href="/legal/privacidad">Privacidad</a></div>
      <div><h4>Legal</h4><a href="/legal/aviso-legal">Aviso legal</a><a href="/legal/cookies">Cookies</a><a href="/legal/seguridad">Seguridad y fraude</a><a href="/legal/reclamaciones">Reclamaciones</a><a href="/legal/accesibilidad">Accesibilidad</a></div>
      <div><h4>Acceso</h4><a href="/api/auth/login">{go}</a>{!inApp && playUrl && <a href={playUrl} target="_blank" rel="noopener noreferrer">App en Google Play</a>}</div>
      <div className="copy">© {new Date().getFullYear()} Banco del Grupo de La Placeta · Operada sobre Placeta One</div>
    </footer>
  )
}

// Solo en móvil: barra inferior fija con las tres cosas que se buscan en una web pública.
export function PubTabbar({ current }) {
  const t = (href, label, d, key) => <a href={href} className={current === key ? 'on' : ''} aria-current={current === key ? 'page' : undefined}>{I(d)}<span>{label}</span></a>
  return (
    <nav className="pub-tabbar" aria-label="Navegación">
      {t('/', 'Inicio', 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z', 'inicio')}
      {t('/ayuda', 'Ayuda', 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5M12 17.5h.01', 'ayuda')}
      {t('/legal/terminos', 'Legal', 'M12 3v18M5 7h14M5 7l-3 8a4 4 0 0 0 6 0zM19 7l-3 8a4 4 0 0 0 6 0z', 'legal')}
      <a className="pt-go" href="/api/auth/login">{I('M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3')}<span>Entrar</span></a>
    </nav>
  )
}
