// Logo del banco. `Mark` es el símbolo; `Brand` el logotipo completo (símbolo y nombre) en /logo-banco.png.
// En barras laterales estrechas, el CSS cambia el logotipo por el símbolo (.brand-mini).
export const Mark = ({ size = 36, className = '' }) => <img className={'mark ' + className} src="/logo-mark.png" alt="" width={size} height={size} decoding="async" />
export const Brand = ({ size = 56, href }) => {
  const C = href ? 'a' : 'div'
  return (
    <C className="brand" href={href} aria-label="Banco del Grupo de La Placeta">
      <img className="brand-full" src="/logo-banco.png" alt="Banco del Grupo de La Placeta" width={Math.round((size * 640) / 217)} height={size} decoding="async" />
      <Mark size={Math.min(size, 40)} className="brand-mini" />
    </C>
  )
}
