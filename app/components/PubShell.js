import { Brand } from './Brand'
// Marco de las páginas públicas (ayuda y legales): cabecera de marca + pie con enlaces.
export default function PubShell({ children, back }) {
  return (
    <div className="pubhelp">
      <header className="site-nav">
        <Brand href="/" />
        <nav aria-label="Principal"><a href="/ayuda">Ayuda</a><a className="btn primary" href="/api/auth/login">Banca online</a></nav>
      </header>
      {back && <a className="link back" href={back.href}>← {back.label}</a>}
      <main>{children}</main>
      <footer className="foot" style={{ marginTop: 40 }}>
        <div><h4>Ayuda</h4><a href="/ayuda">Centro de ayuda</a><a href="/ayuda/codigos-de-error">Códigos de error</a></div>
        <div><h4>Legal</h4><a href="/legal/terminos">Términos y condiciones</a><a href="/legal/privacidad">Privacidad</a><a href="/legal/aviso-legal">Aviso legal</a><a href="/legal/cookies">Cookies</a><a href="/legal/seguridad">Seguridad y fraude</a><a href="/legal/reclamaciones">Reclamaciones</a><a href="/legal/accesibilidad">Accesibilidad</a></div>
        <div className="copy">© {new Date().getFullYear()} Banca La Placeta · Operada sobre Placeta One</div>
      </footer>
    </div>
  )
}
