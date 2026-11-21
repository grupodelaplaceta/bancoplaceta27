// Cabecera y pie de los documentos con el logo del banco. Sin estado: sirven en pantalla y al imprimir.
import { BANK_NAME, AVISO_PLACETAS, AVISO_GENERADO } from '../../lib/docs'

const today = () => new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

/** screen: también se ve en pantalla (contratos, extractos, recibos); si no, solo al imprimir. */
export function DocHead({ title, sub, screen = true }) {
  return (
    <header className={'doc-head' + (screen ? ' on-screen' : '')}>
      <img className="doc-logo" src="/logo-banco.png" alt={BANK_NAME} width="190" height="57" />
      <div className="doc-t"><b>{title}</b>{sub && <span>{sub}</span>}<small>Emitido el {today()}</small></div>
    </header>
  )
}

export function DocFoot({ screen = true }) {
  return (
    <footer className={'doc-foot' + (screen ? ' on-screen' : '')}>
      <p><b>Aviso sobre los Placetas.</b> {AVISO_PLACETAS}</p>
      <p>{AVISO_GENERADO}</p>
    </footer>
  )
}
