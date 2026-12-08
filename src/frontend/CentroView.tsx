/** Centro de inteligencia SI (RF-32 a RF-36). En el reto NASA Space Apps, «SI» designa la inteligencia artificial.
 * Una selección de evidencia coordina tabla, gráficas, ensayos comparables, clasificaciones, interpretación y escena 3D.
 * Se carga en diferido: el inventario PSI, Zod y la escena 3D quedan fuera del fragmento principal. */
import { lazy, Suspense, useRef, useState, type KeyboardEvent } from 'react';
import inventoryData from '../../data/psi/inventario.json';
import manifestData from '../../data/psi/manifest.json';
import { manifestSchema, parseInventory, type ProgramId } from '../data/psi/inventory';
import { psiChartColumns, psiSeries, psiUrl, scatter, type Ref, type Statement } from '../data/centro';
import type { TableRecord } from '../data/psi/ingest';
import type { Catalog, Measurement, Run, ScenarioSet } from '../data/schema';
import { DEFAULT_WEIGHTS } from '../data/ranking';
import { selectionInsights } from '../data/insights';
import { linearTrend, trendStatements, TREND_METHOD, varyingConditions } from '../data/trend';
import { Chart, type ChartSeries } from './Charts';
import { EvidenceTag } from './EvidenceTag';
import { HabitatPanel } from './HabitatPanel';
import { InsightList } from './Insights';
import { SafetyPanel } from './SafetyPanel';
import { RecommendationPanel } from './RecommendationPanel';
import { ScientistConversation } from './ScientistChat';
import { useCentro, type CentroVM } from './viewmodels/useCentro';
import { useScientistChat } from './viewmodels/useScientistChat';
import type { ServerVM } from './viewmodels/useServer';

const Lab3D = lazy(() => import('../sim-engine/Scene3D'));
const inventory = parseInventory(inventoryData);
const manifest = manifestSchema.parse(manifestData);
// Tablas experimentales ingeridas (data/psi/tablas/*.json, generadas por `npm run psi:ingest`): pocos KB, viajan en este fragmento.
const bundledTables: TableRecord[] = Object.values(import.meta.glob<{tablas: TableRecord[]}>('../../data/psi/tablas/*.json', {eager: true, import: 'default'})).flatMap(f => f.tablas);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const STATUS: Record<string, string> = {integrado: 'Integrado', parcial: 'Parcial', pendiente: 'Pendiente', inaccesible: 'Inaccesible', 'requiere-registro': 'Requiere registro'};
const pct = (x: number) => `${Math.round(x * 100)} %`;
const fmt = (x: number) => x.toLocaleString('es-EC', {maximumFractionDigits: 3});
const cellText = (m: Measurement | null | undefined) => !m || m.value === null ? 'no reportado' : `${m.value}${m.unit ? ' ' + m.unit : ''}`;

function SourceLink({catalog, id}: {catalog: Catalog; id: string}) {
  const s = catalog.sources.find(x => x.id === id);
  return s ? <a className="cite" href={s.url} target="_blank" rel="noreferrer" title={`${s.title} · ${s.locator}`}>fuente {id} ↗</a> : <code>{id}</code>;
}

function Filters({vm, catalog}: {vm: CentroVM; catalog: Catalog}) {
  return <aside className="panel centro-filters" aria-labelledby="centro-filtros">
    <h2 id="centro-filtros">Evidencia</h2>
    <div className="centro-fields">
      {vm.facets.map(f => 'options' in f
        ? <label className="label" key={f.key}>{f.label}<small className="facet-scope">filtra {f.scope}</small>
          <select value={vm.filters[f.key]} onChange={e => vm.setFilter(f.key, e.target.value as never)}>
            <option value="">Todos</option>
            {f.options.map(o => <option key={o.value} value={o.value}>{o.label}{f.key !== 'psiId' ? ` (${o.runs} corrida${o.runs === 1 ? '' : 's'})` : ''}</option>)}
          </select></label>
        : <fieldset className="range" key={f.key}><legend>{f.label} ({f.unit}) <small>publicado: {fmt(f.range[0])}–{fmt(f.range[1])}{f.missing ? ` · ${f.missing} sin dato` : ''}</small></legend>
          <label className="sr" htmlFor={'c-' + f.key + '-min'}>{f.label} mínimo</label><input id={'c-' + f.key + '-min'} inputMode="decimal" placeholder="mín." value={vm.ranges[f.key][0]} onChange={e => vm.setRange(f.key, 0, e.target.value)}/>
          <label className="sr" htmlFor={'c-' + f.key + '-max'}>{f.label} máximo</label><input id={'c-' + f.key + '-max'} inputMode="decimal" placeholder="máx." value={vm.ranges[f.key][1]} onChange={e => vm.setRange(f.key, 1, e.target.value)}/>
        </fieldset>)}
    </div>
    {vm.fixed.map(f => <p className="fixed-facet" key={f.label}><strong>{f.label}:</strong> {f.value}. <small>{f.note}</small></p>)}
    <button className="btn quiet" onClick={vm.clear}>Limpiar filtros</button>
    {vm.filtered instanceof Error ? <p className="notice" role="alert">{vm.filtered.message}</p> : <>
      <h3 className="centro-sub">Corridas <span className="counter" aria-live="polite">{vm.runs.length} seleccionadas de {vm.filtered.length} filtradas · {catalog.runs.length} en el catálogo</span></h3>
      <ul className="run-list">{vm.filtered.map(r => <li key={r.id}><label className="check">
        <input type="checkbox" checked={!vm.excluded.includes(r.id)} onChange={() => vm.toggle(r.id)}/>
        <strong>{r.id}</strong> <span>{r.title}</span> <small>{r.campaign} · {r.type}</small></label></li>)}</ul>
      {!vm.filtered.length && <p className="body-note">{vm.filters.program ? `El programa ${vm.filters.program} no tiene corridas en el catálogo; su estado PSI aparece en «Datos PSI de la selección».` : 'Sin corridas para estos filtros.'}</p>}
    </>}
  </aside>;
}

function EvidenceTable({vm, catalog}: {vm: CentroVM; catalog: Catalog}) {
  if (!vm.runs.length) return <p className="body-note">Selecciona al menos una corrida para ver sus valores.</p>;
  const keys = vm.comparison ? vm.comparison.rows : vm.runs[0].measurements.map(m => ({key: m.key, role: m.role, label: m.label, cells: [m], relation: null, note: ''}));
  return <>
    {vm.comparison && vm.comparison.warnings.length > 0 && <ul className="warnings">{vm.comparison.warnings.map(w => <li key={w}>{w}</li>)}</ul>}
    <div className="table-scroll"><table className="many">
      <caption className="sr">Condiciones y observaciones publicadas de la selección</caption>
      <thead><tr><th scope="col">Variable</th>{vm.runs.map(r => <th key={r.id} scope="col">{r.id}</th>)}</tr></thead>
      <tbody>{keys.map(row => <tr key={row.role + row.key}>
        <th scope="row">{row.label}<small>{row.role === 'condition' ? 'condición' : 'observación'}{row.note && row.relation !== 'faltante' ? ` · ${row.note}` : ''}</small></th>
        {row.cells.map((m, i) => <td key={i} className={!m || m.value === null ? 'missing' : ''}>{cellText(m)}{m && <SourceLink catalog={catalog} id={m.sourceId}/>}</td>)}
      </tr>)}</tbody>
    </table></div>
  </>;
}

function ScatterPanel({vm, catalog}: {vm: CentroVM; catalog: Catalog}) {
  if (!vm.axes) return <p className="body-note">La selección no tiene dos variables numéricas reportadas por al menos dos corridas en una unidad común. No se dibuja nada para no inventar puntos.</p>;
  const s = scatterOf(vm);
  const invs = [...new Set(vm.runs.map(r => r.investigationId))];
  const series: ChartSeries[] = invs.map((inv, i): ChartSeries => ({id: inv, label: `${catalog.investigations.find(x => x.id === inv)?.name ?? inv} · dato publicado`, tone: i ? 'b' : 'a',
    points: s.points.filter(p => vm.runs.find(r => r.id === p.runId)!.investigationId === inv).map(p => ({x: p.x, y: p.y, label: p.runId, note: `fuente ${p.sources.join(', ')}`}))}))
    .filter(x => x.points.length);
  return <>
    <div className="axis-pick">
      {([0, 1] as const).map(i => <label className="label" key={i}>{i ? 'Eje Y' : 'Eje X'}<select value={vm.axes![i]} onChange={e => vm.setAxis(i, e.target.value)}>
        {vm.variables.map(v => <option key={v.key} value={v.key} disabled={v.key === vm.axes![1 - i]}>{v.label} ({v.unit}) · n = {v.n}</option>)}</select></label>)}
    </div>
    <Chart title={`${s.y.label} frente a ${s.x.label}`} x={s.x} y={s.y} series={series}
      summary={`${s.n} corridas con ambos valores publicados. ${s.points.map(p => `${p.runId}: ${fmt(p.x)} ${s.x.unit}, ${fmt(p.y)} ${s.y.unit}`).join('; ')}.`}/>
    <p className="body-note"><EvidenceTag kind="DATO PUBLICADO"/> n = {s.n}. {s.x.note === s.y.note ? s.x.note : `${s.x.label}: ${s.x.note} ${s.y.label}: ${s.y.note}`} Cada punto cita su fuente (pasa el puntero o abre los datos).{s.missing.length > 0 && ` Sin dato: ${s.missing.map(m => `${m.runId} (${m.reason})`).join('; ')}.`} Sin réplicas ni barras de error publicadas: los puntos no forman una ley.</p>
  </>;
}
// La dispersión se calcula aquí para que un cambio de ejes no recalcule el resto de la selección.
const scatterOf = (vm: CentroVM) => scatter(vm.runs, vm.axes![0], vm.axes![1]);

function D2Panel({vm, catalog}: {vm: CentroVM; catalog: Catalog}) {
  if (!vm.d2.length) return null;
  const series: ChartSeries[] = vm.d2.flatMap((c, i): ChartSeries[] => [
    {id: c.runId + '-modelo', label: `${c.runId} · ley d² calculada`, tone: i ? 'b' : 'a', line: true, points: c.points.map((p, j) => ({x: p.t, y: p.d2, label: `${c.runId} t${j}`}))},
    {id: c.runId + '-dato', label: `${c.runId} · d₀² y d_ext² publicados (en el tiempo publicado)`, tone: 'data', points: [
      {x: 0, y: c.published.d0 ** 2, label: `${c.runId} inicio`, note: `d₀ = ${c.published.d0} mm`},
      ...(c.published.burnTime ? [{x: c.published.burnTime, y: c.published.extinctionDiameter ** 2, label: `${c.runId} extinción`, note: `d_ext = ${c.published.extinctionDiameter} mm a ${c.published.burnTime} s`}] : [])]},
  ]);
  return <div className="d2-block">
    <h3 className="centro-sub">Ley d² de las gotas <EvidenceTag kind="RESULTADO DEL MODELO"/> <EvidenceTag kind="DATO PUBLICADO"/></h3>
    <Chart title="Diámetro de gota al cuadrado frente al tiempo" x={{label: 'Tiempo', unit: 's'}} y={{label: 'd²', unit: 'mm²'}} series={series} zeroY
      summary={vm.d2.map(c => `${c.runId}: la ley d² calculada se extingue a ${fmt(c.duration)} s; el tiempo publicado es ${c.published.burnTime ?? 'no reportado'} s`).join('. ')}/>
    <ul className="body-note">{vm.d2.map(c => <li key={c.runId}><strong>{c.runId}.</strong> {c.formula} Duración calculada {fmt(c.duration)} s{c.difference ? `; publicada ${c.published.burnTime} s; diferencia ${c.difference.seconds >= 0 ? '+' : '−'}${fmt(Math.abs(c.difference.seconds))} s (${c.difference.seconds >= 0 ? '+' : '−'}${fmt(Math.abs(c.difference.relative * 100))} %)` : ''}. {c.published.sources.map(id => <SourceLink key={id} catalog={catalog} id={id}/>)}</li>)}</ul>
    <p className="body-note">Una diferencia grande indica que K constante no describe toda la combustión de esa gota; PYROS no atribuye su causa.</p>
  </div>;
}

function PsiTableChart({table}: {table: TableRecord}) {
  const {numeric, x, y, unplottable} = psiChartColumns(table);
  const [cols, setCols] = useState<[string, string]>([x, y]);
  const [showTrend, setShowTrend] = useState(false);
  if (numeric.length < 2) return <p className="body-note">{table.psiId}: la tabla ingerida tiene {numeric.length} columna(s) numérica(s); no hay par que graficar.</p>;
  const s = psiSeries(table, cols[0], cols[1]);
  const label = (c: {name: string; unit: string | null}) => c.name + (c.unit ? ` (${c.unit})` : '');
  // RF-55 · la tendencia se calcula solo a petición y nunca sustituye a los puntos publicados.
  const trend = showTrend ? linearTrend(s.points) : null;
  const trendSeries: ChartSeries[] = trend ? [
    {id: 'tendencia', label: 'Tendencia lineal · RESULTADO DEL MODELO', tone: 'model', line: true, points: trend.band.map(b => ({x: b.x, y: b.fit, label: 'recta'}))},
    {id: 'banda-baja', label: 'Banda del 95 % de la recta media', tone: 'model', line: true, band: true, points: trend.band.map(b => ({x: b.x, y: b.lo, label: 'límite inferior'}))},
    {id: 'banda-alta', label: 'Banda del 95 % (límite superior)', tone: 'model', line: true, band: true, points: trend.band.map(b => ({x: b.x, y: b.hi, label: 'límite superior'}))},
  ] : [];
  return <div className="psi-table-chart">
    <h3>{table.psiId} · tabla experimental <EvidenceTag kind="DATO PUBLICADO"/></h3>
    <div className="axis-pick">{([0, 1] as const).map(i => <label className="label" key={i}>{i ? 'Eje Y' : 'Eje X'}<select value={cols[i]} onChange={e => setCols(c => (i ? [c[0], e.target.value] : [e.target.value, c[1]]) as [string, string])}>
      {numeric.map(c => <option key={c.name} value={c.name} disabled={c.name === cols[1 - i]}>{label(c)} · {c.missing} ausentes</option>)}</select></label>)}</div>
    <Chart title={`${table.psiId}: ${s.y.name} frente a ${s.x.name}`} x={{label: s.x.name, unit: s.x.unit}} y={{label: s.y.name, unit: s.y.unit}}
      series={[{id: table.psiId, label: `${table.psiId} · ${s.n} filas de la tabla experimental`, tone: 'data', points: s.points.map(p => ({x: p.x, y: p.y, label: `fila ${p.row}`}))}, ...trendSeries]}
      summary={`${s.n} filas con ambos valores; ${s.missingRows.length} filas con un valor ausente.${trend ? ` Con tendencia lineal: pendiente ${trend.slope.toLocaleString('es-EC', {maximumSignificantDigits: 4})} y R² ${trend.r2.toLocaleString('es-EC', {maximumSignificantDigits: 3})}.` : ''}`}/>
    <label className="check trend-toggle"><input type="checkbox" checked={showTrend} onChange={e => setShowTrend(e.target.checked)}/> Mostrar tendencia lineal con su incertidumbre</label>
    {showTrend && (trend
      ? <div className="trend-box" role="group" aria-label={`Tendencia lineal de ${table.psiId}`}>
        <ul>{trendStatements(trend, s.x, s.y, varyingConditions(table, cols, s.points.map(p => p.row))).map(l => <li key={l.text}>{l.kind === 'LÍMITE' ? <span className="evidence-tag tag-limite">LÍMITE</span> : <EvidenceTag kind={l.kind}/>} {l.text}</li>)}</ul>
        <p className="body-note">Método: {TREND_METHOD}</p>
      </div>
      : <p className="body-note">No se calcula una tendencia: hacen falta al menos tres filas con ambos valores y variación en el eje X.</p>)}
    <p className="body-note">n = {s.n} filas{s.missingRows.length ? `; filas sin uno de los valores (no imputadas): ${s.missingRows.slice(0, 12).join(', ')}${s.missingRows.length > 12 ? '…' : ''}` : ''}. Archivo <code>{s.source.archivo}</code> · sha256 <code>{s.source.sha256.slice(0, 12)}…</code> · licencia {s.source.licencia ?? 'no reportada'} · <a href={psiUrl(table.psiId)} target="_blank" rel="noreferrer">página PSI ↗</a>.</p>
    <p className="body-note">Nombres y unidades tal como los publica la tabla de PSI, que no muestra subíndices ni superíndices. Cada punto es una fila: PYROS no ajusta curvas ni promedia, salvo la tendencia lineal que se pide con la casilla.{unplottable.length ? ` Sin graficar porque la fuente mezcla números con otros símbolos («�», «~»): ${unplottable.map(label).join(', ')}.` : ''}</p>
  </div>;
}

function PsiPanel({vm}: {vm: CentroVM}) {
  const invs = vm.psi.flatMap(p => p.investigaciones.map(i => ({...i, programa: p.programa, estado: p.estado})));
  const scoped = !!(vm.filters.program || vm.filters.psiId);
  const integratedPrograms = vm.psi.filter(p => p.estado === 'integrado').length;
  return <section className="panel centro-psi" aria-labelledby="centro-psi">
    <div className="panel-top"><h2 id="centro-psi">Datos PSI de la selección</h2><span className="counter">{plural(manifest.files.length, 'archivo ingerido', 'archivos ingeridos')} · {integratedPrograms} de {vm.psi.length} programas integrados</span></div>
    {vm.tables.map(t => <PsiTableChart key={t.psiId + t.archivo} table={t}/>)}
    {!vm.tables.length && <p className="body-note">Ninguna serie PSI de esta selección se grafica: no hay tablas experimentales ingeridas para ella en el manifiesto. No se muestran puntos de ejemplo.</p>}
    {scoped ? <div className="table-scroll"><table className="many">
      <caption className="sr">Estado de las investigaciones PSI de la selección</caption>
      <thead><tr><th scope="col">Investigación</th><th scope="col">Tabla experimental</th><th scope="col">Datos completos</th><th scope="col">Licencia</th></tr></thead>
      <tbody>{invs.map(i => { const [tabla, todo] = [i.activos.find(a => a.tipo === 'tabla-experimental'), i.activos.find(a => a.tipo === 'datos-completos')]; return <tr key={i.psiId}>
        <th scope="row"><a href={i.url} target="_blank" rel="noreferrer">{i.psiId} ↗</a><small>{i.programa} · {i.titulo}</small></th>
        <td>{tabla ? <><span className={'status status-' + tabla.estado}>{STATUS[tabla.estado]}</span><small className="row-note">{tabla.motivo}</small></> : <span className="missing">PSI no muestra tabla</span>}</td>
        <td>{todo && <><span className={'status status-' + todo.estado}>{STATUS[todo.estado]}</span><small className="row-note">{i.tamanoDeclarado} declarados · {todo.motivo}</small></>}</td>
        <td>{i.licencia ?? <span className="missing">no reportado</span>}</td></tr>; })}</tbody>
    </table></div>
      : <ul className="psi-chips" aria-label="Estado PSI por programa">{vm.psi.map(p => <li key={p.programa}><button className="chip" onClick={() => vm.setFilter('program', p.programa)}>{p.programa} <span className={'status status-' + p.estado}>{STATUS[p.estado]}</span> <small>{p.integrados}/{p.total}</small></button></li>)}</ul>}
    <p className="body-note">Estados posibles: integrado, parcial, pendiente, inaccesible o requiere registro, calculados con el manifiesto de ingesta. Los volúmenes de MB a TB no se descargan en el navegador ni se versionan.</p>
  </section>;
}

function ComparablePanel({vm}: {vm: CentroVM}) {
  if (!vm.comparable) return <p className="body-note">Sin selección.</p>;
  return <>
    <details className="criteria"><summary>Criterios de comparabilidad ({vm.comparable.criteria.length}) <EvidenceTag kind="SUPUESTO"/></summary><ul>{vm.comparable.criteria.map(c => <li key={c}>{c}</li>)}</ul></details>
    {vm.comparable.groups.length ? <ul className="groups">{vm.comparable.groups.map(g => <li key={g.runIds.join()}><strong>{g.runIds.join(' · ')}</strong>
      {g.differs.length > 0 && <p><span className="relation different">Cambia</span> {g.differs.join(' ')}</p>}
      {g.notes.map(n => <p key={n} className="body-note">{n}</p>)}</li>)}</ul>
      : <p className="body-note">Ningún par de la selección cumple todos los criterios.</p>}
    {vm.comparable.singles.length > 0 && <ul className="singles">{vm.comparable.singles.map(s => <li key={s.runId}><strong>{s.runId}</strong> sin par comparable: {s.reason}</li>)}</ul>}
  </>;
}

function RankingPanels({vm}: {vm: CentroVM}) {
  const [sim, cov, risk] = vm.ranking;
  return <>
    <label className="label scenario-pick">Escenario de referencia para la similitud<select value={vm.scenario.id} onChange={e => vm.setScenarioId(e.target.value)}>
      {vm.scenarios.map(s => <option key={s.id} value={s.id}>{s.name} · {s.gravity.value} m/s²</option>)}</select></label>
    <div className="rank-cards">
      <article className="rank-card" aria-labelledby="rk-sim">
        <h3 id="rk-sim">1 · Similitud <EvidenceTag kind={sim.kind}/></h3><p className="rank-crit">{sim.title}. {sim.criterion}</p>
        <p className="body-note">Pesos: O₂ {sim.weights.oxygen}, presión {sim.weights.pressure}, flujo {sim.weights.flow}, gravedad {sim.weights.gravity} (se editan en «Escenarios»).</p>
        {sim.rows.length ? <table className="many"><caption className="sr">Similitud por corrida</caption><thead><tr><th scope="col">Corrida</th><th scope="col">Similitud</th><th scope="col">Variables usadas</th></tr></thead>
          <tbody>{sim.rows.map(r => <tr key={r.runId}><th scope="row">{r.runId}</th><td>{pct(r.score)}</td><td>{pct(r.coverage)}<small className="row-note">{r.breakdown.filter(b => b.status === 'ausente').map(b => `${b.variable}: ausente, no se imputa`).join('; ') || 'todas presentes'}</small></td></tr>)}</tbody></table>
          : <p className="body-note">Sin corridas seleccionadas.</p>}
        {sim.rows.length > 0 && <details><summary>Desglose por variable</summary><ul>{sim.rows.map(r => <li key={r.runId}><strong>{r.runId}:</strong> {r.breakdown.map(b => `${b.variable} ${b.status === 'presente' ? pct(b.similarity) : 'ausente'} (peso ${b.weight})`).join(' · ')}</li>)}</ul></details>}
      </article>
      <article className="rank-card" aria-labelledby="rk-cov">
        <h3 id="rk-cov">2 · Cobertura de la evidencia <EvidenceTag kind={cov.kind}/></h3><p className="rank-crit">{cov.criterion}</p>
        {cov.rows.length ? <table className="many"><caption className="sr">Cobertura de la evidencia por corrida</caption><thead><tr><th scope="col">Corrida</th><th scope="col">Campos</th><th scope="col">Fuentes · incertidumbre</th></tr></thead>
          <tbody>{cov.rows.map(r => <tr key={r.runId}><th scope="row">{r.runId}</th><td>{r.reported}/{r.known} ({pct(r.score)})<small className="row-note">{r.breakdown.filter(b => b.status === 'no reportado').map(b => b.label).join(', ') || 'sin faltantes'}</small></td><td>{r.sources.join(', ')}<small className="row-note">{r.uncertainty ? `${r.uncertainty} con incertidumbre` : 'ninguna incertidumbre publicada'}</small></td></tr>)}</tbody></table>
          : <p className="body-note">Sin corridas seleccionadas.</p>}
      </article>
      <article className="rank-card risk-card" aria-labelledby="rk-risk">
        <h3 id="rk-risk">3 · {risk.title}: no disponible</h3><p className="rank-crit">{risk.reason}</p>
        <details><summary>Datos que harían falta ({risk.missing.length})</summary><ul>{risk.missing.map(m => <li key={m}>{m}</li>)}</ul></details>
      </article>
    </div>
  </>;
}

function RefView({r}: {r: Ref}) {
  return r.type === 'fuente' ? <a href={r.url} target="_blank" rel="noreferrer" title={r.label}>{r.id} ↗</a>
    : <details className="calc"><summary>cálculo</summary><span>{r.detail}</span></details>;
}
/** RF-53 · Una frase con varias fuentes las reúne en un solo desplegable en vez de una fila de enlaces. */
function Refs({refs}: {refs: Ref[]}) {
  const src = refs.filter(r => r.type === 'fuente'), calc = refs.filter(r => r.type === 'calculo');
  return <span className="cites">
    {calc.map(r => <RefView key={r.id} r={r}/>)}
    {src.length === 1 ? <RefView r={src[0]}/> : src.length > 1 && <details className="calc refs"><summary>{src.length} fuentes</summary><span className="refs-list">{src.map(r => <RefView key={r.id} r={r}/>)}</span></details>}
  </span>;
}
const GROUPS = [['DATO PUBLICADO', 'Datos publicados'], ['RESULTADO DEL MODELO', 'Cálculos del modelo'], ['LÍMITE', 'Límites']] as const;
function Summary({items}: {items: Statement[]}) {
  if (!items.length) return <p className="body-note">Selecciona corridas para generar el resumen.</p>;
  return <details className="summary-more"><summary>Toda la evidencia de la selección <span className="counter">{plural(items.length, 'frase', 'frases')} con su fuente o cálculo</span></summary>
    <div className="summary-groups">{GROUPS.map(([kind, title]) => { const xs = items.filter(s => s.kind === kind); return xs.length > 0 && <section className="summary-group" key={kind}>
      <h4>{kind === 'LÍMITE' ? <span className="evidence-tag tag-limite">LÍMITE</span> : <EvidenceTag kind={kind}/>} {title} <span className="counter">{xs.length}</span></h4>
      <ul className="claims summary-list">{xs.map(s => <li key={s.text}>{s.text} <Refs refs={s.refs}/></li>)}</ul></section>; })}</div>
  </details>;
}

/** Condiciones registradas (y campaña) que no coinciden entre las corridas de un grupo comparable, con sus valores. */
function changes(runs: Run[]): string[] {
  const keys = [...new Set(runs.flatMap(r => r.measurements.filter(m => m.role === 'condition').map(m => m.key)))];
  const out = keys.flatMap(key => {
    const ms = runs.map(r => r.measurements.find(m => m.role === 'condition' && m.key === key));
    if (new Set(ms.map(m => m?.value ?? null)).size < 2) return [];
    return [`${ms.find(Boolean)!.label}: ${runs.map((r, i) => `${r.id} ${cellText(ms[i])}`).join(', ')}.`];
  });
  if (new Set(runs.map(r => r.campaign)).size > 1) out.push(`Campaña: ${runs.map(r => `${r.id} ${r.campaign}`).join(', ')}.`);
  return out;
}
const listJoin = (xs: string[]) => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] ?? '';
/** RF-53 · «Lo esencial»: tres frases llanas calculadas con la misma selección; no añaden cifras nuevas. */
function Essentials({vm, catalog, go}: {vm: CentroVM; catalog: Catalog; go: (t: Tab) => void}) {
  if (!vm.runs.length) return <p className="body-note">Marca al menos una corrida en «Evidencia» para ver lo esencial.</p>;
  const invs = [...new Set(vm.runs.map(r => r.investigationId))].map(id => catalog.investigations.find(i => i.id === id)?.name ?? id);
  const types = [...new Set(vm.runs.map(r => r.type.toLocaleLowerCase('es')))];
  const groups = vm.comparable?.groups ?? [];
  const limit = vm.summary.find(s => s.kind === 'LÍMITE');
  const published = vm.summary.filter(s => s.kind === 'DATO PUBLICADO').length;
  return <div className="essentials">
    <article className="essential"><h3>Qué estás viendo</h3>
      <p><strong>{plural(vm.runs.length, 'corrida', 'corridas')}</strong> de {listJoin(invs)}, con muestras de tipo {listJoin(types)}.</p>
      <p className="body-note">{plural(published, 'dato publicado resumido', 'datos publicados resumidos')}, cada uno con su fuente. <button className="text-link" onClick={() => go('datos')}>Ver valores y gráficas</button></p></article>
    <article className="essential"><h3>Qué cambió entre ensayos comparables</h3>
      {groups.length ? <ul>{groups.map(g => { const c = changes(g.runIds.map(id => vm.runs.find(r => r.id === id)!)); return <li key={g.runIds.join()}><strong>{listJoin(g.runIds)}</strong>: {c.length ? c.join(' ') : 'ninguna condición registrada cambia.'}</li>; })}</ul>
        : <p>{vm.runs.length < 2 ? 'Con una sola corrida no hay comparación.' : 'Ningún par cumple los criterios de comparación: cambian varias cosas a la vez.'}</p>}
      <p className="body-note"><button className="text-link" onClick={() => go('comparar')}>Ver por qué son comparables</button></p></article>
    <article className="essential is-limit"><h3>Qué no se puede concluir</h3><p>{limit?.text}</p></article>
  </div>;
}

type Tab = 'resumen' | 'datos' | 'comparar' | 'habitat' | 'escena';
const TABS: {id: Tab; label: string; hint: string}[] = [
  {id: 'resumen', label: 'Resumen', hint: 'Lo esencial y la interpretación'},
  {id: 'datos', label: 'Datos y gráficas', hint: 'Valores, gráficas y tablas PSI'},
  {id: 'comparar', label: 'Comparar y clasificar', hint: 'Comparables y clasificaciones'},
  {id: 'habitat', label: 'Hábitats y seguridad', hint: 'Relevancia y controles'},
  {id: 'escena', label: 'Escena 3D', hint: 'Una corrida o dos lado a lado'},
];
/** Pestañas ARIA: flechas, Inicio y Fin mueven el foco y la selección. */
function Tabs({tab, setTab}: {tab: Tab; setTab: (t: Tab) => void}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = TABS.length, to = {ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1}[e.key];
    if (to === undefined) return;
    e.preventDefault(); setTab(TABS[to].id); refs.current[to]?.focus();
  };
  return <div className="centro-tabs" role="tablist" aria-label="Secciones de Análisis SI">{TABS.map((t, i) =>
    <button key={t.id} ref={el => { refs.current[i] = el; }} role="tab" id={'tab-' + t.id} aria-selected={tab === t.id} aria-controls={'panel-' + t.id}
      tabIndex={tab === t.id ? 0 : -1} onClick={() => setTab(t.id)} onKeyDown={e => onKey(e, i)}><span>{t.label}</span><small>{t.hint}</small></button>)}</div>;
}
function TabPanel({id, tab, children}: {id: Tab; tab: Tab; children: React.ReactNode}) {
  return <div role="tabpanel" id={'panel-' + id} aria-labelledby={'tab-' + id} hidden={tab !== id} className="centro-panel">{children}</div>;
}

function Scene({vm, catalog, scenarios}: {vm: CentroVM; catalog: Catalog; scenarios: ScenarioSet}) {
  const runs: Run[] = vm.runs;
  const first = vm.pair?.[0] ?? runs[0]?.id;
  return <section className="panel centro-3d" aria-labelledby="centro-3d">
    <div className="panel-top"><h2 id="centro-3d">Escena 3D de la selección</h2>
      <div className="segment" role="group" aria-label="Escena 3D">
        <button aria-pressed={vm.view3d === 'off'} onClick={() => vm.setView3d('off')}>Cerrada</button>
        <button aria-pressed={vm.view3d === 'una'} disabled={!runs.length} onClick={() => vm.setView3d('una')}>Una corrida</button>
        <button aria-pressed={vm.view3d === 'lado'} disabled={runs.length < 2} onClick={() => vm.setView3d('lado')}>Lado a lado</button>
      </div></div>
    <p className="body-note">La escena usa los parámetros publicados de cada corrida y el motor educativo, que no es un modelo validado de combustión. Se carga solo al abrirla para no frenar las gráficas.</p>
    {vm.view3d !== 'off' && vm.pair && <div className="axis-pick">{([0, 1] as const).slice(0, vm.view3d === 'lado' ? 2 : 1).map(i => <label className="label" key={i}>{vm.view3d === 'lado' ? (i ? 'Escena B' : 'Escena A') : 'Corrida'}<select value={vm.pair![i]} onChange={e => vm.setPair(i, e.target.value)}>
      {runs.map(r => <option key={r.id} value={r.id}>{r.id} · {r.title}</option>)}</select></label>)}</div>}
    {vm.view3d !== 'off' && first && <Suspense fallback={<p role="status">Cargando el laboratorio 3D…</p>}>
      <div className={vm.view3d === 'lado' ? 'scene-pair' : 'scene-one'}>
        <Lab3D key={'a-' + first} catalog={catalog} scenarios={scenarios} runId={first} title={vm.view3d === 'lado' ? `Escena A · ${first}` : `Escena 3D · ${first}`}/>
        {vm.view3d === 'lado' && vm.pair && <Lab3D key={'b-' + vm.pair[1]} catalog={catalog} scenarios={scenarios} runId={vm.pair[1]} title={`Escena B · ${vm.pair[1]}`}/>}
      </div>
      {vm.view3d === 'lado' && <p className="body-note">Las dos escenas usan la misma escala (1 unidad = 10 cm) y muestran su tabla de parámetros con origen y fuente.</p>}
    </Suspense>}
  </section>;
}

export default function CentroView({catalog, scenarios, server, program = ''}: {catalog: Catalog; scenarios: ScenarioSet; server: ServerVM; program?: '' | ProgramId}) {
  const vm = useCentro(catalog, scenarios, inventory, manifest, bundledTables, program);
  const chat = useScientistChat(server);
  const ia = server.config?.ia;
  const [tab, setTab] = useState<Tab>('resumen');
  const go = (t: Tab) => { setTab(t); document.getElementById('tab-' + t)?.focus(); };
  return <main id="main" className="wrap centro">
    <div className="page-title"><div><span className="eyebrow">Evidencia de combustión · Inteligencia artificial</span><h1>Comprende los hallazgos</h1>
      <p>Selecciona un programa para leer su resumen, comparar ensayos y consultar sus fuentes. Las gráficas y clasificaciones se actualizan con tu selección.</p></div></div>
    <p className="centro-status" role="status">
      <span>{catalog.runs.length} corridas publicadas</span><span>{inventory.investigaciones.length} investigaciones PSI · {plural(manifest.files.length, 'archivo ingerido', 'archivos ingeridos')}</span>
      <span>SI: {server.checking ? 'comprobando el servidor…' : server.online ? `servidor de PYROS · ${ia?.proveedor ?? 'modo evidencia, sin modelo configurado'}` : 'sin servidor · resumen determinista con fuentes'}</span>
    </p>
    <div className="centro-grid">
      <Filters vm={vm} catalog={catalog}/>
      <div className="centro-main">
        <Tabs tab={tab} setTab={setTab}/>
        <TabPanel id="resumen" tab={tab}>
          <section className="panel centro-si" aria-labelledby="centro-si"><div className="panel-top"><h2 id="centro-si">Lo esencial</h2></div>
            <Essentials vm={vm} catalog={catalog} go={go}/>
            <h3 className="centro-sub">Interpretación de la IA</h3>
            <InsightList items={selectionInsights(catalog, vm.runs)} empty="Marca al menos dos corridas para interpretar su comparación."/>
            <Summary items={vm.summary}/>
            <h3 className="centro-sub">Pregunta sobre estos hallazgos <EvidenceTag kind="INTERPRETACIÓN DE IA"/></h3>
            {server.online ? <ScientistConversation server={server} vm={chat} label="Conversación del Centro SI"
              suggestions={[...(vm.question ? [vm.question] : []), '¿Qué riesgo de incendio hay en la ISS?']}/>
              : <p className="notice" role="status">{server.checking ? 'Comprobando el servidor de PYROS…' : 'Sin servidor de PYROS: la consulta con modelo y verificación no está disponible en esta copia. Lo esencial y la interpretación de arriba se calculan en el navegador y citan su base. Para preguntar, usa a Pyro o «Consultar IA».'}</p>}
            <p className="body-note">La SI interpreta la evidencia recuperada; si no basta, se abstiene y dice qué falta. Una respuesta verificada automáticamente no es una certificación ni una garantía de seguridad.</p>
          </section>
        </TabPanel>
        <TabPanel id="datos" tab={tab}>
          <section className="panel" aria-labelledby="centro-tabla"><div className="panel-top"><h2 id="centro-tabla">Valores publicados</h2><EvidenceTag kind="DATO PUBLICADO"/></div><EvidenceTable vm={vm} catalog={catalog}/></section>
          <section className="panel" aria-labelledby="centro-graficas"><div className="panel-top"><h2 id="centro-graficas">Gráficas</h2></div>
            {vm.runs.length ? <><ScatterPanel vm={vm} catalog={catalog}/><D2Panel vm={vm} catalog={catalog}/></> : <p className="body-note">Sin corridas seleccionadas: no hay nada que graficar.</p>}</section>
          <PsiPanel vm={vm}/>
        </TabPanel>
        <TabPanel id="comparar" tab={tab}>
          <section className="panel" aria-labelledby="centro-comparables"><div className="panel-top"><h2 id="centro-comparables">Ensayos comparables</h2></div><ComparablePanel vm={vm}/></section>
          <section className="panel" aria-labelledby="centro-clasif"><div className="panel-top"><h2 id="centro-clasif">Clasificaciones</h2><small className="counter">similitud ≠ cobertura ≠ riesgo</small></div><RankingPanels vm={vm}/></section>
          <RecommendationPanel server={server} scenario={vm.scenario} weights={DEFAULT_WEIGHTS}/>
        </TabPanel>
        <TabPanel id="habitat" tab={tab}>
          <HabitatPanel scenarios={scenarios} inventory={inventory} tables={bundledTables}/>
          <SafetyPanel scenarios={scenarios} inventory={inventory} tables={bundledTables}/>
        </TabPanel>
        <TabPanel id="escena" tab={tab}>
          <Scene vm={vm} catalog={catalog} scenarios={scenarios}/>
        </TabPanel>
      </div>
    </div>
  </main>;
}
