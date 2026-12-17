import { Mark } from './Brand'
// Portada para móvil (≤900px): parece una app, no una web adaptada. Promos y noticias junto al botón de iniciar sesión.
// Solo se ve en pantallas pequeñas (CSS). Textos en lib/news.js.
import { PROMOS, NEWS } from '../../lib/news'
import { PLAY_URL } from '../../lib/store'

const I = (d, s = 22) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
const HELP = 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5M12 17.5h.01'
const ARROW = 'M5 12h14M13 6l6 6-6 6'

export default function AppHome({ go, err, inApp }) {
  return (
    <div className="app-home">
      <header className="ah-top"><Mark size={38} /><b>La Placeta</b><a className="ah-ico" href="/ayuda" aria-label="Ayuda">{I(HELP)}</a></header>
      <main className="ah-main">
        <section className="ah-hero" aria-label="Acceso">
          <p>Banco de La Placeta</p>
          <h1>Tu dinero,<br />a tu ritmo</h1>
          <svg className="ah-chart" viewBox="0 0 320 90" preserveAspectRatio="none" aria-hidden="true">
            <path className="ah-area" d="M0 70 C30 66 50 42 80 46 S130 74 160 52 S220 14 250 26 S300 20 320 8 V90 H0Z" />
            <path className="ah-line" pathLength="1" d="M0 70 C30 66 50 42 80 46 S130 74 160 52 S220 14 250 26 S300 20 320 8" />
            <circle className="ah-dot" cx="318" cy="8" r="5" />
          </svg>
          {err && <div className="err" role="alert">{err}</div>}
        </section>

        {!inApp && (
          <a className="ah-play" href={PLAY_URL} target="_blank" rel="noopener noreferrer">
            <span>{I('M12 3v12m0 0l-4-4m4 4l4-4M5 21h14')}</span>
            <div><b>Descarga la app</b><small>Disponible en Google Play</small></div>
            {I(ARROW, 18)}
          </a>
        )}

        <section aria-label="Promociones">
          <h2 className="ah-h">Para ti</h2>
          <div className="ah-news ah-promos">
            {PROMOS.map((p) => (
              <a key={p.id} href={p.href} className={'ah-promo tone-' + p.tone}>
                <span className="ah-tag">{p.tag}</span>
                <b>{p.title}</b>
                <small>{p.text}</small>
                <span className="ah-cta-l">{p.cta}{I(ARROW, 16)}</span>
              </a>
            ))}
          </div>
        </section>

        <section aria-label="Noticias">
          <h2 className="ah-h">Noticias</h2>
          <ul className="ah-list">
            {NEWS.map((n) => (
              <li key={n.id}><a href={n.href}>
                <span className="ah-nmeta"><i>{n.tag}</i><time>{n.date}</time></span>
                <b>{n.title}</b>
                <small>{n.text}</small>
              </a></li>
            ))}
          </ul>
        </section>

        <p className="ah-legal"><a href="/ayuda">Ayuda</a> · <a href="/legal/terminos">Términos</a> · <a href="/legal/privacidad">Privacidad</a></p>
      </main>
      <div className="ah-cta"><a className="btn primary big" href="/api/auth/login">{go}</a></div>
    </div>
  )
}
