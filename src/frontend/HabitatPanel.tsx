/** RF-46 · Relevancia de las investigaciones PSI para cada hábitat tripulado del reto. Vive en Análisis SI. */
import { useMemo, useState } from 'react';
import { habitatInsights } from '../data/insights';
import { HABITAT_CRITERIA, HABITAT_PROFILES, rankHabitat, type HabitatId } from '../data/habitat';
import type { TableRecord } from '../data/psi/ingest';
import type { Inventory } from '../data/psi/inventory';
import { psiUrl } from '../data/psi/programs';
import type { Scenario, ScenarioSet } from '../data/schema';
import { EvidenceTag } from './EvidenceTag';
import { InsightList } from './Insights';

type Param = Scenario['oxygen'];
/** RF-53 · Primeras filas visibles; el resto se abre con un botón. */
const TOP = 5;
function ParamValue({p, label, set}: {p: Param; label: string; set: ScenarioSet}) {
  const src = p.sourceId ? set.sources.find(s => s.id === p.sourceId) : null;
  return <span className="habitat-param"><span className="eyebrow">{label}</span> <strong>{p.value.toLocaleString('es-EC')} {p.unit}</strong>{' '}
    {src ? <a className="cite" href={src.url} target="_blank" rel="noreferrer" title={`${src.title} · ${src.locator}`}>fuente ↗</a> : <EvidenceTag kind="SUPUESTO"/>}
  </span>;
}

export function HabitatPanel({scenarios, inventory, tables}: {scenarios: ScenarioSet; inventory: Inventory; tables: TableRecord[]}) {
  const [id, setId] = useState<HabitatId>('microgravedad');
  const [all, setAll] = useState(false);
  const profile = HABITAT_PROFILES.find(p => p.id === id)!;
  const r = useMemo(() => rankHabitat(profile, inventory, tables, scenarios), [profile, inventory, tables, scenarios]);
  const insights = useMemo(() => habitatInsights(r, inventory, tables), [r, inventory, tables]);
  return <section className="panel habitat" aria-labelledby="centro-habitat">
    <div className="panel-top"><h2 id="centro-habitat">Investigaciones más relevantes por hábitat</h2><EvidenceTag kind="RANKING"/></div>
    <label className="label scenario-pick">Hábitat tripulado<select value={id} onChange={e => setId(e.target.value as HabitatId)}>
      {HABITAT_PROFILES.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
    <p className="habitat-atm">
      <ParamValue p={r.habitat.oxygen} label="O₂" set={scenarios}/>
      <ParamValue p={r.habitat.pressure} label="Presión" set={scenarios}/>
      <ParamValue p={r.habitat.gravity} label="Gravedad" set={scenarios}/>
    </p>
    <p className="rank-crit">{r.note}</p>
    <div className="table-scroll"><table className="many habitat-table">
      <caption className="sr">Investigaciones PSI ordenadas por relevancia para {profile.label}</caption>
      <thead><tr><th scope="col">#</th><th scope="col">Investigación</th><th scope="col">Puntos</th><th scope="col">Desglose</th></tr></thead>
      <tbody>{(all ? r.rows : r.rows.slice(0, TOP)).map((row, i) => <tr key={row.psiId}>
        <td>{i + 1}</td>
        <th scope="row"><a href={psiUrl(row.psiId)} target="_blank" rel="noreferrer">{row.psiId}</a> · {row.programa}<small className="row-note">{row.titulo}</small></th>
        <td><span className="rank-score">{row.score}/{row.max}</span><span className="rank-bar" aria-hidden="true"><i style={{width: `${(row.score / row.max) * 100}%`}}/></span></td>
        <td><details><summary className="crit-chips">{row.breakdown.some(b => b.points > 0) ? row.breakdown.filter(b => b.points > 0).map(b => <span key={b.id} className="crit-chip">{b.label}</span>) : 'Ningún criterio cumplido'}</summary>
          <ul>{row.breakdown.map(b => <li key={b.id}><strong>{b.label}: {b.points}/{b.max}.</strong> {b.detail}</li>)}</ul></details></td>
      </tr>)}</tbody>
    </table></div>
    {r.rows.length > TOP && <button className="btn quiet habitat-more" aria-expanded={all} onClick={() => setAll(a => !a)}>{all ? `Ver solo las ${TOP} primeras` : `Ver las ${r.rows.length} investigaciones`}</button>}
    <h3 className="centro-sub">Lectura del ranking</h3>
    <InsightList items={insights} empty="Sin tablas ingeridas que interpretar."/>
    <details><summary>Cómo se calcula</summary><ul>{HABITAT_CRITERIA.map(c => <li key={c.id}><strong>{c.label}</strong> ({c.max} {c.max === 1 ? 'punto' : 'puntos'}): {c.origin}.</li>)}</ul>
      <p className="body-note">Desempate por número PSI. Nave y estación comparten el perfil de cabina en microgravedad; base lunar y rover presurizado comparten la atmósfera de exploración del reto. Las tablas se descargan en «Datos PSI».</p></details>
  </section>;
}
