// Logo del banco. `Mark` es el símbolo; `Brand` el símbolo con el nombre. El logotipo completo está en /logo-banco.png.
export const Mark = ({ size = 36, className = '' }) => <img className={'mark ' + className} src="/logo-mark.png" alt="" width={size} height={size} decoding="async" />
export const Brand = ({ size = 36, href }) => {
  const C = href ? 'a' : 'div'
  return <C className="brand" href={href}><Mark size={size} /><span className="brand-t">La Placeta<small>Banco</small></span></C>
}
