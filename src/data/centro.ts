/** Centro de inteligencia SI (RF-32 a RF-35). Funciones puras sobre el catálogo v2, el inventario PSI y las tablas
 * ingeridas. Reutiliza el explorador (filtros y comparación), el ranking de similitud, la cobertura PSI, la ley d² del
 * laboratorio 3D y el riesgo de RF-22; no imputa valores ni crea series. */
import type { Catalog, EvidenceKind, Measurement, Run, Scenario } from './schema.ts';
import { EMPTY_EXPLORER_FILTERS, filterRuns } from './explore.ts';
import { DEFAULT_WEIGHTS, DISCLAIMER, rankRuns, type RankedRun, type Weights } from './ranking.ts';
import { coverage, PROGRAM_IDS, type Inventory, type Manifest, type ProgramCoverage, type ProgramId } from './psi/inventory.ts';
import type { TableRecord } from './psi/ingest.ts';
import { tableColumn } from '../science/stats.ts';
import { dropletBurn } from '../sim-engine/lab3d.logic.ts';
import { estimateRisk } from '../server/ai/risk.ts';

type Range = [number, number] | null;
export interface CentroFilters { program: '' | ProgramId; psiId: string; fuel: string; type: string; oxygen: Range; pressure: Range; flow: Range }
export const CENTRO_FILTERS: CentroFilters = {program: '', psiId: '', fuel: '', type: '', oxygen: null, pressure: null, flow: null};

const RANGE_KEYS = ['oxygen', 'pressure', 'flow'] as const;
type RangeKey = typeof RANGE_KEYS[number];
const RANGE_LABELS: Record<RangeKey, string> = {oxygen: 'Oxígeno', pressure: 'Presión', flow: 'Flujo de aire'};

export const psiUrl = (psiId: string) => `https://psi.nasa.gov/physci/repo/data/investigations/${psiId}`;
const num = (m: Measurement | undefined) => m && m.value !== null && Number.isFinite(Number(m.value)) ? Number(m.value) : null;
const measurement = (run: Run, key: string) => run.measurements.find(m => m.key === key);
const normalized = (run: Run, key: string) => run.measurements.find(m => m.key === key && m.role === 'condition')?.normalized ?? null;
const unique = <T>(xs: T[]) => [...new Set(xs)];
const fmt = (x: number, digits = 3) => Number(x.toPrecision(digits)).toLocaleString('es-EC', {maximumFractionDigits: 3});

/** Programa PSI de una corrida, a partir del programa de su investigación en el catálogo («Saffire» → SAFFIRE). */
export function programOf(catalog: Catalog, run: Run): ProgramId | null {
  const program = catalog.investigations.find(i => i.id === run.investigationId)?.program.toUpperCase();
  return (PROGRAM_IDS as readonly string[]).includes(program ?? '') ? program as ProgramId : null;
}

export interface FacetOption { value: string; label: string; runs: number }
export type Facet =
  | {key: 'program' | 'psiId' | 'fuel' | 'type'; label: string; options: FacetOption[]; scope: string}
  | {key: RangeKey; label: string; unit: string; range: [number, number]; missing: number; scope: string};

/** Facetas con datos detrás: una lista aparece con 2 valores o más; un rango, con 2 valores normalizados distintos. */
export function centroFacets(catalog: Catalog, inventory: Inventory): {facets: Facet[]; fixed: {label: string; value: string; note: string}[]} {
  const count = (pred: (r: Run) => boolean) => catalog.runs.filter(pred).length;
  const list = (key: 'fuel' | 'type', label: string): Facet => ({key, label, scope: 'corridas',
    options: unique(catalog.runs.map(r => r[key])).sort((a, b) => a.localeCompare(b, 'es')).map(v => ({value: v, label: v, runs: count(r => r[key] === v)}))});
  const candidates: Facet[] = [
    {key: 'program', label: 'Programa', scope: 'corridas y datos PSI',
      options: inventory.programas.map(p => ({value: p.id, label: `${p.id} · ${p.nombre}`, runs: count(r => programOf(catalog, r) === p.id)}))},
    {key: 'psiId', label: 'Investigación PSI', scope: 'datos PSI',
      options: inventory.investigaciones.map(i => ({value: i.psiId, label: `${i.psiId} · ${i.programa}`, runs: 0}))},
    list('fuel', 'Combustible o material'),
    list('type', 'Tipo de ensayo'),
    ...RANGE_KEYS.map((key): Facet => {
      const values = catalog.runs.map(r => normalized(r, key)).filter(v => v !== null);
      const nums = values.map(v => v.value);
      return {key, label: RANGE_LABELS[key], scope: 'corridas', unit: values[0]?.unit ?? '', range: [Math.min(...nums), Math.max(...nums)], missing: catalog.runs.length - values.length};
    }),
  ];
  const facets = candidates.filter(f => 'options' in f ? f.options.length >= 2 : f.range[0] < f.range[1]);
  const platforms = unique(catalog.investigations.map(i => i.platform ?? 'plataforma no reportada'));
  return {facets, fixed: [{label: 'Entorno', value: `Microgravedad orbital (${platforms.join('; ')})`,
    note: 'Todas las corridas del catálogo son orbitales: no se puede filtrar por gravedad. Luna y Marte solo existen como escenarios exploratorios.'}]};
}

/** Corridas que cumplen los filtros. Reutiliza el filtro del explorador; un programa sin corridas devuelve [] (sus datos PSI siguen visibles). */
export function selectRuns(catalog: Catalog, f: CentroFilters): Run[] {
  const investigations = f.program ? catalog.investigations.filter(i => i.program.toUpperCase() === f.program).map(i => i.id) : [''];
  if (!investigations.length) return [];
  return investigations.flatMap(investigation => filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, investigation, fuel: f.fuel, type: f.type, oxygen: f.oxygen, pressure: f.pressure, flow: f.flow}));
}

export type PsiProgramStatus = Omit<ProgramCoverage, 'investigaciones'> & {investigaciones: (ProgramCoverage['investigaciones'][number] & {url: string})[]};
/** Estado de cobertura PSI (RF-17) del programa elegido o de los 12, con el enlace a cada investigación. */
export function psiStatus(inventory: Inventory, manifest: Manifest, program: string, psiId = ''): PsiProgramStatus[] {
  return coverage(inventory, manifest)
    .filter(p => (!program || p.programa === program) && (!psiId || p.investigaciones.some(i => i.psiId === psiId)))
    .map(p => ({...p, investigaciones: p.investigaciones.filter(i => !psiId || i.psiId === psiId).map(i => ({...i, url: psiUrl(i.psiId)}))}));
}

export interface ChartVariable { key: string; label: string; unit: string; role: Measurement['role']; n: number; note: string }
/** Valores de una variable en la selección, en su unidad original o, si difiere, en la unidad normalizada registrada. */
function axis(runs: Run[], key: string): {variable: ChartVariable; values: Map<string, number>} | null {
  const present = runs.map(r => ({r, m: measurement(r, key)})).filter((x): x is {r: Run; m: Measurement} => num(x.m) !== null);
  if (!present.length) return null;
  const first = present[0].m;
  const sameUnit = present.every(x => x.m.unit === first.unit);
  const norm = present.every(x => x.m.normalized && x.m.normalized.unit === first.normalized?.unit);
  if (!sameUnit && !norm) return null;
  const values = new Map(present.map(x => [x.r.id, sameUnit ? num(x.m)! : x.m.normalized!.value]));
  const unit = sameUnit ? first.unit ?? '' : first.normalized!.unit;
  return {values, variable: {key, label: first.label, unit, role: first.role, n: values.size,
    note: sameUnit ? 'Unidad original publicada.' : `Unidades originales distintas: comparadas en ${unit} normalizados con la conversión registrada.`}};
}

/** Variables numéricas que al menos dos corridas de la selección reportan en una unidad común. */
export function chartVariables(runs: Run[]): ChartVariable[] {
  const keys = unique(runs.flatMap(r => r.measurements.map(m => m.key)));
  return keys.map(k => axis(runs, k)?.variable).filter((v): v is ChartVariable => !!v && v.n >= 2);
}

export interface Scatter {
  x: ChartVariable; y: ChartVariable; n: number; kind: 'DATO PUBLICADO';
  points: {runId: string; x: number; y: number; sources: string[]}[];
  missing: {runId: string; reason: string}[];
}
export function scatter(runs: Run[], xKey: string, yKey: string): Scatter {
  const x = axis(runs, xKey), y = axis(runs, yKey);
  if (!x || !y) throw new RangeError('La selección no reporta esas variables en una unidad común.');
  const points: Scatter['points'] = [], missing: Scatter['missing'] = [];
  for (const r of runs) {
    const vx = x.values.get(r.id), vy = y.values.get(r.id);
    if (vx === undefined || vy === undefined) {
      missing.push({runId: r.id, reason: [vx === undefined && `${x.variable.label} no reportado`, vy === undefined && `${y.variable.label} no reportado`].filter(Boolean).join('; ')});
      continue;
    }
    points.push({runId: r.id, x: vx, y: vy, sources: unique([measurement(r, xKey)!.sourceId, measurement(r, yKey)!.sourceId])});
  }
  return {x: x.variable, y: y.variable, n: points.length, points, missing, kind: 'DATO PUBLICADO'};
}

export interface D2Curve {
  runId: string; kind: 'RESULTADO DEL MODELO'; formula: string; duration: number;
  points: {t: number; d2: number}[];
  published: {d0: number; k: number; extinctionDiameter: number; burnTime: number | null; sources: string[]};
  difference: {seconds: number; relative: number} | null;
}
/** Ley d² de cada gota de la selección con D₀, K y diámetro de extinción publicados (misma función que la escena 3D). */
export function d2Curves(runs: Run[], steps = 24): D2Curve[] {
  return runs.flatMap(run => {
    const burn = dropletBurn(run, 0);
    if (!burn) return [];
    const d0 = num(measurement(run, 'initialDiameter'))!, k = num(measurement(run, 'burnRate'))!, dExt = num(measurement(run, 'extinctionDiameter'))!;
    const points = Array.from({length: steps + 1}, (_, i) => {
      const t = burn.duration * i / steps;
      const d = i === steps ? dExt : dropletBurn(run, t)!.diameter;
      return {t, d2: d ** 2};
    });
    const bt = burn.publishedBurnTime;
    return [{runId: run.id, kind: 'RESULTADO DEL MODELO', points, duration: burn.duration,
      formula: 'd² = d₀² − K·t; duración calculada = (d₀² − d_ext²) / K, con d₀, K y d_ext publicados.',
      published: {d0, k, extinctionDiameter: dExt, burnTime: bt, sources: unique(['initialDiameter', 'burnRate', 'extinctionDiameter', 'burnTime'].map(key => measurement(run, key)?.sourceId).filter((s): s is string => !!s))},
      difference: bt ? {seconds: burn.duration - bt, relative: (burn.duration - bt) / bt} : null}];
  });
}

export interface PsiSeries {
  psiId: string; x: {name: string; unit: string | null}; y: {name: string; unit: string | null}; n: number;
  points: {row: number; x: number; y: number}[]; missingRows: number[];
  source: {archivo: string; sha256: string; licencia: string | null}; kind: 'DATO PUBLICADO';
}
/** Dos columnas numéricas de una tabla PSI ingerida. Filas con un valor ausente se listan, no se imputan. Filas: 1 = primera fila de datos. */
export function psiSeries(table: Pick<TableRecord, 'psiId' | 'archivo' | 'columnas' | 'filas' | 'procedencia'>, xName: string, yName: string): PsiSeries {
  const t = {columns: table.columnas, rows: table.filas};
  const x = tableColumn(t, xName), y = tableColumn(t, yName);
  const points: PsiSeries['points'] = [], missingRows: number[] = [];
  x.values.forEach((vx, i) => { const vy = y.values[i]; if (vx === null || vy === null) missingRows.push(i + 1); else points.push({row: i + 1, x: vx, y: vy}); });
  return {psiId: table.psiId, x: {name: x.name, unit: x.unit}, y: {name: y.name, unit: y.unit}, n: points.length, points, missingRows,
    source: {archivo: table.archivo, sha256: table.procedencia.sha256, licencia: table.procedencia.licencia}, kind: 'DATO PUBLICADO'};
}

/** Columnas de una tabla PSI ingerida que se pueden graficar. Se excluyen los contadores («#»); el eje X prefiere la
 * fracción de oxígeno y el Y la última columna numérica. Las columnas con unidad pero de texto (la fuente mezcla números con
 * «�» o «~») se listan como no graficables: PYROS no las convierte. */
export function psiChartColumns(table: Pick<TableRecord, 'columnas'>) {
  const numeric = table.columnas.filter(c => c.type === 'number' && !c.name.includes('#'));
  const x = numeric.find(c => /^O\b|oxygen|ox[ií]geno|O₂/i.test(c.name))?.name ?? numeric[0]?.name ?? '';
  const y = [...numeric].reverse().find(c => c.name !== x)?.name ?? '';
  return {numeric, x, y, unplottable: table.columnas.filter(c => c.type === 'text' && c.unit)};
}

/** Tolerancias para declarar dos ensayos comparables. SUPUESTO educativo de PYROS, documentado aquí y en pantalla. */
export const TOLERANCES = {oxygen: 1, pressure: 5, flow: 0.05} as const;
export const COMPARABILITY_CRITERIA = [
  'Mismo tipo de ensayo (gota o sólido).',
  'Mismo combustible o material.',
  `|ΔO₂| ≤ ${TOLERANCES.oxygen} punto porcentual.`,
  `|Δpresión| ≤ ${TOLERANCES.pressure} kPa (normalizada).`,
  `|Δflujo| ≤ ${TOLERANCES.flow} m/s (normalizado).`,
  'Misma geometría de muestra (ancho y largo) cuando se publica.',
  'Una condición sin dato en ambos ensayos no se compara y se avisa; sin dato en uno solo, no son comparables.',
  'Las tolerancias son un SUPUESTO educativo de PYROS, no un criterio publicado por NASA.',
];
const GEOMETRY = ['sampleWidth', 'sampleLength'];

function incompatibility(a: Run, b: Run, notes: Set<string>): string | null {
  if (a.type !== b.type) return `Tipo de ensayo distinto (${a.type} frente a ${b.type}).`;
  if (a.fuel !== b.fuel) return `Material distinto (${a.fuel} frente a ${b.fuel}).`;
  for (const key of RANGE_KEYS) {
    const va = normalized(a, key), vb = normalized(b, key);
    if (!va && !vb) { notes.add(`${RANGE_LABELS[key]}: no reportado en ninguno de los ensayos; no se compara.`); continue; }
    if (!va || !vb) return `${RANGE_LABELS[key]} solo reportado en ${va ? a.id : b.id}.`;
    if (Math.abs(va.value - vb.value) > TOLERANCES[key] + 1e-9) return `${RANGE_LABELS[key]} fuera de tolerancia: ${fmt(va.value)} frente a ${fmt(vb.value)} ${va.unit}.`;
  }
  for (const key of GEOMETRY) {
    const va = num(measurement(a, key)), vb = num(measurement(b, key));
    if (va !== null && vb !== null && va !== vb) return `Geometría de muestra distinta (${measurement(a, key)!.label.toLocaleLowerCase('es')}: ${va} frente a ${vb} ${measurement(a, key)!.unit}).`;
  }
  return null;
}

export interface ComparableGroup { runIds: string[]; notes: string[]; differs: string[] }
/** Agrupa la selección en ensayos comparables según criterios explícitos; lo que no encaja queda aparte con su motivo. */
export function comparableGroups(catalog: Catalog, runs: Run[]): {criteria: string[]; groups: ComparableGroup[]; singles: {runId: string; reason: string}[]} {
  const groups: {runs: Run[]; notes: Set<string>}[] = [];
  for (const run of runs) {
    const target = groups.find(g => { const n = new Set<string>(); const ok = g.runs.every(m => !incompatibility(m, run, n)); if (ok) n.forEach(x => g.notes.add(x)); return ok; });
    if (target) target.runs.push(run); else groups.push({runs: [run], notes: new Set()});
  }
  const out: ComparableGroup[] = groups.filter(g => g.runs.length > 1).map(g => ({
    runIds: g.runs.map(r => r.id), notes: [...g.notes],
    differs: unique(g.runs.flatMap(r => r.measurements.filter(m => m.role === 'condition').map(m => m.key)))
      .filter(key => !(RANGE_KEYS as readonly string[]).includes(key))
      .filter(key => new Set(g.runs.map(r => measurement(r, key)?.value ?? null)).size > 1)
      .map(key => `${g.runs.find(r => measurement(r, key))!.measurements.find(m => m.key === key)!.label}: ${g.runs.map(r => `${r.id} ${measurement(r, key)?.value ?? 'no reportado'} ${measurement(r, key)?.unit ?? ''}`.trim()).join(', ')}.`),
  }));
  const singles = groups.filter(g => g.runs.length === 1).map(g => {
    const run = g.runs[0];
    const others = runs.filter(r => r.id !== run.id).sort((a, b) => Number(b.type === run.type) - Number(a.type === run.type));
    return {runId: run.id, reason: others.length ? incompatibility(run, others[0], new Set()) ?? 'Sin pareja comparable en la selección.' : 'Única corrida de la selección.'};
  });
  void catalog;
  return {criteria: COMPARABILITY_CRITERIA, groups: out, singles};
}

export interface EvidenceCoverage {
  runId: string; score: number; reported: number; known: number; uncertainty: number; sources: string[];
  breakdown: {key: string; label: string; status: 'reportado' | 'no reportado'; sourceId: string}[];
}
export const COVERAGE_CRITERION = 'Cobertura = campos reportados ÷ campos que el catálogo define para la corrida (peso 1 cada uno). Se muestran aparte las fuentes distintas y cuántos valores publican incertidumbre. Mide qué evidencia hay, no su similitud con un escenario ni un riesgo.';
export function evidenceCoverage(catalog: Catalog, runs: Run[]): EvidenceCoverage[] {
  void catalog;
  return runs.map(r => {
    const breakdown = r.measurements.map(m => ({key: m.key, label: m.label, status: m.value === null ? 'no reportado' as const : 'reportado' as const, sourceId: m.sourceId}));
    const reported = breakdown.filter(b => b.status === 'reportado').length;
    return {runId: r.id, reported, known: breakdown.length, score: breakdown.length ? reported / breakdown.length : 0,
      uncertainty: r.measurements.filter(m => m.uncertainty !== null).length, sources: unique(r.measurements.map(m => m.sourceId)), breakdown};
  }).sort((a, b) => b.score - a.score || a.runId.localeCompare(b.runId));
}

export type Classification =
  | {id: 'similitud'; title: string; kind: EvidenceKind; criterion: string; weights: Weights; rows: RankedRun[]}
  | {id: 'cobertura'; title: string; kind: EvidenceKind; criterion: string; rows: EvidenceCoverage[]}
  | {id: 'riesgo'; title: string; available: false; reason: string; missing: string[]};
/** Tres clasificaciones independientes de la misma selección (RF-34). */
export function classifications(catalog: Catalog, runs: Run[], scenario: Scenario, weights: Weights = DEFAULT_WEIGHTS):
  [Extract<Classification, {id: 'similitud'}>, Extract<Classification, {id: 'cobertura'}>, Extract<Classification, {id: 'riesgo'}>] {
  const risk = estimateRisk(scenario);
  return [
    {id: 'similitud', title: `Similitud de condiciones con «${scenario.name}»`, kind: 'RANKING', criterion: DISCLAIMER, weights,
      rows: runs.length ? rankRuns({...catalog, runs}, scenario, weights) : []},
    {id: 'cobertura', title: 'Cobertura y calidad de la evidencia', kind: 'RANKING', criterion: COVERAGE_CRITERION, rows: evidenceCoverage(catalog, runs)},
    {id: 'riesgo', title: 'Riesgo', available: false, reason: risk.reason, missing: risk.missing},
  ];
}

export type Ref = {type: 'fuente'; id: string; label: string; url: string} | {type: 'calculo'; id: string; detail: string};
export interface Statement { text: string; kind: EvidenceKind | 'LÍMITE'; refs: Ref[] }
/** Resumen determinista de la selección: cada cifra enlaza a su fuente publicada o a su cálculo reproducible. */
export function selectionSummary(catalog: Catalog, runs: Run[]): Statement[] {
  if (!runs.length) return [];
  const source = (id: string): Ref => { const s = catalog.sources.find(x => x.id === id)!; return {type: 'fuente', id, label: s.title, url: s.url}; };
  const out: Statement[] = [];
  for (const key of RANGE_KEYS) {
    const present = runs.filter(r => normalized(r, key));
    if (!present.length) continue;
    const vals = present.map(r => normalized(r, key)!.value), unit = normalized(present[0], key)!.unit;
    const absent = runs.filter(r => !normalized(r, key)).map(r => r.id);
    const [lo, hi] = [Math.min(...vals), Math.max(...vals)];
    out.push({kind: 'DATO PUBLICADO', refs: unique(present.map(r => measurement(r, key)!.sourceId)).map(source),
      text: `${RANGE_LABELS[key]} publicado: ${lo === hi ? fmt(lo, 6) : `${fmt(lo, 6)}–${fmt(hi, 6)}`} ${unit} (n = ${present.length}${present.some(r => measurement(r, key)!.unit !== unit) ? ', normalizado' : ''})${absent.length ? `; no reportado en ${absent.join(', ')}` : ''}.`});
  }
  const observations = unique(runs.flatMap(r => r.measurements.filter(m => m.role === 'observation' && m.value !== null).map(m => m.key)));
  for (const key of observations) {
    const present = runs.filter(r => num(measurement(r, key)) !== null);
    const m0 = measurement(present[0], key)!;
    out.push({kind: 'DATO PUBLICADO', refs: unique(present.map(r => measurement(r, key)!.sourceId)).map(source),
      text: `${m0.label}: ${present.map(r => `${r.id} ${measurement(r, key)!.value} ${measurement(r, key)!.unit ?? ''}`.trim()).join('; ')}.`});
  }
  for (const c of d2Curves(runs)) {
    out.push({kind: 'RESULTADO DEL MODELO', refs: [{type: 'calculo', id: `d2-${c.runId}`, detail: `${c.formula} d₀ = ${c.published.d0} mm, K = ${c.published.k} mm²/s, d_ext = ${c.published.extinctionDiameter} mm.`}, ...c.published.sources.map(source)],
      text: `Ley d² con K publicado: ${c.runId} se extinguiría a los ${fmt(c.duration)} s` + (c.difference ? ` frente a ${c.published.burnTime} s publicados (${c.difference.seconds >= 0 ? '+' : '−'}${fmt(Math.abs(c.difference.relative * 100), 2)} %).` : '; el tiempo de combustión no está publicado.')});
  }
  const groups = comparableGroups(catalog, runs);
  for (const g of groups.groups) out.push({kind: 'RESULTADO DEL MODELO', refs: [{type: 'calculo', id: 'comparables', detail: COMPARABILITY_CRITERIA.join(' ')}],
    text: `Comparables según los criterios declarados: ${g.runIds.join(', ')}.${g.differs.length ? ` Cambia: ${g.differs.join(' ')}` : ''}`});
  const uncertain = runs.reduce((s, r) => s + r.measurements.filter(m => m.uncertainty !== null).length, 0);
  out.push({kind: 'LÍMITE', refs: [{type: 'calculo', id: 'limite', detail: `Conteo de la selección: ${runs.length} ensayo(s) y ${uncertain} valor(es) con incertidumbre publicada.`}],
    text: `${runs.length} ensayo(s) individual(es) sin réplicas${uncertain ? '' : ' ni incertidumbre publicada'}: la selección no permite atribuir un resultado a una sola variable, generalizar a otro material o gravedad, ni estimar un riesgo.`});
  return out;
}

/** Pregunta para AI Scientist que nombra la selección; con muchas corridas se limita a las tres primeras. */
export function suggestedQuestion(runs: Run[]): string | null {
  if (!runs.length) return null;
  const ids = runs.slice(0, 3).map(r => r.id);
  return `¿Qué condiciones y observaciones publicadas tienen ${ids.length > 1 ? `${ids.slice(0, -1).join(', ')} y ${ids.at(-1)}` : ids[0]}?`;
}
