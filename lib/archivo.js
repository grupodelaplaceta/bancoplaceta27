// Contratos firmados: copia local y archivo en la entidad. En un equipo compartido, cada persona solo ve y envía los suyos.
import { api, store } from './client'
import { sha256 } from './contract'

const KEY = 'pz:contracts'
export const locales = (name) => store.get(KEY, []).filter((c) => c.client === name)
const textoDe = (c) => c.text || [c.title, ...c.rows.map(([k, v]) => `${k}: ${v}`), ...c.clauses.map(([h, t]) => `${h}\n${t}`)].join('\n')

async function archivar(c) {
  const texto = textoDe(c)
  if ((await sha256(texto)) !== c.hash) return
  await api('contracts', { method: 'POST', body: { tipo: c.kind || 'contrato', titulo: String(c.title).slice(0, 200), texto, huella: c.hash, firmante: c.client, firmado: c.at, datos: { rows: c.rows, clauses: c.clauses } } })
  store.set(KEY, store.get(KEY, []).map((x) => (x.id === c.id ? { ...x, archivado: true } : x)))
}

let enCurso = null
/** Envía al banco las copias propias aún no archivadas. Si falla, se reintenta la próxima vez. */
export function sincronizar(name) {
  if (!name) return Promise.resolve()
  enCurso = (enCurso || Promise.resolve()).then(async () => {
    for (const c of locales(name).filter((x) => !x.archivado)) { try { await archivar(c) } catch {} }
  })
  return enCurso
}

export function guardarContrato(c) {
  store.set(KEY, [c, ...store.get(KEY, [])].slice(0, 50))
  sincronizar(c.client)
}
