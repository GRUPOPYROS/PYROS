/** Explorador y comparador de varias corridas sobre el catálogo v2 (RF-09). Funciones puras. */
import type { Catalog, Measurement, Run } from './schema.ts';

export const MAX_COMPARE = 6;
type Range = [number, number] | null;
export type Axis = 'prevencion' | 'deteccion' | 'supresion';
export interface ExplorerFilters {
  q: string; investigation: string; fuel: string; type: string; axis: '' | Axis;
  oxygen: Range; pressure: Range; flow: Range;
  /** true: una corrida sin dato para un rango activo se conserva (se marca como faltante). */
  includeMissing: boolean;
}
export const EMPTY_EXPLORER_FILTERS: ExplorerFilters = {
  q: '', investigation: '', fuel: '', type: '', axis: '', oxygen: null, pressure: null, flow: null, includeMissing: true,
};

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
export const normalizedOf = (run: Run, key: string) =>
  run.measurements.find(m => m.key === key && m.role === 'condition')?.normalized ?? null;

export function filterRuns(catalog: Catalog, f: ExplorerFilters): Run[] {
  for (const r of [f.oxygen, f.pressure, f.flow]) {
    if (r && (Number.isNaN(r[0]) || Number.isNaN(r[1]) || r[0] > r[1])) throw new RangeError('Rango inválido: usa números y un mínimo menor o igual que el máximo');
  }
  const query = fold(f.q);
  const investigations = new Map(catalog.investigations.map(i => [i.id, i]));
  return catalog.runs.filter(run => {
    const inv = investigations.get(run.investigationId)!;
    if (f.investigation && run.investigationId !== f.investigation) return false;
    if (f.fuel && run.fuel !== f.fuel) return false;
    if (f.type && run.type !== f.type) return false;
    if (f.axis && !inv.fireSafetyAxes.includes(f.axis)) return false;
    if (query && !fold([run.id, run.title, run.campaign, run.fuel, inv.name, inv.platform].join(' ')).includes(query)) return false;
    for (const key of ['oxygen', 'pressure', 'flow'] as const) {
      const range = f[key];
      if (!range) continue;
      const v = normalizedOf(run, key);
      if (!v) { if (!f.includeMissing) return false; continue; }
      if (v.value < range[0] || v.value > range[1]) return false;
    }
    return true;
  });
}

export type ManyRelation = 'igual' | 'difiere' | 'faltante' | 'unidades distintas';
export interface ManyRow {
  key: string; label: string; role: Measurement['role'];
  cells: (Measurement | null)[];
  relation: ManyRelation;
  missing: string[];
  note: string;
}
export interface ManyComparison { runIds: string[]; rows: ManyRow[]; warnings: string[] }

const fmt = (x: number) => String(Number(x.toFixed(6)));

export function compareRuns(catalog: Catalog, runIds: string[]): ManyComparison {
  if (runIds.length < 2 || runIds.length > MAX_COMPARE) throw new RangeError(`Selecciona entre 2 y ${MAX_COMPARE} corridas`);
  if (new Set(runIds).size !== runIds.length) throw new RangeError('Las corridas deben ser distintas');
  const runs = runIds.map(id => {
    const run = catalog.runs.find(r => r.id === id);
    if (!run) throw new RangeError(`Corrida desconocida: ${id}`);
    return run;
  });
  const keys: {key: string; role: Measurement['role']; label: string}[] = [];
  for (const run of runs) for (const m of run.measurements) {
    if (!keys.some(k => k.key === m.key && k.role === m.role)) keys.push({key: m.key, role: m.role, label: m.label});
  }
  const rows = keys.map(({key, role, label}): ManyRow => {
    const cells = runs.map(run => run.measurements.find(m => m.key === key && m.role === role) ?? null);
    const missing = runs.filter((_, i) => cells[i] === null || cells[i]!.value === null).map(r => r.id);
    if (missing.length) return {key, role, label, cells, relation: 'faltante', missing, note: `No reportado en ${missing.join(', ')}.`};
    const present = cells as Measurement[];
    if (present.every(c => c.unit === present[0].unit)) {
      const same = present.every(c => c.value === present[0].value);
      return {key, role, label, cells, missing, relation: same ? 'igual' : 'difiere', note: ''};
    }
    const norm = present.map(c => c.normalized);
    if (norm.every(n => n && n.unit === norm[0]!.unit)) {
      const same = norm.every(n => Math.abs(n!.value - norm[0]!.value) < 1e-9);
      const list = norm.map(n => `${fmt(n!.value)} ${n!.unit}`);
      return {key, role, label, cells, missing, relation: same ? 'igual' : 'difiere',
        note: `Comparado en ${norm[0]!.unit} normalizados: ${list.length === 2 ? list.join(' frente a ') : list.join(', ')}.`};
    }
    return {key, role, label, cells, missing, relation: 'unidades distintas', note: 'Unidades originales distintas y sin conversión registrada.'};
  });
  const distinct = (xs: string[]) => new Set(xs).size > 1;
  const warnings: string[] = [];
  if (distinct(runs.map(r => r.investigationId))) warnings.push('Las corridas pertenecen a investigaciones distintas, con aparatos y métodos propios.');
  if (distinct(runs.map(r => r.type))) warnings.push('Hay tipos de ensayo distintos (' + [...new Set(runs.map(r => r.type))].join(', ') + '): miden fenómenos distintos y solo se contrastan campos de la misma magnitud.');
  const varying = rows.filter(r => r.role === 'condition' && r.relation === 'difiere').map(r => r.label.toLocaleLowerCase('es'));
  if (varying.length > 1 || distinct(runs.map(r => r.fuel)) || distinct(runs.map(r => r.campaign))) {
    warnings.push('Cambian a la vez varias condiciones, materiales o campañas' + (varying.length ? ` (${varying.join(', ')})` : '') + ': el conjunto no es un experimento controlado y no permite atribuir un resultado a una sola variable.');
  }
  return {runIds, rows, warnings};
}
