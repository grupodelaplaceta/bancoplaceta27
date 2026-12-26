// Lista blanca de endpoints /me/* de la API v1 que el navegador puede usar a través del proxy.
// Todo lo que no esté aquí se rechaza. El navegador llama a /api/bank/<ruta> y el proxy añade /me/.
//  · idem: la operación exige Idempotency-Key       · body: nombre del saneador de cuerpo (lib/body.js)
const ID = '([A-Za-z0-9_.-]{1,80})'
const R = (m, re, o = {}) => ({ m, re: new RegExp('^' + re + '$'), ...o })
export const RULES = [
  R('GET',    'info', { up: '' }),                                   // GET /me
  R('GET',    'accounts'),
  R('POST',   'accounts',                       { idem: true, body: 'openAccount' }),
  R('GET',    `accounts/${ID}`),
  R('GET',    `accounts/${ID}/(transactions|statement|receipts|cards)`),
  R('GET',    `receipts/${ID}/certificate`),
  R('GET',    'menores'),
  R('GET',    `menores/${ID}/impuestos`),
  R('GET',    `menores/${ID}/impuestos/${ID}/justificante`),
  R('POST',   `menores/${ID}/control`,          { body: 'menorControl', write: true }),
  R('GET',    'lookup'),
  R('POST',   'transfers',                      { idem: true, body: 'transfer', write: true }),
  R('GET',    'transfers/scheduled'),
  R('POST',   'transfers/scheduled',            { idem: true, body: 'scheduled', write: true }),
  R('DELETE', `transfers/scheduled/${ID}`),
  R('GET',    'beneficiaries'),
  R('POST',   'beneficiaries',                  { idem: true, body: 'beneficiary' }),
  R('DELETE', `beneficiaries/${ID}`),
  R('POST',   `cards/${ID}`,                    { body: 'cardState' }),
  R('POST',   `cards/${ID}/diseno`,             { body: 'cardDesign' }),
  R('GET',    'notifications'),
  R('POST',   'notifications/read',             { body: 'markRead' }),
  R('GET',    'previsiones'),
  R('GET',    'rbu'),
  R('POST',   `rbu/${ID}/claim`,                { idem: true, write: true }),
  R('GET',    'plans'),
  R('GET',    'deudas'),
  R('POST',   `deudas/${ID}/pagar`,             { idem: true, idemMax: 80, body: 'debtPay', write: true }),   // Idempotency-Key de 8 a 80 caracteres
  R('POST',   `deudas/${ID}/disputa`,           { body: 'debtDispute' }),
  R('GET',    'disputas'),
  R('GET',    'rbu/saldo'),
  R('GET',    'exportar'),
  R('GET',    'cargo'),
  R('GET',    'cargo/gastos'),
  R('POST',   'cargo/gastos',                   { idem: true, idemMax: 80, body: 'cargoGasto', write: true }),
  R('POST',   `cargo/gastos/${ID}`,             { body: 'cargoAccion', write: true }),
  R('GET',    'cargo/gestion'),
  R('POST',   'cargo/gestion',                  { body: 'cargoGestion', write: true }),
  R('GET',    'cargo/nominas'),
  R('POST',   'cargo/nominas',                  { body: 'cargoNomina', write: true }),
  R('GET',    `cargo/${ID}/movimientos`),
  R('GET',    'bonos'),
  R('POST',   'bonos',                          { body: 'bonus', write: true }),
  R('GET',    'loterias'),
  R('POST',   'loterias',                       { idem: true, idemMax: 80, body: 'loteria', write: true }),
  R('GET',    'postbecas-recurso'),
  R('POST',   'postbecas-recurso',              { body: 'becaRecurso', write: true }),
  R('GET',    'vida-laboral'),
  R('POST',   'cotizacion/abonar',              { idem: true, idemMax: 80, body: 'cotAbonar', write: true }),
  R('POST',   'desempleo',                      { body: 'none', write: true }),
  R('GET',    'nominas'),
  R('GET',    `contratos-laborales/${ID}`),
  R('POST',   'nominas',                        { body: 'payroll', write: true }),
  R('GET',    'contracts'),
  R('POST',   'contracts',                      { body: 'contract' }),
  R('GET',    `contracts/${ID}`),
  R('GET',    'requests'),
  R('POST',   'requests',                       { idem: true, body: 'request' }),
  R('GET',    'sessions'),
  R('DELETE', 'sessions'),
  R('GET',    'tarjetas-fisicas'),
  R('POST',   'tarjetas-fisicas',               { body: 'tapCard', write: true }),
  R('POST',   'tap/cobrar',                     { idem: true, idemMax: 80, body: 'tapCobrar', write: true }),
  R('GET',    'designs'),
  R('GET',    'designs/comprados'),
  R('POST',   `designs/${ID}/buy`,              { idem: true, body: 'buyDesign', write: true }),
]
export const matchRule = (method, path) => {
  for (const r of RULES) { if (r.m !== method) continue; const m = path.match(r.re); if (m) return { rule: r, m } }
  return null
}
/** Parámetros de consulta que se reenvían al banco (paginación, fechas y filtros). */
export const ALLOWED_QS = ['antes', 'limite', 'desde', 'hasta', 'solo_nuevas', 'iban', 'periodo', 'justificante', 'formato', 'imagenes']
