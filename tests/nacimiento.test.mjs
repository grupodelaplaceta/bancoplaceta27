// La fecha de nacimiento: se manda el comprobante de PlacetaID y no se entra si el banco confirma que falta.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const url = (src) => 'data:text/javascript;base64,' + Buffer.from(src).toString('base64')
globalThis.__t = { llamadas: [], extra: {} }
const falso = {
  './upstream': `export const errMsg=(j,d)=>j?.error||d
    export const upstream=async(p,o)=>{globalThis.__t.llamadas.push([p,o]);return o.method==='DELETE'?{status:204,json:{}}:{status:201,json:{token:'pus_n',expira:new Date(Date.now()+9e5).toISOString(),permisos:['me:read'],...globalThis.__t.extra}}}`,
  './session': `export const PERMISOS=['me:read'];export const minutes=()=>15;export const setSession=(res,s)=>{res.sesion=s}`,
  './shape': 'export const list=()=>[];export const fold=(x)=>x',
}
let src = readFileSync(new URL('../lib/login.js', import.meta.url), 'utf8')
for (const [k, v] of Object.entries(falso)) src = src.replace(`'${k}'`, `'${url(v)}'`)
const L = await import(url(src))
const entrar = async (extra, proof) => { globalThis.__t = { llamadas: [], extra }; const res = {}; const err = await L.startSession(res, { uid: 'u', name: 'N', dip: '12345678Z', proof }); return { res, err, ll: globalThis.__t.llamadas } }

test('el comprobante de PlacetaID llega al banco', async () => {
  const { res, err, ll } = await entrar({ nacimiento_registrado: true }, 'plidp.a.b')
  assert.equal(err, null); assert.ok(res.sesion); assert.equal(ll[0][1].body.placetaid_token, 'plidp.a.b')
  assert.ok(!('placetaid_token' in (await entrar({})).ll[0][1].body))
})

test('sin fecha de nacimiento no se abre sesión y se cierra el token', async () => {
  const { res, err, ll } = await entrar({ nacimiento_registrado: false }, 'plidp.a.b')
  assert.match(err, /fecha de nacimiento en PlacetaID/); assert.equal(res.sesion, undefined); assert.equal(ll[1][1].method, 'DELETE')
})

test('si no se sabe, se deja entrar', async () => {
  for (const extra of [{}, { nacimiento_registrado: null }]) assert.equal((await entrar(extra)).err, null)
})

test('una sesión sin fecha no se renueva', async () => {
  const s = { dip: '12345678Z', tok: 'pus_v', tokExp: 1 }
  globalThis.__t = { llamadas: [], extra: { nacimiento_registrado: false } }; assert.equal(await L.renovar(s), null)
  globalThis.__t = { llamadas: [], extra: {} }; assert.equal((await L.renovar(s)).tok, 'pus_n')
})
