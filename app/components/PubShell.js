import { SiteHeader, SiteFooter, PubTabbar } from './SiteChrome'
import { PLAY_URL } from '../../lib/store'
// Marco de las páginas públicas (ayuda y legales). Cabecera, pie y barra inferior iguales que en la portada.
export default function PubShell({ children, back, current = 'ayuda' }) {
  return (
    <div className="pubhelp">
      <SiteHeader current={current} />
      {back && <a className="link back" href={back.href}>← {back.label}</a>}
      <main id="contenido">{children}</main>
      <SiteFooter playUrl={PLAY_URL} />
      <PubTabbar current={current} />
    </div>
  )
}
