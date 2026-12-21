// Tipos de cuenta y qué ve cada uno. SE PUEDE EDITAR: aquí decide la entidad qué secciones y botones rápidos
// tiene cada tipo de cuenta. Sirve en servidor y cliente (sin dependencias).
const INSTITUTION = /institu|entidad|p[uú]blic|ayunt|gobiern|administraci|organi[sz]aci|asociaci|fundaci|\bong\b|ministerio|departamento|colegio|cooperativa/i
const BUSINESS = /empresa|business|negocio|comercio|corporat|company|aut[oó]nomo/i

/** Tipo de una cuenta de GET /me/accounts ({ tipo, nombre, … }). */
// SEGURIDAD: los tipos con permisos de gestión (institucional, empresa) salen SOLO de `tipo`, que fija el banco.
// El nombre lo elige el cliente al abrir una cuenta: nunca puede dar permisos. Para junior/ahorro (sin privilegios) sí se mira.
export const kindOf = (a) => {
  const t = String(a?.tipo || a?.type || '')
  const x = `${t} ${a?.nombre || a?.name || ''}`
  return INSTITUTION.test(t) ? 'institucional' : BUSINESS.test(t) ? 'empresa' : /junior|joven|menor/i.test(x) ? 'junior' : /ahorro|saving|dep[oó]sito/i.test(x) ? 'ahorro' : 'personal'
}
export const isInstitution = (a) => kindOf(a) === 'institucional'
export const isBusiness = (a) => kindOf(a) === 'empresa'

export const KIND_LABEL = { personal: 'Cuenta personal', junior: 'Cuenta joven', ahorro: 'Cuenta de ahorro', empresa: 'Cuenta de empresa', institucional: 'Cuenta institucional' }

/** Secciones que NO se muestran para cada tipo (las demás salen siempre). */
export const HIDE = {
  personal: ['gateway'],
  junior: ['gateway', 'loterias', 'laboral', 'becas'],
  ahorro: ['gateway'],
  empresa: ['bonos', 'loterias', 'laboral', 'becas'],
  institucional: ['bonos', 'loterias', 'laboral', 'becas'],
}
/** Pestañas de «Planes y ayudas» que NO se muestran para cada tipo. */
export const HIDE_PLAN_TABS = { empresa: ['rbu'], institucional: ['rbu'], junior: ['req'] }

/** Botones rápidos de Inicio por tipo (ids de ACTIONS). */
export const QUICK = {
  personal: ['bonos', 'transfer', 'schedule', 'documents', 'alta'],
  junior: ['bonos', 'transfer', 'cards', 'documents'],
  ahorro: ['transfer', 'schedule', 'documents', 'alta'],
  empresa: ['payroll', 'org', 'budgets', 'nfc', 'charge', 'transfer', 'statement', 'documents'],
  institucional: ['org', 'budgets', 'entity', 'nfc', 'charge', 'transfer', 'statement', 'documents'],
}
export const ACTIONS = {
  transfer: { label: 'Transferir', icon: 'send', needs: 'me:transfer', run: 'transfer' },
  schedule: { label: 'Programar', icon: 'cal', needs: 'me:transfer', run: 'schedule' },
  cards: { label: 'Tarjetas', icon: 'card', view: 'cards' },
  documents: { label: 'Documentos', icon: 'doc', view: 'documents' },
  receipts: { label: 'Recibos', icon: 'receipt', view: 'receipts' },
  statement: { label: 'Extracto', icon: 'list', view: 'documents' },
  charge: { label: 'Pasarela', icon: 'bag', view: 'gateway' },
  bonos: { label: 'Bonos', icon: 'gift', view: 'bonos' },
  loterias: { label: 'Loterías', icon: 'gift', view: 'loterias' },
  payroll: { label: 'Trabajadores', icon: 'users', view: 'payroll' },
  org: { label: 'Organigrama', icon: 'tree', view: 'org', needs: 'gestion' },
  budgets: { label: 'Presupuestos', icon: 'pie', view: 'budgets', needs: 'gestion' },
  nfc: { label: 'Cobrar NFC', icon: 'nfc', view: 'nfc', needs: 'gestion' },
  entity: { label: 'Gestión', icon: 'users', view: 'ops', needs: 'gestion' },
  alta: { label: 'Contratar', icon: 'plus', needs: 'me:contratar', run: 'alta' },
}

// ── Gestión de la entidad: quién y desde qué cuenta ──────────────────────────────────────────────
/** Rol del usuario en una cuenta (lo devuelve el banco en GET /me/accounts). Administran el titular y el cotitular. */
export const isAdminRole = (rol) => /^(holder|co-?holder|titular|co-?titular)$/i.test(String(rol ?? '').trim())
/** Nombre de la sección de gestión según el tipo de la cuenta activa. */
export const OPS_LABEL = { institucional: 'Entidad', empresa: 'Gestión de empresa', junior: 'Membresía' }
