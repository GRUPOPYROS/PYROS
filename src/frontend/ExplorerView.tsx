import { useState } from 'react';
import type { Catalog, Measurement } from '../data/schema';
import type { ResearchSession } from '../data/sessions';
import { downloadText } from './download';
import { EvidenceTag } from './EvidenceTag';
import { useExplorer } from './viewmodels/useExplorer';

const axisLabel = {prevencion: 'Prevención', deteccion: 'Detección', supresion: 'Supresión'} as const;
const relationLabel = {igual: 'Igual', difiere: 'Difiere', faltante: 'Faltan datos', 'unidades distintas': 'Unidades distintas'} as const;
const relationClass = {igual: 'same', difiere: 'different', faltante: 'incomplete', 'unidades distintas': 'incompatible'} as const;
const cell = (m: Measurement | null) => !m ? '—' : m.value === null ? 'no reportado' : `${m.value} ${m.unit}`;
const distinct = (xs: string[]) => [...new Set(xs)].sort();


/** Explorador de corridas, comparación de 2–6 y cuaderno de investigación (RF-09, RF-13). */
/** `program` (desde el inicio, #explorar/FLEX) abre el explorador filtrado por la investigación del catálogo de ese programa. */
export function ExplorerView({catalog, program = '', onRestoreScenario}: {
  catalog: Catalog; program?: string; onRestoreScenario: (session: ResearchSession) => boolean;
}) {
  const vm = useExplorer(catalog, {investigation: catalog.investigations.find(i => i.program.toUpperCase() === program)?.id ?? ''});
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [cites, setCites] = useState<string[]>([]);
  const [restoreError, setRestoreError] = useState('');
  const runs = new Map(catalog.runs.map(r => [r.id, r]));
  const sources = new Map(catalog.sources.map(s => [s.id, s]));
  const citable = [...new Set(vm.selected.flatMap(id => runs.get(id)!.measurements.map(m => m.sourceId)))];
  async function save() { if (await vm.save({title, note, citations: cites.filter(c => citable.includes(c))})) { setTitle(''); setNote(''); setCites([]); } }
  return <main id="main" className="wrap explorer">
    <div className="page-title"><div><span className="eyebrow">NASA Research Center · explorador</span><h1>Explora y compara corridas</h1>
      <p>Filtra por condiciones publicadas y compara hasta {vm.max} corridas. Los valores conservan su unidad original; la presión, el O₂ y el flujo se comparan en unidades normalizadas.</p></div></div>
    <section className="panel filters-panel" aria-labelledby="filtros-title">
      <h2 id="filtros-title">Filtros</h2>
      <div className="filter-grid">
        <label className="label">Buscar<input type="search" value={vm.filters.q} placeholder="ID, campaña o material" onChange={e => vm.setFilter('q', e.target.value)}/></label>
        <label className="label">Investigación<select value={vm.filters.investigation} onChange={e => vm.setFilter('investigation', e.target.value)}><option value="">Todas</option>{catalog.investigations.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
        <label className="label">Combustible<select value={vm.filters.fuel} onChange={e => vm.setFilter('fuel', e.target.value)}><option value="">Todos</option>{distinct(catalog.runs.map(r => r.fuel)).map(x => <option key={x}>{x}</option>)}</select></label>
        <label className="label">Tipo<select value={vm.filters.type} onChange={e => vm.setFilter('type', e.target.value)}><option value="">Todos</option>{distinct(catalog.runs.map(r => r.type)).map(x => <option key={x}>{x}</option>)}</select></label>
        <label className="label">Eje de seguridad<select value={vm.filters.axis} onChange={e => vm.setFilter('axis', e.target.value as typeof vm.filters.axis)}><option value="">Todos</option>{Object.entries(axisLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        {([['oxygen', 'O₂', '%'], ['pressure', 'Presión', 'kPa'], ['flow', 'Flujo', 'm/s']] as const).map(([key, label, unit]) =>
          <fieldset className="range" key={key}><legend>{label} ({unit})</legend>
            <label className="sr" htmlFor={key + '-min'}>{label} mínimo</label><input id={key + '-min'} inputMode="decimal" placeholder="mín." value={vm.ranges[key][0]} onChange={e => vm.setRange(key, 0, e.target.value)}/>
            <label className="sr" htmlFor={key + '-max'}>{label} máximo</label><input id={key + '-max'} inputMode="decimal" placeholder="máx." value={vm.ranges[key][1]} onChange={e => vm.setRange(key, 1, e.target.value)}/>
          </fieldset>)}
        <label className="check"><input type="checkbox" checked={vm.filters.includeMissing} onChange={e => vm.setFilter('includeMissing', e.target.checked)}/> Incluir corridas sin el dato filtrado</label>
      </div>
      <button className="btn quiet" onClick={vm.clear}>Limpiar filtros</button>
    </section>
    {vm.results instanceof Error ? <p className="notice" role="alert">{vm.results.message}</p> :
      <section className="panel results-panel" aria-labelledby="resultados-title">
        <div className="panel-top"><h2 id="resultados-title">Corridas</h2><span className="counter" aria-live="polite">{vm.results.length} de {catalog.runs.length} · {vm.selected.length} seleccionadas (máx. {vm.max})</span></div>
        <ul className="run-list">{vm.results.map(r => <li key={r.id}><label className="check">
          <input type="checkbox" checked={vm.selected.includes(r.id)} disabled={!vm.selected.includes(r.id) && vm.selected.length >= vm.max} onChange={() => vm.toggle(r.id)}/>
          <strong>{r.id}</strong> <span>{r.title}</span> <small>{r.campaign} · {r.type}</small></label></li>)}</ul>
        {!vm.results.length && <p>Sin corridas para estos filtros. <button className="text-link" onClick={vm.clear}>Limpiar filtros</button></p>}
      </section>}
    {vm.comparison instanceof Error ? <p className="notice" role="alert">{vm.comparison.message}</p> : vm.comparison &&
      <section className="panel compare-panel" aria-labelledby="comparacion-title">
        <div className="panel-top"><h2 id="comparacion-title">Comparación de {vm.comparison.runIds.length} corridas</h2><EvidenceTag kind="DATO PUBLICADO"/></div>
        {vm.comparison.warnings.length > 0 && <ul className="warnings">{vm.comparison.warnings.map(w => <li key={w}>{w}</li>)}</ul>}
        <div className="table-scroll"><table className="many">
          <caption className="sr">Condiciones y observaciones de las corridas seleccionadas</caption>
          <thead><tr><th>Variable</th>{vm.comparison.runIds.map(id => <th key={id} scope="col">{id}</th>)}<th>Relación</th></tr></thead>
          <tbody>{vm.comparison.rows.map(row => <tr key={row.role + row.key}>
            <th scope="row">{row.label}<small>{row.role === 'condition' ? 'condición' : 'observación'}</small></th>
            {row.cells.map((m, i) => <td key={i} className={!m || m.value === null ? 'missing' : ''}>{cell(m)}{m && <a className="cite" href={sources.get(m.sourceId)?.url} target="_blank" rel="noreferrer" title={sources.get(m.sourceId)?.locator}>fuente ↗</a>}</td>)}
            <td><span className={'relation ' + relationClass[row.relation]}>{relationLabel[row.relation]}</span>{row.note && <small className="row-note">{row.note}</small>}</td>
          </tr>)}</tbody>
        </table></div>
      </section>}
    <section className="panel notebook-panel" aria-labelledby="cuaderno-title">
      <h2 id="cuaderno-title">Cuaderno de investigación</h2>
      <p className="body-note">Guarda las corridas seleccionadas, los filtros, tu nota y las citas que elijas. Todo queda en este navegador; puedes exportarlo en JSON.</p>
      <label className="label">Título<input value={title} maxLength={120} onChange={e => setTitle(e.target.value)}/></label>
      <label className="label">Nota del estudiante<textarea value={note} maxLength={2000} rows={3} onChange={e => setNote(e.target.value)}/></label>
      {citable.length > 0 && <fieldset className="cites"><legend>Citas</legend>{citable.map(id => <label className="check" key={id}>
        <input type="checkbox" checked={cites.includes(id)} onChange={() => setCites(c => c.includes(id) ? c.filter(x => x !== id) : [...c, id])}/> {sources.get(id)?.title} · {sources.get(id)?.locator}</label>)}</fieldset>}
      <div className="row-actions"><button className="btn primary" onClick={save}>Guardar sesión</button>
        <button className="btn quiet" disabled={!vm.sessions.length} onClick={() => downloadText('pyros-cuaderno.json', vm.exportJson(), 'application/json')}>Exportar JSON</button></div>
      {vm.notice && <p className="notice" role="status">{vm.notice}</p>}
      {restoreError && <p className="notice" role="alert">{restoreError}</p>}
      <ul className="session-list">{vm.sessions.map(s => <li key={s.key}>
        <div><strong>{s.title}</strong> <small>{new Date(s.savedAt).toLocaleString('es-EC')} · {s.kind === 'scenario' ? 'escenario' : s.runIds.join(', ')}</small>{s.note && <p>{s.note}</p>}</div>
        <div className="row-actions">{s.kind === 'explorer'
          ? <button className="btn quiet" onClick={() => { setRestoreError(''); vm.restore(s); }}>Recuperar</button>
          : <button className="btn quiet" onClick={() => {
            if (!onRestoreScenario(s)) setRestoreError('No se pudo abrir «' + s.title + '». Sus datos o su plantilla no son compatibles.');
          }}>Abrir escenario</button>}
          <button className="btn quiet" aria-label={'Borrar ' + s.title} onClick={() => vm.remove(s.key)}>Borrar</button></div>
      </li>)}</ul>
    </section>
  </main>;
}
