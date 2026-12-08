/** RF-47 y RF-48 · Qué investigación respalda cada control y equipo de seguridad, y aplicaciones en la Tierra, según la
 * página oficial del reto. La clasificación por ejes de PYROS se muestra aparte. Vive en Análisis SI. */
import { useMemo } from 'react';
import type { TableRecord } from '../data/psi/ingest';
import type { Inventory } from '../data/psi/inventory';
import { AXIS_LABELS, CHALLENGE_SOURCE_ID, EARTH_APPLICATIONS, EARTH_LIMIT, EARTH_LOCATOR, safetyMap, type SafetyInvestigation } from '../data/safety';
import type { ScenarioSet } from '../data/schema';
import { EvidenceTag } from './EvidenceTag';

function Investigations({rows}: {rows: SafetyInvestigation[]}) {
  return <ul className="safety-inv">{rows.map(r => <li key={r.psiId}>
    <a href={r.url} target="_blank" rel="noreferrer">{r.psiId}</a> · {r.programa}
    <small>{r.titulo}{r.hasTable ? ' · tabla ingerida' : ' · sin tabla ingerida'}</small>
  </li>)}</ul>;
}

export function SafetyPanel({scenarios, inventory, tables}: {scenarios: ScenarioSet; inventory: Inventory; tables: TableRecord[]}) {
  const map = useMemo(() => safetyMap(inventory, tables), [inventory, tables]);
  const src = scenarios.sources.find(s => s.id === CHALLENGE_SOURCE_ID);
  const cite = (locator: string) => src
    ? <a className="cite" href={src.url} target="_blank" rel="noreferrer" title={`${src.title} · consultada el ${src.accessed}`}>Reto · {locator} ↗</a>
    : <span className="cite">Reto · {locator}</span>;
  return <section className="panel safety" aria-labelledby="centro-seguridad">
    <div className="panel-top"><h2 id="centro-seguridad">Investigación por control y equipo de seguridad</h2><EvidenceTag kind="DATO PUBLICADO"/></div>
    <p className="rank-crit">Los vínculos vienen de la página oficial del reto{src ? `, consultada el ${src.accessed}` : ''}. Las demás investigaciones con el mismo eje aparecen aparte como clasificación de PYROS.</p>
    <div className="safety-axes">{map.map(a => <section key={a.axis} className="safety-axis" aria-labelledby={`seguridad-${a.axis}`}>
      <h3 id={`seguridad-${a.axis}`} className="centro-sub">{a.label}</h3>
      <ul className="safety-controls">{a.controls.map(c => <li key={c.id}>
        <strong>{c.label}</strong>
        <p>{c.challenge} {cite(c.locator)}</p>
        {c.rows.length ? <Investigations rows={c.rows}/>
          : <p className="safety-gap"><span className="evidence-tag tag-limite">LÍMITE</span> El reto no vincula una investigación PSI a este control: es un vacío de evidencia en PYROS.</p>}
      </li>)}</ul>
      {a.pyros.length > 0 && <div className="safety-pyros">
        <p><span className="evidence-tag tag-supuesto">CLASIFICACIÓN PYROS</span> También tienen el eje {a.label.toLocaleLowerCase('es')} en el inventario, sin vínculo del reto:</p>
        <Investigations rows={a.pyros}/>
      </div>}
    </section>)}</div>
    <h3 className="centro-sub" id="centro-tierra">Aplicaciones en la Tierra <EvidenceTag kind="DATO PUBLICADO"/></h3>
    <ul className="claims earth-list" aria-labelledby="centro-tierra">{EARTH_APPLICATIONS.map(e => <li key={e.id}>
      <strong>{e.label}.</strong> {e.text} {cite(EARTH_LOCATOR)}
      {e.axis && <small className="safety-axis-note">Eje relacionado (clasificación PYROS): {AXIS_LABELS[e.axis].toLocaleLowerCase('es')}.</small>}
    </li>)}</ul>
    <p className="safety-gap"><span className="evidence-tag tag-limite">LÍMITE</span> {EARTH_LIMIT}</p>
  </section>;
}
