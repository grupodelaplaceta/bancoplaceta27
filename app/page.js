import { Brand } from './components/Brand'
import { cookies, headers } from 'next/headers'
import { PLAY_URL } from '../lib/store'
import { readSession } from '../lib/session'
import Dashboard from './Dashboard'
import AppHome from './components/AppHome'

export const dynamic = 'force-dynamic'

export default async function Page(props) {
  const searchParams = await props.searchParams, jar = await cookies()
  const s = readSession((n) => jar.get(n)?.value)
  if (s) return <Dashboard name={s.name} />
  // Dentro de la APK no se ofrece descargarla.
  const inApp = /PlacetaApp/i.test((await headers()).get('user-agent') || '')
  const err = typeof searchParams?.error === 'string' ? searchParams.error.slice(0, 200) : ''
  const go = process.env.DEV_LOGIN === '1' && process.env.NODE_ENV !== 'production' ? 'Entrar (modo pruebas)' : 'Entrar con PlacetaID'
  const I = (d) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  return (
    <>
    <AppHome go={go} err={err} inApp={inApp} />
    <div className="site">
      <header className="site-nav">
        <Brand />
        <nav aria-label="Principal">
          <a href="#producto">Producto</a><a href="#servicios">Servicios</a><a href="#seguridad">Seguridad</a><a href="/ayuda">Ayuda</a>
          <a className="btn primary" href="/api/auth/login">Banca online</a>
        </nav>
      </header>

      <main>
        <section className="site-hero">
          <div className="reveal">
            <h1>Tu dinero, a la vista y <em>a tu ritmo</em>.</h1>
            <p className="lead">Cuentas, tarjetas, transferencias, recibos y pagos en tu web. Todo en un único sitio, claro y rápido, en el ordenador y en el móvil.</p>
            {err && <div className="err" role="alert">{err}</div>}
            <div className="site-cta">
              <a className="btn primary big" href="/api/auth/login">{go}</a>
              {!inApp && <a className="btn big play-btn" href={PLAY_URL} target="_blank" rel="noopener noreferrer">{I('M12 3v12m0 0l-4-4m4 4l4-4M5 21h14')}Descargar en Google Play</a>}
              <a className="btn big" href="#producto">Ver qué incluye</a>
            </div>
            <div className="bol"><span className="bol-i">{I('M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6')}</span><div><b>Banca online</b><small>Consulta tus cuentas, mueve dinero y firma desde el ordenador.</small></div><a className="btn primary" href="/api/auth/login">Acceder</a></div>
            <div className="pills"><span>{I('M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z')}Sin contraseñas nuevas</span><span>{I('M20 6L9 17l-5-5')}Pagos sin duplicados</span><span>{I('M12 6v6l3 2M12 21a9 9 0 100-18 9 9 0 000 18')}Operaciones al instante</span></div>
          </div>
          <div className="site-art reveal d2" aria-hidden="true">
            <div className="phone"><div className="phone-s">
              <div className="pcard tone-violet"><span className="pcard-top"><span className="pcard-type">Cuenta Corriente</span><span className="pcard-chip" /></span><span className="pcard-bal">1.250,40 Pz</span></div>
              <div className="mini"><i>{I('M5 12h14M13 6l6 6-6 6')}</i><div><b>Transferencia</b><small className="muted">A Cristina</small></div><span>−60,00</span></div>
              <div className="mini"><i>{I('M20 6L9 17l-5-5')}</i><div><b>Nómina</b><small className="muted">Ingreso</small></div><span>+1.480,00</span></div>
              <div className="mini"><i>{I('M3 7h18M5 7v12h14V7')}</i><div><b>Tienda online</b><small className="muted">Pago con tarjeta</small></div><span>−24,90</span></div>
            </div></div>
            <div className="float f1"><span className="ok-d">{I('M20 6L9 17l-5-5')}</span>Pago aceptado</div>
            <div className="float f2">{I('M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z')}Conexión cifrada</div>
          </div>
        </section>

        <section className="site-sec" id="producto">
          <h2>Todo lo que necesitas, sin ruido</h2>
          <p className="lead">Una banca pensada para usarse bien: pocas pantallas, acciones claras y avisos en el momento.</p>
          <div className="info">
            <div className="tip"><span className="tip-i">{I('M5 12h14M13 6l6 6-6 6')}</span><b>Transferencias</b><p>Inmediatas o programadas, con comprobación del IBAN antes de enviar.</p></div>
            <div className="tip"><span className="tip-i">{I('M3 6h18v12H3zM3 10h18')}</span><b>Tarjetas</b><p>Pide, activa y controla tus tarjetas físicas y digitales cuando quieras.</p></div>
            <div className="tip"><span className="tip-i">{I('M3 7h18M5 7v12h14V7M9 11h6')}</span><b>Pasarela en tu web</b><p>Cobra en tu propia página con tu logo, tu color y tu marca.</p></div>
            <div className="tip dark"><span className="tip-i">{I('M12 3v12m0 0l-4-4m4 4l4-4M5 21h14')}</span><b>App para Android</b><p>Ya disponible en Google Play.</p>{!inApp && <a className="btn" href={PLAY_URL} target="_blank" rel="noopener noreferrer">Descargar</a>}</div>
          </div>
        </section>

        <section className="site-sec" id="servicios">
          <h2>Mucho más que ver tu saldo</h2>
          <p className="lead">Cada función tiene su guía paso a paso en el centro de ayuda.</p>
          <div className="feat">
            {[['transferir', 'Dinero', 'Transferencias, pagos programados, recibos y extractos.'], ['aplicar-diseno', 'Diseños de tarjeta', 'Compra un diseño y póntelo en la tarjeta que elijas.'], ['plan-ahorro', 'Ahorro e inversión', 'Planes, depósitos y seguimiento de tu cartera.'], ['pagos-nfc', 'Cobros y NFC', 'Paga y cobra acercando la tarjeta, o integra el pago en tu web.'], ['deudas', 'Deudas y disputas', 'Paga en parte o del todo y reclama dentro de plazo.'], ['nominas', 'Empresas y entidades', 'Nóminas, cargos, comercios y presupuestos con permisos por tipo de cuenta.']].map(([s_, t, d]) => <a key={s_} href={'/ayuda/' + s_}><b>{t}</b><span>{d}</span></a>)}
          </div>
        </section>

        <section className="site-sec" id="seguridad">
          <h2>Seguridad de verdad</h2>
          <p className="lead">Entras con tu PlacetaID: no guardamos tu contraseña. La sesión bancaria dura pocos minutos y cada operación se firma en el servidor.</p>
          <div className="info">
            <div className="tip"><span className="tip-i">{I('M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z')}</span><b>Firmado en el servidor</b><p>Las claves del banco nunca llegan a tu navegador.</p></div>
            <div className="tip"><span className="tip-i">{I('M20 6L9 17l-5-5')}</span><b>Nunca se duplica</b><p>Si se corta la conexión, reintentar no cobra dos veces.</p></div>
            <div className="tip"><span className="tip-i">{I('M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z')}</span><b>Modo discreto</b><p>Oculta saldos cuando haya alguien mirando tu pantalla.</p></div>
          </div>
        </section>

        <section className="band">
          <h2>Entra y comprueba lo fácil que es.</h2>
          <a className="btn big" href="/api/auth/login">{go}</a>
        </section>

        <section className="site-sec" id="preguntas">
          <h2>Preguntas frecuentes</h2>
          <div className="faq">
            <details><summary>¿Necesito crear una contraseña nueva?</summary><p>No. Entras con tu PlacetaID; esta web no guarda tu contraseña.</p></details>
            <details><summary>¿Qué pasa si se corta la conexión al enviar dinero?</summary><p>Puedes volver a pulsar enviar. El banco reconoce que es la misma operación y no la duplica.</p></details>
            <details><summary>¿Puedo usarla en el móvil como una app?</summary><p>Sí. En Android, <a href={PLAY_URL} target="_blank" rel="noopener noreferrer">descárgala en Google Play</a>. En iPhone, abre la web en Safari y elige «Añadir a pantalla de inicio».</p></details>
            <details><summary>¿Puedo cobrar en mi propia web?</summary><p>Sí, con las cuentas de empresa: configuras tu marca, tus dominios y copias el código de integración.</p></details>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div><Brand /><p>Tu banca de siempre, con la calma de hoy.</p></div>
        <div><h4>Producto</h4><a href="#producto">Qué incluye</a><a href="#seguridad">Seguridad</a></div>
        <div><h4>Ayuda</h4><a href="/ayuda">Centro de ayuda</a><a href="#preguntas">Preguntas frecuentes</a><a href="/legal/terminos">Términos y condiciones</a><a href="/legal/privacidad">Privacidad</a></div>
        <div><h4>Legal</h4><a href="/legal/aviso-legal">Aviso legal</a><a href="/legal/cookies">Cookies</a><a href="/legal/seguridad">Seguridad y fraude</a><a href="/legal/reclamaciones">Reclamaciones</a><a href="/legal/accesibilidad">Accesibilidad</a></div>
        <div><h4>Acceso</h4><a href="/api/auth/login">{go}</a>{!inApp && <a href={PLAY_URL} target="_blank" rel="noopener noreferrer">App en Google Play</a>}</div>
        <div className="copy">© {new Date().getFullYear()} Banca La Placeta · Operada sobre Placeta One</div>
      </footer>
    </div>
    </>
  )
}
