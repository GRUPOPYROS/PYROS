import { useEffect, useMemo, useState } from 'react';
import { compareRuns, EMPTY_EXPLORER_FILTERS, filterRuns, MAX_COMPARE, type ExplorerFilters } from '../../data/explore';
import type { Catalog } from '../../data/schema';
import { createSession, exportSessions, readStoredSession, type ResearchSession, type SessionInput } from '../../data/sessions';
import { deleteSessionRecord, readSessionRecords, saveSessionRecord } from '../notebook';

type RangeKey = 'oxygen' | 'pressure' | 'flow';
export type RangeText = Record<RangeKey, [string, string]>;
const EMPTY_RANGES: RangeText = {oxygen: ['', ''], pressure: ['', ''], flow: ['', '']};

/** Convierte los campos de texto de rango en el filtro: vacío = sin límite; un extremo vacío toma ±∞. */
export function rangesToFilters(base: ExplorerFilters, text: RangeText): ExplorerFilters {
  const out = {...base};
  for (const key of ['oxygen', 'pressure', 'flow'] as const) {
    const [lo, hi] = text[key].map(s => s.trim().replace(',', '.'));
    out[key] = lo === '' && hi === '' ? null : [lo === '' ? -Infinity : Number(lo), hi === '' ? Infinity : Number(hi)];
  }
  return out;
}

/** ViewModel del explorador (RF-09) y del cuaderno de investigación (RF-13). */
export function useExplorer(catalog: Catalog, initial: Partial<ExplorerFilters> = {}) {
  const [filters, setFilters] = useState<ExplorerFilters>(() => ({...EMPTY_EXPLORER_FILTERS, ...initial}));
  const [ranges, setRanges] = useState<RangeText>(EMPTY_RANGES);
  const [selected, setSelected] = useState<string[]>([]);
  const [sessions, setSessions] = useState<ResearchSession[]>([]);
  const [notice, setNotice] = useState('');

  const effective = useMemo(() => rangesToFilters(filters, ranges), [filters, ranges]);
  const results = useMemo(() => {
    try { return filterRuns(catalog, effective); }
    catch (e) { return e instanceof Error ? e : new Error(String(e)); }
  }, [catalog, effective]);
  const comparison = useMemo(() => {
    if (selected.length < 2) return null;
    try { return compareRuns(catalog, selected); } catch (e) { return e instanceof Error ? e : new Error(String(e)); }
  }, [catalog, selected]);

  useEffect(() => {
    let alive = true;
    readSessionRecords()
      .then(rows => { if (alive) setSessions(rows.map(r => readStoredSession(catalog, r)).filter((s): s is ResearchSession => s !== null).sort((a, b) => b.savedAt - a.savedAt)); })
      .catch(() => { if (alive) setNotice('No se pudo abrir el cuaderno de este navegador.'); });
    return () => { alive = false; };
  }, [catalog]);

  const setFilter = <K extends keyof ExplorerFilters>(key: K, value: ExplorerFilters[K]) => setFilters(f => ({...f, [key]: value}));
  const setRange = (key: RangeKey, side: 0 | 1, value: string) => setRanges(r => ({...r, [key]: side ? [r[key][0], value] : [value, r[key][1]]}));
  const clear = () => { setFilters(EMPTY_EXPLORER_FILTERS); setRanges(EMPTY_RANGES); };
  function toggle(id: string) {
    setSelected(s => s.includes(id) ? s.filter(x => x !== id) : s.length >= MAX_COMPARE ? s : [...s, id]);
  }
  async function save(input: Omit<SessionInput, 'kind' | 'filters' | 'runIds' | 'scenario' | 'weights'>) {
    try {
      const session = createSession(catalog, {...input, kind: 'explorer', filters: effective, runIds: selected, scenario: null, weights: null});
      await saveSessionRecord(session);
      setSessions(s => [session, ...s]);
      setNotice('Sesión guardada en tu cuaderno.');
      return true;
    } catch (e) { setNotice(e instanceof RangeError ? e.message : 'No se pudo guardar la sesión en este navegador.'); return false; }
  }
  function restore(session: ResearchSession) {
    if (session.filters) { setFilters({...session.filters, oxygen: null, pressure: null, flow: null}); }
    const text = (r: [number, number] | null): [string, string] => r ? r.map(v => Number.isFinite(v) ? String(v) : '') as [string, string] : ['', ''];
    setRanges({oxygen: text(session.filters?.oxygen ?? null), pressure: text(session.filters?.pressure ?? null), flow: text(session.filters?.flow ?? null)});
    setSelected(session.runIds);
    setNotice('Sesión recuperada: ' + session.title);
  }
  async function remove(key: string) {
    try { await deleteSessionRecord(key); setSessions(s => s.filter(x => x.key !== key)); }
    catch { setNotice('No se pudo borrar la sesión.'); }
  }
  const exportJson = () => exportSessions(catalog, sessions);
  return {filters, ranges, results, selected, comparison, sessions, notice, setFilter, setRange, clear, toggle, save, restore, remove, exportJson, max: MAX_COMPARE};
}
