/** RF-43 · Chat de Pyro. Responde en el navegador, sin servidor ni modelo generativo, sobre todos los datos NASA
 * integrados (catálogo de corridas, inventario PSI y tablas ingeridas). Solo informa lo que dicen los datos: valores con
 * unidad, lo que cambió y lo que se observó en una comparación y estadísticas calculadas de las tablas. No reinterpreta,
 * no atribuye causas, no predice ni estima riesgo: ante eso responde «no hay evidencia suficiente» y dice qué faltaría.
 * Reutiliza la base de conocimiento y la recuperación del AI Scientist (funciones puras, sin red). */
import type { Catalog, EvidenceKind, Measurement, Run, ScenarioSet } from '../../data/schema.ts';
import { HABITAT_PROFILES, rankHabitat, type HabitatId } from '../../data/habitat.ts';
import { comparisonInsights, habitatInsights, type Insight } from '../../data/insights.ts';
import { AXIS_LABELS, CHALLENGE_SOURCE_ID, EARTH_APPLICATIONS, EARTH_LIMIT, EARTH_LOCATOR, FUEL_CLASS, safetyMap, type SafetyAxis } from '../../data/safety.ts';
import { FUEL_WORDS, OBJECTIVE_ES, PROGRAM_ES, TRANSLATION_NOTE } from '../../data/psi/resumen-es.ts';
import type { ProgramId } from '../../data/psi/programs.ts';
import type { Inventory } from '../../data/psi/inventory.ts';
import type { TableRecord } from '../../data/psi/ingest.ts';
import { psiUrl } from '../../data/psi/programs.ts';
import { compareRuns, MAX_COMPARE } from '../../data/explore.ts';
import { Knowledge, VARIABLES, type Entity, type Evidence } from '../../server/ai/knowledge.ts';
import { retrieve, scopeCheck } from '../../server/ai/retrieve.ts';
import { normalize } from '../research.ts';

export const ABSTENTION = 'no hay evidencia suficiente';
export interface PyroSource { title: string; locator: string; url: string }
export interface PyroItem { text: string; kind: EvidenceKind | 'LÍMITE'; source: PyroSource | null }
export interface PyroAnswer {
  status: 'respuesta' | 'abstencion' | 'ayuda';
  text: string;
  items: PyroItem[];
  /** Datos o ensayos que harían falta para responder (o que faltan en parte de la respuesta). */
  missing: string[];
  /** Entidades de la respuesta: la siguiente pregunta puede referirse a ellas («¿y su presión?»). */
  entities: string[];
}
export interface PyroContext { pair: [string, string] | null; memory: string[] }
export interface PyroData { knowledge: Knowledge; catalog: Catalog; inventory: Inventory; tables: TableRecord[]; scenarios: ScenarioSet }

export const PYRO_SUGGESTIONS = ['¿Qué datos tienes?', '¿Qué pasó en la comparación?', '¿Qué corrida duró más?', '¿Qué es SAFFIRE?'] as const;
const MAX_QUESTION = 500;

export const pyroData = (catalog: Catalog, inventory: Inventory, tables: TableRecord[], scenarios: ScenarioSet): PyroData =>
  ({knowledge: new Knowledge(catalog, inventory, tables), catalog, inventory, tables, scenarios});

const abstain = (reason: string, missing: string[], entities: string[] = []): PyroAnswer =>
  ({status: 'abstencion', text: `${ABSTENTION}. ${reason}`, items: [], missing, entities});
const fmtNumber = (n: number) => n.toLocaleString('es-EC');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const listJoin = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`;
const reading = (m: Measurement | null | undefined) => !m || m.value === null ? 'no reportado' : [m.value, m.unit].filter(Boolean).join(' ');

function runSource(catalog: Catalog, run: Run, sourceId = run.measurements[0]?.sourceId): PyroSource {
  const s = catalog.sources.find(x => x.id === sourceId) ?? catalog.sources[0];
  return {title: s.title, locator: s.locator, url: s.url};
}
const psiSource = (inventory: Inventory, psiId?: string): PyroSource => ({
  title: psiId ? `NASA PSI ${psiId}` : 'NASA Physical Sciences Informatics (PSI)',
  locator: `Inventario de PYROS, consultado el ${inventory.consulta.fecha}`,
  url: psiId ? psiUrl(psiId) : 'https://psi.nasa.gov/physci/repo/search?data_source=psi&data_type=investigation',
});
const catalogSource = (catalog: Catalog): PyroSource => ({
  title: 'Catálogo de corridas de PYROS (FLEX y Saffire)',
  locator: `esquema ${catalog.schemaVersion}; cada medición cita su documento NASA`,
  url: catalog.sources.find(s => /nasa\.gov/.test(s.url))?.url ?? catalog.sources[0].url,
});

// ——— Panorama y listas ———
function overview({catalog, inventory, tables}: PyroData): PyroAnswer {
  const rows = tables.reduce((s, t) => s + t.filas.length, 0);
  const tableInvs = new Set(tables.map(t => t.psiId)).size;
  return {status: 'respuesta', entities: [], missing: [], text: 'Estos son los datos NASA que tengo integrados:', items: [
    {kind: 'DATO PUBLICADO', source: catalogSource(catalog), text: `${catalog.runs.length} corridas con mediciones publicadas: ${catalog.runs.map(r => r.id).join(', ')}.`},
    {kind: 'DATO PUBLICADO', source: psiSource(inventory), text: `${inventory.programas.length} programas de combustión de la NASA: ${inventory.programas.map(p => p.id).join(', ')}.`},
    {kind: 'DATO PUBLICADO', source: psiSource(inventory), text: `${inventory.investigaciones.length} investigaciones del repositorio PSI, con objetivo, plataforma, fechas, DOI y volumen de datos.`},
    {kind: 'DATO PUBLICADO', source: psiSource(inventory), text: `${tables.length} tablas experimentales de ${tableInvs} investigaciones, con ${fmtNumber(rows)} filas de datos.`},
  ]};
}
function listPrograms({catalog, inventory}: PyroData): PyroAnswer {
  return {status: 'respuesta', entities: [], missing: [], text: `El inventario PSI reúne ${inventory.programas.length} programas:`,
    items: inventory.programas.map(p => {
      const runs = catalog.runs.filter(r => normalize(r.investigationId) === normalize(p.id)).length;
      return {kind: 'DATO PUBLICADO' as const, source: psiSource(inventory, p.investigaciones[0]),
        text: `${p.id} · ${p.nombre}: ${plural(p.investigaciones.length, 'investigación PSI', 'investigaciones PSI')} (${p.investigaciones.join(', ')})${runs ? `; ${plural(runs, 'corrida', 'corridas')} en PYROS` : ''}.`};
    })};
}
function listRuns({catalog}: PyroData): PyroAnswer {
  return {status: 'respuesta', entities: catalog.runs.map(r => r.id), missing: [], text: `El catálogo tiene ${catalog.runs.length} corridas:`,
    items: catalog.runs.map(r => {
      const inv = catalog.investigations.find(i => i.id === r.investigationId);
      return {kind: 'DATO PUBLICADO' as const, source: runSource(catalog, r), text: `${r.id} · ${r.title} (${r.fuel}, ${r.type}${inv ? `, ${inv.platform}` : ''}).`};
    })};
}
function listInvestigations({inventory}: PyroData): PyroAnswer {
  return {status: 'respuesta', entities: [], missing: [], text: `El inventario tiene ${inventory.investigaciones.length} investigaciones PSI:`,
    items: inventory.investigaciones.map(i => ({kind: 'DATO PUBLICADO' as const, source: psiSource(inventory, i.psiId),
      text: `${i.psiId} · ${i.titulo} (${i.programa}${i.plataforma ? `, ${i.plataforma}` : ''}).`}))};
}
function listTables({inventory, tables}: PyroData): PyroAnswer {
  return {status: 'respuesta', entities: [], missing: [], text: `Hay ${tables.length} tablas experimentales ingeridas:`,
    items: tables.map(t => ({kind: 'DATO PUBLICADO' as const, source: {...psiSource(inventory, t.psiId), locator: `${t.archivo} (SHA-256 ${t.procedencia.sha256.slice(0, 12)}…)`},
      text: `${t.psiId} · ${t.archivo.split('/').pop()}: ${fmtNumber(t.filas.length)} filas y ${t.columnas.length} columnas.`}))};
}

// ——— Comparación: qué cambió y qué se observó, sin atribuir causas ———
/** RF-49 · Interpretación sin servidor: la frase, su advertencia y el método, con la etiqueta propia. */
const insightItem = (i: Insight): PyroItem =>
  ({kind: i.kind, source: null, text: `${i.text} Advertencia: ${i.caveat} (Reglas en el navegador, sin modelo; se apoya en ${i.basis.join(', ')}.)`});
const challengeSource = ({scenarios}: PyroData, locator: string): PyroSource | null => {
  const s = scenarios.sources.find(x => x.id === CHALLENGE_SOURCE_ID);
  return s ? {title: s.title, locator: `${locator} · consultada el ${s.accessed}`, url: s.url} : null;
};

function compare(data: PyroData, ids: string[]): PyroAnswer {
  const {catalog} = data;
  const c = compareRuns(catalog, ids);
  const runs = ids.map(id => catalog.runs.find(r => r.id === id)!);
  const src = (cells: (Measurement | null)[]) => {
    const i = cells.findIndex(m => m && m.value !== null);
    return i < 0 ? null : runSource(catalog, runs[i], cells[i]!.sourceId);
  };
  const values = (cells: (Measurement | null)[]) => cells.map((m, i) => `${reading(m)} (${ids[i]})`).join(' / ');
  const cond = c.rows.filter(r => r.role === 'condition');
  const changed = cond.filter(r => r.relation === 'difiere' || r.relation === 'unidades distintas');
  const same = cond.filter(r => r.relation === 'igual');
  const gaps = cond.filter(r => r.relation === 'faltante');
  const items: PyroItem[] = [];
  const meta: [string, (r: Run) => string][] = [['Material', r => r.fuel], ['Tipo de ensayo', r => r.type], ['Campaña', r => r.campaign]];
  for (const [label, get] of meta) if (new Set(runs.map(get)).size > 1)
    items.push({kind: 'DATO PUBLICADO', source: runSource(catalog, runs[0]), text: `Cambió · ${label}: ${runs.map(r => `${get(r)} (${r.id})`).join(' / ')}.`});
  for (const r of changed) items.push({kind: 'DATO PUBLICADO', source: src(r.cells), text: `Cambió · ${r.label}: ${values(r.cells)}.${r.note ? ' ' + r.note : ''}`});
  if (same.length) items.push({kind: 'DATO PUBLICADO', source: src(same[0].cells),
    text: `Condiciones iguales: ${same.map(r => `${r.label.toLocaleLowerCase('es')} ${reading(r.cells[0])}`).join('; ')}.`});
  for (const r of c.rows.filter(x => x.role === 'observation'))
    items.push({kind: 'DATO PUBLICADO', source: src(r.cells), text: `Se observó · ${r.label}: ${values(r.cells)}.`});
  for (const r of gaps) items.push({kind: 'LÍMITE', source: null, text: `Sin dato · ${r.label}: ${r.note}`});
  for (const w of c.warnings) items.push({kind: 'LÍMITE', source: null, text: w});
  items.push(...comparisonInsights(catalog, ids).map(insightItem));
  const observed = c.rows.filter(r => r.role === 'observation').length;
  const head = `Comparación de ${listJoin(ids)}: ${changed.length === 1 ? 'cambió 1 condición' : `cambiaron ${changed.length} condiciones`}, ${plural(same.length, 'quedó igual', 'quedaron iguales')} y hay ${plural(observed, 'observación publicada', 'observaciones publicadas')}.`;
  return {status: 'respuesta', text: head, items, missing: [], entities: [...ids]};
}

// ——— Valores de una magnitud publicada en varias corridas (en orden, o el máximo o el mínimo) ———
const RUN_VARIABLES = ['oxygen', 'pressure', 'initialDiameter', 'flow', 'burnTime', 'extinctionDiameter', 'burnRate', 'sampleWidth', 'sampleLength', 'steadyLength', 'maxLength'];
const termIn = (q: string, t: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${t}($|[^\\p{L}\\p{N}])`, 'u').test(q);
const LOWEST = /\b(menor|minim[oa]|menos|mas cort[oa]|mas baj[oa]|mas pequen[oa])\b/;
const EXTREME = /\b(mas|mayor|menor|maxim[oa]|minim[oa]|menos)\b/;
function values(data: PyroData, q: string, key: string, scope: Run[]): PyroAnswer {
  const {catalog} = data;
  const lowest = LOWEST.test(q);
  // «longitud máxima» nombra la magnitud: solo cuenta como orden si «máximo/mínimo» aparece fuera de ese término.
  const ordered = EXTREME.test(VARIABLES[key].reduce((acc, t) => acc.replace(t, ' '), q));
  const rows = scope.map(run => ({run, m: run.measurements.find(m => m.key === key && m.value !== null) ?? null}));
  const reported = rows.filter((r): r is {run: Run; m: Measurement} => r.m !== null);
  const label = (reported[0]?.m ?? catalog.runs.flatMap(r => r.measurements).find(m => m.key === key))?.label ?? key;
  if (!reported.length) return abstain(`Ninguna corrida reporta ${label.toLocaleLowerCase('es')}.`, [`una medición publicada de ${label.toLocaleLowerCase('es')}`]);
  // Se ordena en la unidad normalizada si todas la tienen; si no, en la original cuando coincide.
  const norm = reported.every(r => r.m.normalized && r.m.normalized.unit === reported[0].m.normalized!.unit);
  const sameUnit = reported.every(r => r.m.unit === reported[0].m.unit);
  if (!norm && !sameUnit) return abstain(`Las corridas reportan ${label.toLocaleLowerCase('es')} en unidades distintas sin conversión registrada.`, ['una conversión de unidades documentada']);
  const val = (m: Measurement) => norm ? m.normalized!.value : Number(m.value);
  const sorted = ordered ? [...reported].sort((a, b) => lowest ? val(a.m) - val(b.m) : val(b.m) - val(a.m)) : reported;
  const top = sorted[0];
  const items: PyroItem[] = sorted.map(r => ({kind: 'DATO PUBLICADO', source: runSource(catalog, r.run, r.m.sourceId), text: `${r.run.id} · ${r.m.label}: ${reading(r.m)}.`}));
  const absent = rows.filter(r => r.m === null).map(r => r.run.id);
  if (absent.length) items.push({kind: 'LÍMITE', source: null, text: `${absent.join(', ')} no reportan ${label.toLocaleLowerCase('es')}.`});
  items.push({kind: 'LÍMITE', source: null, text: 'Son valores publicados de ensayos distintos; no forman un experimento controlado.'});
  const what = label.toLocaleLowerCase('es');
  return {status: 'respuesta', entities: sorted.map(r => r.run.id), missing: [], items,
    text: ordered ? `${lowest ? 'Menor' : 'Mayor'} ${what} entre las ${reported.length} corridas que lo reportan: ${top.run.id} (${reading(top.m)}).`
      : `${label} publicado en las ${reported.length} corridas que lo reportan:`};
}

/** Temas en español → términos en inglés de los títulos, subáreas y objetivos publicados en PSI. Coincidencia literal. */
const TOPICS: [RegExp, string, RegExp][] = [
  [/\bgotas?\b/, 'droplet', /droplet/],
  [/llamas? frias?/, 'cool flame', /cool (diffusion )?flame/],
  [/\bhumo\b|aerosol/, 'smoke', /smoke|aerosol/],
  [/campo electrico|electric/, 'electric', /electric/],
  [/extincion|extingu|supresion/, 'extinguish / suppression', /extingu|suppress|extinction/],
  [/inflamab/, 'flammability', /flammab/],
  [/tejido|algodon|tela/, 'fabric / cotton', /fabric|cotton|textile/],
  [/\bsolidos?\b|material(es)? solido/, 'solid', /\bsolids?\b/],
  [/\bgas(es)?\b|gaseos/, 'gaseous', /gaseous|\bgas\b/],
  [/laminar/, 'laminar', /laminar/],
  [/coflujo|co flujo|co-flujo/, 'coflow', /co-?flow/],
];
function topic({inventory}: PyroData, q: string): PyroAnswer | null {
  const hit = TOPICS.find(([re]) => re.test(q));
  if (!hit) return null;
  const [, en, re] = hit;
  const found = inventory.investigaciones.filter(i => re.test(normalize([i.titulo, i.subarea ?? '', i.objetivoExtracto ?? ''].join(' '))));
  if (!found.length) return abstain(`Ninguna investigación del inventario menciona «${en}» en su título, subárea u objetivo publicado.`, [`una investigación PSI sobre «${en}»`]);
  return {status: 'respuesta', entities: found.map(i => i.psiId), missing: [],
    text: `Investigaciones cuyo título, subárea u objetivo publicado en PSI mencionan «${en}»:`,
    items: found.map(i => ({kind: 'DATO PUBLICADO' as const, source: psiSource(inventory, i.psiId),
      text: `${i.psiId} (${i.programa}) · ${i.titulo}${i.subarea ? ` · subárea «${i.subarea}»` : ''}.`}))};
}

// ——— Objetivos del reto: hábitats (RF-46 y RF-49), controles de seguridad (RF-47) y aplicaciones en la Tierra (RF-48) ———
const HABITAT_Q = /\b(base lunar|luna|lunar|marte|marcian[oa]|rover|rovers|nave|naves|estacion espacial|habitat|habitats)\b/;
const HABITAT_WORDS = new RegExp(HABITAT_Q.source, 'g');
const RESEARCH_Q = /investigac|sirven?\b|respald|relevan|util(es)?\b|estudios?\b|programas?\b|ensayos?\b/;
const SAFETY_Q = /\b(controles|control|equipos?|prevencion|prevenir|deteccion|detectar|detector(es)?|supresion|suprimir|extintor(es)?|extinguir)\b/;
const EARTH_Q = /\b(tierra|terrestres?)\b/;
const APPLICATION_Q = /aplicac|\busos?\b|sirve/;

function habitatAnswer(data: PyroData, q: string): PyroAnswer {
  const id: HabitatId = /luna|lunar|rover/.test(q) ? 'luna' : /marte|marcian/.test(q) ? 'marte' : 'microgravedad';
  const profile = HABITAT_PROFILES.find(p => p.id === id)!;
  const r = rankHabitat(profile, data.inventory, data.tables, data.scenarios);
  const top = r.rows.slice(0, 5);
  return {status: 'respuesta', entities: top.map(x => x.psiId), missing: [],
    text: `Investigaciones PSI más relevantes para ${profile.label.toLocaleLowerCase('es')}, ordenadas por evidencia (RANKING, no es un riesgo):`,
    items: [
      ...top.map((x, i) => ({kind: 'RANKING' as const, source: psiSource(data.inventory, x.psiId),
        text: `${i + 1}. ${x.psiId} (${x.programa}) · ${x.score}/${x.max} puntos · ${x.breakdown.filter(b => b.points > 0).map(b => b.label.toLocaleLowerCase('es')).join('; ') || 'ningún criterio cumplido'}.`})),
      ...habitatInsights(r, data.inventory, data.tables).map(insightItem),
      {kind: 'LÍMITE', source: null, text: `${r.note} El desglose completo está en Análisis SI.`},
    ]};
}

function safetyAnswer(data: PyroData, q: string): PyroAnswer {
  const axis: SafetyAxis | null = /deteccion|detectar|detector|humo|aerosol/.test(q) ? 'deteccion'
    : /supresion|suprimir|extintor|extinguir|apagar/.test(q) ? 'supresion' : /prevencion|prevenir|material|ignicion/.test(q) ? 'prevencion' : null;
  const axes = safetyMap(data.inventory, data.tables).filter(a => !axis || a.axis === axis);
  const items: PyroItem[] = [];
  for (const a of axes) {
    for (const c of a.controls) items.push(c.rows.length
      ? {kind: 'DATO PUBLICADO', source: challengeSource(data, c.locator), text: `${a.label} · ${c.label}: ${c.rows.map(r => `${r.psiId} (${r.programa})`).join(', ')}. ${c.challenge}`}
      : {kind: 'LÍMITE', source: challengeSource(data, c.locator), text: `${a.label} · ${c.label}: el reto no vincula una investigación PSI a este control.`});
    if (a.pyros.length) items.push({kind: 'SUPUESTO', source: psiSource(data.inventory),
      text: `Clasificación de PYROS, sin vínculo del reto · eje ${a.label.toLocaleLowerCase('es')}: ${a.pyros.map(r => `${r.psiId} (${r.programa})`).join(', ')}.`});
  }
  return {status: 'respuesta', entities: axes.flatMap(a => [...a.controls.flatMap(c => c.investigations), ...a.pyros.map(r => r.psiId)]), missing: [],
    text: `Investigación que la página del reto vincula a ${axis ? `los controles de ${AXIS_LABELS[axis].toLocaleLowerCase('es')}` : 'cada control y equipo de seguridad'}:`, items};
}

function earthAnswer(data: PyroData): PyroAnswer {
  const source = challengeSource(data, EARTH_LOCATOR);
  return {status: 'respuesta', entities: [], missing: [], text: 'La página del reto cita tres aplicaciones en la Tierra:',
    items: [...EARTH_APPLICATIONS.map(e => ({kind: 'DATO PUBLICADO' as const, source, text: `${e.label}: ${e.text}`})), {kind: 'LÍMITE', source: null, text: EARTH_LIMIT}]};
}

/** Preguntas por los objetivos del reto. Los riesgos, causas e hipótesis siguen abstenidos con la regla común. */
function challengeAnswer(data: PyroData, q: string): PyroAnswer | null {
  const scope = scopeCheck(q.replace(HABITAT_WORDS, ' '));
  if (EARTH_Q.test(q) && APPLICATION_Q.test(q)) return scope ? abstain(scope.reason, scope.missing) : earthAnswer(data);
  if (SAFETY_Q.test(q) && RESEARCH_Q.test(q)) return scope ? abstain(scope.reason, scope.missing) : safetyAnswer(data, q);
  if (HABITAT_Q.test(q) && RESEARCH_Q.test(q) && !scope) return habitatAnswer(data, q);
  return null;
}

// ——— RF-51 · Explicación en español de un programa o investigación, y filas de sus tablas ———
const DATA_Q = /\b(datos|valores|tabla|tablas|filas|mediciones|resultados)\b/;
const MAX_ROWS = 10;
const year = (d: string | null) => d?.slice(0, 4) ?? null;
const fuelWords = (programa: string) => FUEL_WORDS[FUEL_CLASS[programa as ProgramId]?.clase ?? ''] ?? null;

function explainInvestigation({inventory, tables}: PyroData, psiId: string): string {
  const inv = inventory.investigaciones.find(i => i.psiId === psiId)!;
  const plat = inv.plataforma ?? '';
  const where = /International Space Station/.test(plat) ? 'la Estación Espacial Internacional (ISS)' : /Cygnus/.test(plat) ? 'la nave de carga Cygnus' : plat || 'una plataforma que PSI no indica';
  const [from, to] = [year(inv.inicio), year(inv.fin)];
  const when = from && to ? (from === to ? ` en ${from}` : ` entre ${from} y ${to}`) : from ? ` desde ${from}` : '';
  const fuel = fuelWords(inv.programa);
  const own = tables.filter(t => t.psiId === psiId);
  const rows = own.reduce((n, t) => n + t.filas.length, 0);
  const table = own.length === 1 ? ` PYROS tiene su tabla experimental: ${rows} ensayos con ${own[0].columnas.length} columnas.`
    : own.length > 1 ? ` PYROS tiene ${own.length} tablas experimentales suyas, con ${rows} filas en total.` : ' PYROS no tiene ingerida una tabla experimental suya.';
  const objective = OBJECTIVE_ES[psiId] ? ` Su objetivo (${TRANSLATION_NOTE}): ${OBJECTIVE_ES[psiId]}` : '';
  return `${inv.programa} (${psiId}) es el «${PROGRAM_ES[inv.programa]}», una investigación de la NASA hecha en ${where}${when}.`
    + (fuel ? ` Trabajó con ${fuel}, según la página del reto.` : '') + objective + table;
}

function explainProgram({inventory}: PyroData, id: string): string {
  const p = inventory.programas.find(x => x.id === id)!;
  const fuel = fuelWords(id);
  return `${id} es el «${PROGRAM_ES[id as ProgramId]}» de la NASA y agrupa ${p.investigaciones.length === 1 ? 'una investigación PSI' : `${p.investigaciones.length} investigaciones PSI`}: ${listJoin(p.investigaciones)}.`
    + (fuel ? ` ${p.investigaciones.length === 1 ? 'Trabajó' : 'Todas trabajaron'} con ${fuel}, según la página del reto.` : '')
    + ' Pregunta por una de ellas para ver su objetivo y sus datos.';
}

const unitLike = (u: string | null) => !!u && /^[^\s]{1,8}$/.test(u);
function tableRows({inventory, tables}: PyroData, psiId: string): PyroItem[] {
  const out: PyroItem[] = [];
  const own = tables.filter(t => t.psiId === psiId);
  const total = own.reduce((n, t) => n + t.filas.length, 0);
  for (const t of own) {
    const file = t.archivo.split('/').pop()!;
    const tag = own.length > 1 ? ` («${file}»)` : '';
    const source = {...psiSource(inventory, psiId), locator: `Tabla experimental ${file}, ${t.filas.length} filas de datos`};
    const cell = (j: number, v: unknown) => {
      const c = t.columnas[j];
      if (v === null || v === undefined || v === '') return `${c.name}: no reportado`;
      return unitLike(c.unit) ? `${c.name}: ${v} ${c.unit}` : `${c.name}${c.unit ? ` (${c.unit})` : ''}: ${v}`;
    };
    const show = total <= MAX_ROWS ? t.filas : t.filas.slice(0, 3);
    if (total > MAX_ROWS) out.push({kind: 'DATO PUBLICADO', source,
      text: `Columnas de «${file}» (${psiId}): ${t.columnas.map(c => c.unit ? `${c.name} (${c.unit})` : c.name).join(', ')}. Primeras filas de ${t.filas.length}:`});
    show.forEach((row, i) => out.push({kind: 'DATO PUBLICADO', source, text: `Ensayo ${i + 1} de ${psiId}${tag}: ${row.map((v, j) => cell(j, v)).join('; ')}.`}));
  }
  if (total > MAX_ROWS) out.push({kind: 'LÍMITE', source: null, text: `La tabla completa (${total} filas) se descarga en CSV o JSON desde «Datos PSI».`});
  return out;
}

const GREETING = /^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal|ayuda|ayudame|que puedes hacer|quien eres)\b/;
const COMPARE = /compar|diferenc|que cambio|cambiaron|que paso|que ocurrio|\bversus\b|\bvs\b|frente a/;
const LIST = /\b(que|cuales|cuantos|cuantas|lista|listame|muestrame|hay|tienes|todas|todos)\b/;

/** Responde una pregunta. `ctx.pair` es la pareja del comparador; `ctx.memory`, las entidades de la respuesta anterior. */
export function answerPyro(data: PyroData, question: string, ctx: PyroContext): PyroAnswer {
  const raw = question.trim();
  if (!raw) return abstain('Escribe una pregunta sobre los datos de la NASA.', ['una pregunta']);
  if (raw.length > MAX_QUESTION) return abstain(`Escribe una pregunta de hasta ${MAX_QUESTION} caracteres.`, ['una pregunta más corta']);
  const q = normalize(raw).replace(/[¿?¡!.,;:«»"]/g, ' ').replace(/\s+/g, ' ').trim();
  const {knowledge: k, catalog} = data;
  if (GREETING.test(q) && q.split(' ').length <= 5) return {status: 'ayuda', entities: [], missing: [], items: [],
    text: 'Hola, soy Pyro. Respondo con los datos NASA de PYROS: corridas FLEX y Saffire, los 12 programas y 19 investigaciones PSI y sus tablas experimentales. Solo digo lo que muestran los datos, con su fuente. Prueba con «¿Qué datos tienes?», «¿Qué pasó en la comparación?» o «¿Qué investigaciones sirven para la base lunar?».'};

  const goal = challengeAnswer(data, q);
  if (goal) return goal;

  // Dominio: causas, hipótesis, riesgo, gravedad parcial y magnitudes sin fuente se abstienen (misma regla que AI Scientist).
  const mentioned = retrieve(k, raw, []);
  if (mentioned.outOfScope) return abstain(mentioned.outOfScope.reason, mentioned.outOfScope.missing);
  const named = mentioned.entities;
  const namedRuns = named.filter(e => e.type === 'corrida').map(e => e.id);
  const programRuns = (es: Entity[]) => es.filter(e => e.type === 'programa').flatMap(e => e.related.filter(id => catalog.runs.some(r => r.id === id)));

  // Una magnitud de las corridas sin corrida nombrada: sus valores en todas (o en las del programa nombrado).
  const runKey = RUN_VARIABLES.find(v => VARIABLES[v]?.some(t => termIn(q, t)));
  const onlyPrograms = named.every(e => e.type === 'programa');
  // Sin nada nombrado, una pregunta corta de seguimiento («¿y su presión?») se refiere a la respuesta anterior.
  const acrossRuns = named.length > 0 || EXTREME.test(q) || /\b(todas|todos|cada|corridas|ensayos)\b/.test(q) || !ctx.memory.length;
  if (runKey && onlyPrograms && acrossRuns && !COMPARE.test(q)) {
    const scope = programRuns(named);
    return values(data, q, runKey, scope.length ? catalog.runs.filter(r => scope.includes(r.id)) : catalog.runs);
  }

  if (!named.length) {
    const t = topic(data, q);
    if (t) return t;
    if (/\bprogramas?\b/.test(q) && LIST.test(q)) return listPrograms(data);
    if (/\bcorridas?\b/.test(q) && LIST.test(q) && !/\b(mas|mayor|menor|maxim|minim|menos)/.test(q)) return listRuns(data);
    if (/\binvestigaciones\b/.test(q) && LIST.test(q)) return listInvestigations(data);
    if (/\btablas?\b/.test(q) && LIST.test(q)) return listTables(data);
    if (/que (datos|informacion|sabes|tienes|conoces)|de que (puedo|puedes|sabes)|panorama|resumen general|que hay en pyros/.test(q)) return overview(data);
  }

  if (COMPARE.test(q)) {
    const ids = [...new Set([...namedRuns, ...programRuns(named)])];
    if (ids.length > MAX_COMPARE) return abstain(`Puedo comparar hasta ${MAX_COMPARE} corridas a la vez.`, ['una selección de 2 a 6 corridas']);
    if (ids.length >= 2) return compare(data, ids);
    if (!named.length && ctx.pair && ctx.pair[0] !== ctx.pair[1]) return compare(data, [...ctx.pair]);
    if (!named.length) return abstain('No hay una pareja de corridas para comparar.', ['dos corridas: elígelas en el comparador o nómbralas, por ejemplo «compara FLEX-005 y FLEX-006»']);
  }

  // Consulta descriptiva: evidencias de las entidades nombradas o, si no hay, de la respuesta anterior.
  let r = retrieve(k, raw, ctx.memory);
  if (!r.evidence.length && r.entities.length) r = {...retrieve(k, r.entities.map(e => e.id).join(' '), []), missing: r.missing};
  // Investigaciones: una magnitud se busca también en las columnas de sus tablas (oxígeno → «O2 % by vol»), y una
  // pregunta general («¿qué es…?») añade su objetivo, plataforma y fechas publicados.
  const GENERAL = ['summary', 'objective', 'limitation', 'table'];
  const asked = r.variables.filter(v => !GENERAL.includes(v) && VARIABLES[v]);
  const extra: Evidence[] = [];
  let missing = r.missing;
  for (const inv of r.entities.filter(e => e.type === 'investigacion')) {
    const own = k.byEntity(inv.id);
    for (const v of asked) {
      const cols = own.filter(e => e.id.startsWith('CALC:') && VARIABLES[v].some(t => termIn(e.variable, t)));
      if (cols.length) { extra.push(...cols); missing = missing.filter(m => !m.startsWith(`${inv.id} no tiene dato de «${VARIABLES[v][0]}»`)); }
    }
    if (!asked.length) extra.push(...own.filter(e => ['objective', 'platform', 'dates'].includes(e.variable)));
  }
  const evidence = [...new Map([...r.evidence, ...extra].map(e => [e.id, e])).values()].slice(0, 16);
  if (!evidence.length) return abstain('No encontré datos integrados que respondan a esa pregunta.', missing.length ? missing : ['una corrida, investigación PSI o programa con el dato solicitado']);
  const entities = r.entities.filter(e => e.type !== 'programa' || !r.entities.some(x => x.type !== 'programa')).map(e => e.id);
  const who = r.entities.map(e => e.id).join(', ');
  const invs = r.entities.filter(e => e.type === 'investigacion').map(e => e.id);
  const progs = r.entities.filter(e => e.type === 'programa').map(e => e.id);
  const general = !asked.length && !r.entities.some(e => e.type === 'corrida' && !progs.length);
  // Una pregunta general sobre un programa o investigación abre con una explicación en español (RF-51).
  const intro = !general ? null : invs.length === 1 ? explainInvestigation(data, invs[0])
    : progs.length === 1 && invs.length > 1 ? explainProgram(data, progs[0])
    : invs.length > 1 && invs.length <= 3 ? invs.map(id => explainInvestigation(data, id)).join(' ') : null;
  const rows = general && DATA_Q.test(q) && invs.length <= 2 ? invs.flatMap(id => tableRows(data, id)) : [];
  const head = r.usedMemory ? `Sobre ${who}, según los datos integrados:` : `Esto registran los datos sobre ${who}:`;
  return {status: 'respuesta', entities: entities.length ? entities : r.entities.map(e => e.id), missing,
    text: intro ?? head,
    items: [...rows, ...evidence.map(e => ({text: e.text, kind: e.kind, source: e.source}))]};
}
