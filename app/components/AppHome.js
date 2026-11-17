// Portada para móvil (≤900px): parece una app, no una web adaptada. Solo se ve en pantallas pequeñas (CSS).
const I = (d, s = 22) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>

const NEWS = [
  { t: 'Paga por NFC', d: 'Acerca tu tarjeta al terminal y listo.', i: 'M6 8.3a8 8 0 0 1 0 7.4M10 5.7a12 12 0 0 1 0 12.6M14 3.2a16 16 0 0 1 0 17.6', a: '/ayuda/pagar-nfc' },
  { t: 'Firma con un toque', d: 'Confirma operaciones tocando un círculo.', i: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM8 12l3 3 5-6', a: '/ayuda/firmar-operacion' },
  { t: 'Solicita tu bono', d: 'Reclámalo en menos de un minuto.', i: 'M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z', a: '/ayuda/solicitar-bono' },
  { t: 'Diseños de tarjeta', d: 'Personaliza la tuya desde la tienda.', i: 'M3 6h18v12H3zM3 10h18', a: '/ayuda/comprar-diseno' },
]
const TILES = [
  ['Ayuda', '/ayuda', 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5M12 17.5h.01'],
  ['Tarjetas', '/ayuda/pagar-nfc', 'M3 6h18v12H3zM3 10h18'],
  ['Contratar', '/ayuda/contratar-cuenta', 'M12 5v14M5 12h14'],
  ['Seguridad', '/ayuda/firmar-operacion', 'M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z'],
]

export default function AppHome({ go, err }) {
  return (
    <div className="app-home">
      <header className="ah-top"><span className="logo sm">P</span><b>La Placeta</b><a className="ah-ico" href="/ayuda" aria-label="Ayuda">{I('M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5M12 17.5h.01', 22)}</a></header>
      <main className="ah-main">
        <section className="ah-hero" aria-label="Resumen">
          <p>Hola, bienvenido</p>
          <h1>Tu dinero,<br />a tu ritmo</h1>
          <svg className="ah-chart" viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true">
            <path className="ah-area" d="M0 96 C30 90 50 60 80 66 S130 100 160 70 S220 20 250 36 S300 28 320 12 V120 H0Z" />
            <path className="ah-line" pathLength="1" d="M0 96 C30 90 50 60 80 66 S130 100 160 70 S220 20 250 36 S300 28 320 12" />
            <circle className="ah-dot" cx="320" cy="12" r="5" />
          </svg>
          <div className="ah-bars" aria-hidden="true">{[38, 62, 46, 78, 58, 92, 70].map((h, i) => <i key={i} style={{ '--h': h + '%', '--i': i }} />)}</div>
        </section>
        {err && <div className="err" role="alert">{err}</div>}
        <section aria-label="Accesos">
          <ul className="ah-tiles">{TILES.map(([t, h, d]) => <li key={t}><a href={h}><span>{I(d, 24)}</span>{t}</a></li>)}</ul>
        </section>
        <section aria-label="Novedades">
          <h2 className="ah-h">Novedades</h2>
          <div className="ah-news">{NEWS.map((n) => <a key={n.t} href={n.a} className="ah-card"><span>{I(n.i, 24)}</span><b>{n.t}</b><small>{n.d}</small></a>)}</div>
        </section>
        <section className="ah-stats" aria-label="Cifras">
          <div><b>0</b><small>contraseñas nuevas</small></div><div><b>24/7</b><small>operaciones</small></div><div><b>1×</b><small>cobro, sin duplicar</small></div>
        </section>
        <p className="ah-legal"><a href="/legal/terminos">Términos</a> · <a href="/legal/privacidad">Privacidad</a> · <a href="/ayuda">Ayuda</a></p>
      </main>
      <div className="ah-cta"><a className="btn primary big" href="/api/auth/login">{go}</a></div>
    </div>
  )
}
