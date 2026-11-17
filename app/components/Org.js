'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { runOp } from '../../lib/opsclient'
import { normOrg, countPeople } from '../../lib/org'
import { store } from '../../lib/client'
import { useApp, Spinner, Skel, ErrorBox, Empty, Icon, Badge } from './ui'
import { Data } from './Data'
import { OpBtn, ActionMenu } from './OpModal'

// Organigrama de la entidad: unidades (departamentos), puestos, nombramientos y permisos. Todo se hace sobre el árbol.
export default function Org() {
  const { iban, go, tick } = useApp()
  const [st, setSt] = useState({ data: null, error: null, loading: true }), [n, setN] = useState(0), [q, setQ] = useState('')
  useEffect(() => {
    let dead = false
    setSt((s) => ({ ...s, loading: true }))
    runOp(iban, 'org_ver').then((d) => !dead && setSt({ data: d, error: null, loading: false })).catch((e) => !dead && setSt({ data: null, error: e, loading: false }))
    return () => { dead = true }
  }, [iban, n, tick])
  const reload = useCallback(() => setN((x) => x + 1), [])
  const tree = useMemo(() => normOrg(st.data), [st.data])
  const people = tree ? tree.reduce((a, u) => a + countPeople(u), 0) : 0

  return (
    <section className="panel">
      <div className="sec-h">
        <div><h2>Organigrama</h2><p className="muted">{tree ? `${people} nombramientos vigentes` : 'Unidades, puestos y nombramientos de la entidad.'}</p></div>
        <div className="toolbar"><OpBtn id="org_unidad" primary icon="plus" label="Nueva unidad" onDone={reload} /><button className="icon-btn" onClick={reload} aria-label="Actualizar"><Icon n="refresh" /></button></div>
      </div>
      <ErrorBox error={st.error} onRetry={reload} />
      {st.loading && !st.data && <Skel n={4} />}
      {st.data && !tree && <><Empty icon="tree" title="Aún no hay unidades" text="Crea la primera unidad (por ejemplo el nombre de la entidad) y cuelga de ella los departamentos." />{st.data && typeof st.data === 'object' && Object.keys(st.data).length > 0 && <details><summary className="s muted">Respuesta del banco</summary><Data data={st.data} /></details>}</>}
      {tree && (
        <>
          <label className="search"><Icon n="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar unidad, puesto o persona" aria-label="Buscar en el organigrama" /></label>
          <ul className="org" role="tree">{tree.map((u) => <Unit key={u.id} u={u} q={q.trim().toLowerCase()} reload={reload} go={go} depth={0} />)}</ul>
        </>
      )}
    </section>
  )
}

const hit = (u, q) => !q || u.name.toLowerCase().includes(q) || u.posts.some((p) => p.name.toLowerCase().includes(q) || p.people.some((x) => (x.name || '').toLowerCase().includes(q) || x.dip.toLowerCase().includes(q))) || u.children.some((c) => hit(c, q))

function Unit({ u, q, reload, go, depth }) {
  const [open, setOpen] = useState(depth < 2)
  if (!hit(u, q)) return null
  const shown = q ? true : open
  const budget = () => { store.set('pz:unit', u.id); go('budgets') }
  return (
    <li role="treeitem" aria-expanded={shown} className={'org-u' + (u.closed ? ' closed' : '')}>
      <div className="org-h">
        <button className="org-t" onClick={() => setOpen(!open)} aria-label={shown ? 'Contraer' : 'Expandir'}><Icon n="chev" size={16} className={shown ? '' : 'rot'} /></button>
        <span className="dot in"><Icon n="users" size={16} /></span>
        <span className="row-m"><b>{u.name}</b><small className="mono">{u.id}{u.closed ? ' · cerrada' : ''} · {countPeople(u)} personas</small></span>
        {u.closed && <Badge s="closed" />}
        {!u.closed && <OpBtn id="org_puesto" small icon="plus" label="Puesto" hidden={['unidad']} prefill={{ unidad: u.id }} context={`Nuevo puesto en ${u.name}`} onDone={reload} />}
        <ActionMenu label={'Acciones de ' + u.name} items={[
          { op: 'org_unidad', label: 'Añadir subunidad', icon: 'plus', hidden: ['superior'], prefill: { superior: u.id }, context: `Nueva unidad dentro de ${u.name}`, onDone: reload },
          { label: 'Ver presupuesto', icon: 'pie', onClick: budget },
          ...(u.closed ? [] : [{ op: 'org_cerrar', label: 'Cerrar unidad', icon: 'trash', danger: true, hidden: ['unidad'], prefill: { unidad: u.id }, context: `Vas a cerrar ${u.name}`, onDone: reload }]),
        ]} />
      </div>
      {shown && (
        <div className="org-b">
          {u.posts.length > 0 && (
            <ul className="posts">{u.posts.map((p) => (
              <li key={p.id}>
                <div className="post-h"><b>{p.name}</b><small className="mono muted">{p.id}</small>{!p.people.length && <Badge s="pending">Vacante</Badge>}
                  <span className="sp" />
                  <OpBtn id="org_nombrar" small icon="plus" label={p.people.length ? 'Añadir persona' : 'Nombrar'} hidden={['puesto']} prefill={{ puesto: p.id }} context={`Nombramiento en ${p.name} · ${u.name}`} onDone={reload} />
                  <ActionMenu label={'Acciones de ' + p.name} items={[{ op: 'org_permiso', label: 'Permisos del puesto', icon: 'shield', hidden: ['puesto'], prefill: { puesto: p.id }, context: `Permisos de ${p.name}`, onDone: reload }]} />
                </div>
                {p.people.map((x) => <div key={x.dip + x.name} className="person"><span className="avatar sm">{String(x.name).slice(0, 1).toUpperCase()}</span><span>{x.name}{x.dip && x.dip !== x.name && <small className="mono muted"> · {x.dip}</small>}</span>
                  <span className="sp" /><ActionMenu label={'Acciones de ' + x.name} items={[{ op: 'org_cesar', label: 'Cesar del puesto', icon: 'trash', danger: true, hidden: ['puesto', 'dip'], prefill: { puesto: p.id, dip: x.dip }, context: `Cesar a ${x.name} como ${p.name}`, onDone: reload }]} /></div>)}
              </li>))}</ul>
          )}
          {u.children.length > 0 && <ul className="org" role="group">{u.children.map((c) => <Unit key={c.id} u={c} q={q} reload={reload} go={go} depth={depth + 1} />)}</ul>}
        </div>
      )}
    </li>
  )
}
