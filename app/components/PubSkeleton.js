import PubShell from './PubShell'
// Carga de las páginas públicas: la cabecera, el pie y la barra inferior se quedan; solo se anima el contenido.
export default function PubSkeleton({ current = 'ayuda' }) {
  return (
    <PubShell current={current}>
      <div className="sk-page" role="status" aria-live="polite" aria-label="Cargando">
        <span className="sk sk-ic" /><span className="sk sk-h" /><span className="sk sk-p" /><span className="sk sk-p s" />
        {[0, 1, 2].map((i) => <div className="sk-step" key={i}><span className="sk sk-n" /><div><span className="sk sk-l" /><span className="sk sk-p" /></div></div>)}
      </div>
    </PubShell>
  )
}
