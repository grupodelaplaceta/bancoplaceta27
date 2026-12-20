'use client'
// Datos de una cotización anterior: se desconoce (norma actual), importes exactos o porcentajes; y los impuestos pagados, si los hubo.
export const cotVacia = () => ({ modo: 'actual', trabajador: '', empresa: '', total_pct: '', mitades: true, trabajador_pct: '', empresa_pct: '', impuestos: false, irp_pct: '' })

// Lo que se envía: solo lo que se conoce
export function cotEnviar(c) {
  const irp = c.modo !== 'actual' && c.impuestos && c.irp_pct !== '' ? { irp_pct: c.irp_pct } : {}
  if (c.modo === 'importes') return { modo: 'importes', trabajador: c.trabajador || '0', empresa: c.empresa || '0', ...irp }
  if (c.modo === 'porcentajes') {
    const mit = c.mitades ? String(Number(c.total_pct || 0) / 2) : null
    return { modo: 'porcentajes', trabajador_pct: mit ?? (c.trabajador_pct || '0'), empresa_pct: mit ?? (c.empresa_pct || '0'), ...irp }
  }
  return { modo: 'actual' }
}

export default function CotAnterior({ v, set }) {
  const up = (k, x) => set({ ...v, [k]: x })
  return (
    <fieldset className="stack">
      <legend>Cotización del sistema anterior</legend>
      <label><input type="radio" checked={v.modo === 'actual'} onChange={() => up('modo', 'actual')} /> Se desconoce: aplicar la norma actual</label>
      <label><input type="radio" checked={v.modo === 'importes'} onChange={() => up('modo', 'importes')} /> Conozco lo que se pagó (importes al mes)</label>
      <label><input type="radio" checked={v.modo === 'porcentajes'} onChange={() => up('modo', 'porcentajes')} /> Conozco el porcentaje del sueldo</label>
      {v.modo === 'importes' && (
        <>
          <label>Pagó el trabajador (Pz al mes)<input type="number" inputMode="decimal" step="0.01" min="0" value={v.trabajador} onChange={(e) => up('trabajador', e.target.value)} /></label>
          <label>Pagó la empresa por el trabajador (Pz al mes)<input type="number" inputMode="decimal" step="0.01" min="0" value={v.empresa} onChange={(e) => up('empresa', e.target.value)} /></label>
        </>
      )}
      {v.modo === 'porcentajes' && (
        <>
          <label><input type="checkbox" checked={v.mitades} onChange={(e) => up('mitades', e.target.checked)} /> Un porcentaje total repartido a mitades entre trabajador y empresa</label>
          {v.mitades
            ? <label>Cotización total (% del sueldo)<input type="number" inputMode="decimal" step="0.01" min="0" max="100" value={v.total_pct} onChange={(e) => up('total_pct', e.target.value)} /></label>
            : (
              <>
                <label>Trabajador (% del sueldo)<input type="number" inputMode="decimal" step="0.01" min="0" max="100" value={v.trabajador_pct} onChange={(e) => up('trabajador_pct', e.target.value)} /></label>
                <label>Empresa (% del sueldo)<input type="number" inputMode="decimal" step="0.01" min="0" max="100" value={v.empresa_pct} onChange={(e) => up('empresa_pct', e.target.value)} /></label>
              </>
            )}
        </>
      )}
      {v.modo !== 'actual' && (
        <>
          <label><input type="checkbox" checked={v.impuestos} onChange={(e) => up('impuestos', e.target.checked)} /> Se pagaron impuestos por ese sueldo</label>
          {v.impuestos && <label>Impuestos (% del sueldo)<input type="number" inputMode="decimal" step="0.01" min="0" max="60" value={v.irp_pct} onChange={(e) => up('irp_pct', e.target.value)} /></label>}
        </>
      )}
    </fieldset>
  )
}
