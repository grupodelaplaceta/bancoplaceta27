// Pruebas de regresión de las reglas de seguridad y de importes (sin red ni servidor): npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Los módulos de lib/ se importan sin extensión (estilo Next): se cargan aquí como data: URL.
const url = (src) => 'data:text/javascript;base64,' + Buffer.from(src).toString('base64')
const read = (f) => readFileSync(new URL('../lib/' + f, import.meta.url), 'utf8')
const validateUrl = url(read('validate.js'))
const V = await import(validateUrl)
const K = await import(url(read('kinds.js')))
const O = await import(url(read('ops.js').replace("'./validate'", `'${validateUrl}'`)))

test('el nombre de la cuenta nunca da permisos', () => {
  for (const nombre of ['Ayuntamiento', 'Fundación X', 'Mi Empresa', 'entidad']) assert.equal(K.kindOf({ tipo: 'personal', nombre }), 'personal')
  assert.equal(K.kindOf({ nombre: 'Ministerio' }), 'personal')
  assert.equal(K.kindOf({ tipo: 'institucional' }), 'institucional')
  assert.equal(K.kindOf({ tipo: 'empresa' }), 'empresa')
})

test('importes en formato español', () => {
  const casos = { '1.000': 1000, '1.234,56': 1234.56, '12,5': 12.5, '12.5': 12.5, '0.500': 0.5, '1.000.000': 1000000, '25 Pz': 25 }
  for (const [t, n] of Object.entries(casos)) assert.equal(V.parseAmount(t), n, t)
  assert.ok(Number.isNaN(V.parseAmount('abc')))
})

test('los campos adicionales no pisan ni saltan campos controlados', () => {
  const ctx = { cip: 'CIP-1', actor: '12345678Z', iban: 'PZ-0001-0004', kind: 'empresa' }
  for (const extra of ['{"cip":"CIP-2"}', '{"dip_actor":"X"}', '{"superior":"U1"}', '{"iban_destino":"PZ-1"}']) {
    assert.ok(O.construir('org_unidad', { nombre: 'A', extra }, ctx).error, extra)
  }
  assert.equal(O.construir('org_unidad', { nombre: 'A', extra: '{"color":"azul"}' }, ctx).body.color, 'azul')
})

test('una empresa no tiene operaciones de alcance global', () => {
  const ids = O.catalogoPublico('empresa').map((o) => o.id)
  for (const id of ['nominas_ver', 'planes_ver', 'solicitud_resolver', 'checkouts_ver', 'origen_retirar', 'cliente_crear', 'transferir']) assert.ok(!ids.includes(id), id)
})

test('control parental: solo ajustes conocidos y límites con dos decimales', async () => {
  const B = await import(url(read('body.js').replace(/from '\.\/validate'/, `from '${validateUrl}'`)))
  assert.deepEqual(B.SANITIZE.menorControl({ bloqueada: true, limite_operacion: '25,5', limite_diario: '', saldo: 9 }), { body: { bloqueada: true, limite_operacion: 25.5, limite_diario: null } })
  assert.ok(B.SANITIZE.menorControl({ bloqueada: 'si' }).error)
  assert.ok(B.SANITIZE.menorControl({ limite_mensual: -5 }).error)
  assert.ok(B.SANITIZE.menorControl({ saldo: 1 }).error)
})
