/** RF-46 · Relevancia de las investigaciones PSI para los hábitats tripulados del reto (nave, estación, base lunar,
 * rover presurizado y base marciana). Es un RANKING determinista de la evidencia disponible: suma criterios con
 * peso y origen declarados. No estima riesgo ni certifica seguridad. */
import type { TableRecord } from './psi/ingest.ts';
import type { Inventory } from './psi/inventory.ts';
import type { Scenario, ScenarioSet } from './schema.ts';

export type HabitatId = 'microgravedad' | 'luna' | 'marte';
export interface HabitatProfile { id: HabitatId; label: string; scenarioId: string; microgravity: boolean }
/** Cada perfil reutiliza la atmósfera de un escenario versionado (RF-10), con su fuente o su SUPUESTO. */
export const HABITAT_PROFILES: readonly HabitatProfile[] = [
  {id: 'microgravedad', label: 'Nave espacial y estación espacial', scenarioId: 'ISS-CABINA', microgravity: true},
  {id: 'luna', label: 'Base lunar y rover presurizado', scenarioId: 'LUNA-EXPLORACION', microgravity: false},
  {id: 'marte', label: 'Base marciana', scenarioId: 'MARTE-HABITAT', microgravity: false},
];

export type CriterionId = 'subarea' | 'ejes' | 'oxigeno' | 'presion' | 'tabla' | 'gravedad';
export const HABITAT_CRITERIA: readonly {id: CriterionId; label: string; max: number; origin: string}[] = [
  {id: 'subarea', label: 'PSI la clasifica en seguridad contra incendios', max: 2, origin: 'DATO PUBLICADO · subárea de PSI'},
  {id: 'ejes', label: 'Ejes de seguridad (prevención, detección, supresión)', max: 3, origin: 'Clasificación de PYROS en el inventario (1 punto por eje)'},
  {id: 'oxigeno', label: 'O₂ del hábitat dentro del rango ensayado', max: 2, origin: 'DATO PUBLICADO · columnas numéricas de la tabla ingerida'},
  {id: 'presion', label: 'Presión del hábitat dentro del rango ensayado', max: 1, origin: 'DATO PUBLICADO · columnas numéricas de la tabla ingerida'},
  {id: 'tabla', label: 'Tabla experimental ingerida', max: 1, origin: 'Manifiesto de ingesta de PYROS'},
  {id: 'gravedad', label: 'Gravedad del hábitat ensayada', max: 1, origin: 'DATO PUBLICADO · plataforma PSI; página del reto: PSI no tiene datos de gravedad parcial'},
];
const MAX = HABITAT_CRITERIA.reduce((s, c) => s + c.max, 0);
const criterion = (id: CriterionId) => HABITAT_CRITERIA.find(c => c.id === id)!;

type Unit = 'fraccion' | '%' | 'atm' | 'mmHg';
interface ColumnRef { column: string; unit: Unit }
/** Columnas numéricas de O₂ y presión por investigación, revisadas a mano. Las columnas en texto (listas, «~ 21.5») no se interpretan. */
export const ATMOSPHERE_COLUMNS: Record<string, {oxygen?: ColumnRef[]; pressure?: ColumnRef[]}> = {
  'PSI-10': {oxygen: [{column: 'XO2', unit: 'fraccion'}], pressure: [{column: 'pinit', unit: 'atm'}]},
  'PSI-159': {oxygen: [{column: 'XO2', unit: 'fraccion'}, {column: 'XO2 before test', unit: 'fraccion'}]},
  'PSI-25': {oxygen: [{column: 'Calibrated  initial O2 % by vol', unit: '%'}]},
  'PSI-39': {oxygen: [{column: 'Oxygen', unit: 'fraccion'}]},
  'PSI-69': {oxygen: [{column: 'O initial ambient composition', unit: 'fraccion'}], pressure: [{column: 'Ambient pressure', unit: 'mmHg'}]},
};
/** A % o kPa. 1 atm = 101,325 kPa; 1 mmHg = 0,133322 kPa. */
const TO_STD: Record<Unit, number> = {fraccion: 100, '%': 1, atm: 101.325, mmHg: 0.133322};
const round = (x: number) => Math.round(x * 1e6) / 1e6;

export interface Range { min: number; max: number; n: number; columns: string[] }
function rangeOf(tables: TableRecord[], refs: ColumnRef[] | undefined): Range | null {
  const values: number[] = [];
  const columns: string[] = [];
  for (const t of tables) for (const ref of refs ?? []) {
    const j = t.columnas.findIndex(c => c.name === ref.column && c.type === 'number');
    if (j < 0) continue;
    const vs = t.filas.map(r => r[j]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v)).map(v => round(v * TO_STD[ref.unit]));
    if (vs.length) { values.push(...vs); columns.push(`${t.archivo.split('/').at(-1)} · ${ref.column}`); }
  }
  return values.length ? {min: Math.min(...values), max: Math.max(...values), n: values.length, columns} : null;
}

export function atmosphereRanges(tables: TableRecord[]): Map<string, {oxygen: Range | null; pressure: Range | null}> {
  const out = new Map<string, {oxygen: Range | null; pressure: Range | null}>();
  for (const psiId of new Set(tables.map(t => t.psiId))) {
    const own = tables.filter(t => t.psiId === psiId);
    out.set(psiId, {oxygen: rangeOf(own, ATMOSPHERE_COLUMNS[psiId]?.oxygen), pressure: rangeOf(own, ATMOSPHERE_COLUMNS[psiId]?.pressure)});
  }
  return out;
}

export interface BreakdownItem { id: CriterionId; label: string; points: number; max: number; detail: string }
export interface HabitatRow { psiId: string; programa: string; titulo: string; score: number; max: number; breakdown: BreakdownItem[] }
type Param = Scenario['oxygen'];
export interface HabitatRanking {
  profile: HabitatProfile; kind: 'RANKING'; note: string;
  habitat: {oxygen: Param; pressure: Param; gravity: Param};
  rows: HabitatRow[];
}

const fmt = (x: number) => x.toLocaleString('es-EC', {maximumFractionDigits: 2});
const param = (p: Param) => `${fmt(p.value)} ${p.unit}${p.assumption ? ' (SUPUESTO)' : ''}`;
function within(range: Range | null, value: Param, unit: string, hasTable: boolean, c: ReturnType<typeof criterion>): BreakdownItem {
  if (!range) return {id: c.id, label: c.label, points: 0, max: c.max,
    detail: hasTable ? 'no reportado: la tabla no publica este valor como número' : 'no reportado: sin tabla experimental ingerida'};
  const inside = value.value >= range.min && value.value <= range.max;
  return {id: c.id, label: c.label, points: inside ? c.max : 0, max: c.max,
    detail: `Ensayado de ${fmt(range.min)} a ${fmt(range.max)} ${unit} (n = ${range.n}; ${range.columns.join('; ')}). El hábitat usa ${param(value)}: ${inside ? 'queda dentro' : 'queda fuera'}.`};
}

export function rankHabitat(profile: HabitatProfile, inventory: Inventory, tables: TableRecord[], scenarios: ScenarioSet): HabitatRanking {
  const sc = scenarios.scenarios.find(s => s.id === profile.scenarioId);
  if (!sc) throw new Error(`Escenario inexistente para el hábitat ${profile.id}: ${profile.scenarioId}`);
  const ranges = atmosphereRanges(tables);
  const rows = inventory.investigaciones.map((inv): HabitatRow => {
    const hasTable = tables.some(t => t.psiId === inv.psiId);
    const r = ranges.get(inv.psiId) ?? {oxygen: null, pressure: null};
    const fire = /fire safety|spacecraft fire/i.test(inv.subarea ?? '');
    const sub = criterion('subarea'), ejes = criterion('ejes'), tabla = criterion('tabla'), grav = criterion('gravedad');
    const breakdown: BreakdownItem[] = [
      {id: 'subarea', label: sub.label, points: fire ? sub.max : 0, max: sub.max, detail: inv.subarea ? `Subárea PSI: «${inv.subarea}».` : 'Subárea no reportada en PSI.'},
      {id: 'ejes', label: ejes.label, points: Math.min(ejes.max, inv.ejesSeguridadPyros.length), max: ejes.max,
        detail: inv.ejesSeguridadPyros.length ? `Ejes: ${inv.ejesSeguridadPyros.join(', ')}.` : 'Sin eje de seguridad asignado.'},
      within(r.oxygen, sc.oxygen, '%', hasTable, criterion('oxigeno')),
      within(r.pressure, sc.pressure, 'kPa', hasTable, criterion('presion')),
      {id: 'tabla', label: tabla.label, points: hasTable ? tabla.max : 0, max: tabla.max, detail: hasTable ? 'Hay tabla ingerida y descargable.' : 'Sin tabla ingerida.'},
      profile.microgravity
        ? {id: 'gravedad', label: grav.label, points: grav.max, max: grav.max, detail: `Ensayada en microgravedad (${inv.plataforma ?? 'plataforma no reportada'}).`}
        : {id: 'gravedad', label: grav.label, points: 0, max: grav.max, detail: `Sin datos de gravedad parcial en PSI (${fmt(sc.gravity.value)} ${sc.gravity.unit}). Los resultados en microgravedad y en 1 g solo acotan lo que ocurriría.`},
    ];
    return {psiId: inv.psiId, programa: inv.programa, titulo: inv.titulo, score: breakdown.reduce((s, b) => s + b.points, 0), max: MAX, breakdown};
  });
  const num = (id: string) => Number(id.slice(4));
  rows.sort((a, b) => b.score - a.score || num(a.psiId) - num(b.psiId));
  return {profile, kind: 'RANKING', habitat: {oxygen: sc.oxygen, pressure: sc.pressure, gravity: sc.gravity}, rows,
    note: 'Ordena la evidencia disponible por su relación con el hábitat. No es un riesgo ni una garantía de seguridad: una investigación sin tabla o sin O₂ numérico puede ser relevante y aún no estar ingerida.'};
}
