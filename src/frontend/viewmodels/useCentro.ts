import { useEffect, useMemo, useState } from 'react';
import type { Catalog, ScenarioSet } from '../../data/schema';
import type { Inventory, Manifest } from '../../data/psi/inventory';
import type { TableRecord } from '../../data/psi/ingest';
import {
  CENTRO_FILTERS, centroFacets, chartVariables, classifications, comparableGroups, d2Curves, psiStatus, selectRuns,
  selectionSummary, suggestedQuestion, type CentroFilters,
} from '../../data/centro';
import { compareRuns, MAX_COMPARE } from '../../data/explore';
import type { ServerVM } from './useServer';

type RangeKey = 'oxygen' | 'pressure' | 'flow';
const parseRange = (r: [string, string]): [number, number] | null => {
  if (!r[0].trim() && !r[1].trim()) return null;
  const n = (s: string, fallback: number) => s.trim() ? Number(s.replace(',', '.')) : fallback;
  return [n(r[0], -Infinity), n(r[1], Infinity)];
};
const PREFERRED_AXES: [string, string][] = [['flow', 'steadyLength'], ['initialDiameter', 'burnTime'], ['oxygen', 'maxLength']];

/** ViewModel del Centro de inteligencia SI (RF-32 a RF-36): una selección coordina tabla, gráficas, clasificaciones, resumen y 3D. */
export function useCentro(catalog: Catalog, set: ScenarioSet, inventory: Inventory, manifest: Manifest, server: ServerVM) {
  const {facets, fixed} = useMemo(() => centroFacets(catalog, inventory), [catalog, inventory]);
  const [filters, setFilters] = useState<CentroFilters>(CENTRO_FILTERS);
  const [ranges, setRanges] = useState<Record<RangeKey, [string, string]>>({oxygen: ['', ''], pressure: ['', ''], flow: ['', '']});
  const [excluded, setExcluded] = useState<string[]>([]);
  const [axes, setAxes] = useState<[string, string] | null>(null);
  const [scenarioId, setScenarioId] = useState(set.scenarios[0].id);
  const [view3d, setView3d] = useState<'off' | 'una' | 'lado'>('off');
  const [pair3d, setPair3d] = useState<[string, string] | null>(null);

  const effective = useMemo(() => ({...filters, oxygen: parseRange(ranges.oxygen), pressure: parseRange(ranges.pressure), flow: parseRange(ranges.flow)}), [filters, ranges]);
  const filtered = useMemo(() => { try { return selectRuns(catalog, effective); } catch (e) { return e as Error; } }, [catalog, effective]);
  const runs = filtered instanceof Error ? [] : filtered.filter(r => !excluded.includes(r.id));
  const ids = runs.map(r => r.id).join('|');

  const variables = useMemo(() => chartVariables(runs), [ids]);
  const has = (k: string) => variables.some(v => v.key === k);
  const chosenAxes: [string, string] | null = axes && has(axes[0]) && has(axes[1]) && axes[0] !== axes[1] ? axes
    : PREFERRED_AXES.find(([x, y]) => has(x) && has(y)) ?? (variables.length >= 2 ? [variables[0].key, variables[1].key] : null);
  const scenario = set.scenarios.find(s => s.id === scenarioId) ?? set.scenarios[0];

  const derived = useMemo(() => ({
    comparison: runs.length >= 2 && runs.length <= MAX_COMPARE ? compareRuns(catalog, runs.map(r => r.id)) : null,
    d2: d2Curves(runs),
    comparable: runs.length ? comparableGroups(catalog, runs) : null,
    ranking: classifications(catalog, runs, scenario),
    summary: selectionSummary(catalog, runs),
    question: suggestedQuestion(runs),
  }), [ids, scenario, catalog]);

  const psi = useMemo(() => psiStatus(inventory, manifest, filters.program, filters.psiId), [inventory, manifest, filters.program, filters.psiId]);
  // Las tablas ingeridas se leen del servidor solo si el manifiesto dice que existen; nunca se cargan volúmenes crudos.
  const integrated = psi.flatMap(p => p.investigaciones.filter(i => i.activos.some(a => a.tipo === 'tabla-experimental' && a.estado === 'integrado')).map(i => i.psiId));
  const [tables, setTables] = useState<{key: string; tables: TableRecord[]; error: string}>({key: '', tables: [], error: ''});
  const tablesKey = server.online ? integrated.join('|') : '';
  useEffect(() => {
    if (!tablesKey) return;
    let live = true;
    Promise.all(tablesKey.split('|').map(id => server.api.psiTables(id).then(r => r.tablas)))
      .then(t => { if (live) setTables({key: tablesKey, tables: t.flat(), error: ''}); })
      .catch(() => { if (live) setTables({key: tablesKey, tables: [], error: 'No se pudieron leer las tablas ingeridas del servidor.'}); });
    return () => { live = false; };
  }, [tablesKey, server.api]);

  const pair: [string, string] | null = runs.length >= 2
    ? (pair3d && runs.some(r => r.id === pair3d[0]) && runs.some(r => r.id === pair3d[1]) && pair3d[0] !== pair3d[1] ? pair3d : [runs[0].id, runs[1].id]) : null;

  return {
    facets, fixed, filters, ranges, runs, filtered, excluded, variables, axes: chosenAxes, scenario, scenarios: set.scenarios, psi,
    tables: tables.key === tablesKey ? tables : {key: tablesKey, tables: [], error: ''}, integrated, view3d, pair, ...derived,
    setFilter: <K extends keyof CentroFilters>(k: K, v: CentroFilters[K]) => { setFilters(f => ({...f, [k]: v, ...(k === 'program' ? {psiId: ''} : {})})); setExcluded([]); },
    setRange: (k: RangeKey, i: 0 | 1, v: string) => { setRanges(r => ({...r, [k]: (i ? [r[k][0], v] : [v, r[k][1]]) as [string, string]})); setExcluded([]); },
    toggle: (id: string) => setExcluded(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id]),
    clear: () => { setFilters(CENTRO_FILTERS); setRanges({oxygen: ['', ''], pressure: ['', ''], flow: ['', '']}); setExcluded([]); },
    setAxis: (i: 0 | 1, key: string) => setAxes(a => { const cur = a ?? chosenAxes ?? ['', '']; return (i ? [cur[0], key] : [key, cur[1]]) as [string, string]; }),
    setScenarioId, setView3d,
    // Elegir en un lado la corrida del otro intercambia las escenas en lugar de ignorar el cambio.
    setPair: (i: 0 | 1, id: string) => setPair3d(() => {
      const cur = pair ?? ['', ''];
      if (cur[1 - i] === id) return [cur[1], cur[0]];
      return (i ? [cur[0], id] : [id, cur[1]]) as [string, string];
    }),
  };
}
export type CentroVM = ReturnType<typeof useCentro>;
