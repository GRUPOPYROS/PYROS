import { useMemo, useState } from 'react';
import { DEFAULT_WEIGHTS, rankRuns, type RankingVariable, type Weights } from '../../data/ranking';
import type { Catalog, ScenarioSet } from '../../data/schema';
import { editScenarioParam, type ScenarioKey, type ScenarioSnapshot } from './ranking.logic';
import { createSession } from '../../data/sessions';
import { saveSessionRecord } from '../notebook';

/** ViewModel del ranking: escenario elegido (copia editable), pesos y resultado derivado. */
export function useRanking(catalog: Catalog, set: ScenarioSet, snapshot: ScenarioSnapshot | null) {
  const initial = snapshot?.scenario ?? set.scenarios[0];
  const [scenarioId, setScenarioId] = useState(initial.id);
  const [scenario, setScenario] = useState(initial);
  const [weights, setWeights] = useState<Weights>(snapshot?.weights ?? DEFAULT_WEIGHTS);
  const [error, setError] = useState('');
  const ranked = useMemo(() => {
    try { return rankRuns(catalog, scenario, weights); } catch (e) { return e instanceof Error ? e : new Error(String(e)); }
  }, [catalog, scenario, weights]);

  function selectScenario(id: string) {
    const next = set.scenarios.find(s => s.id === id);
    if (next) { setScenarioId(id); setScenario(next); setError(''); }
  }
  function edit(key: ScenarioKey, value: number) {
    try { setScenario(s => editScenarioParam(s, key, value)); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Valor inválido'); }
  }
  const setWeight = (key: RankingVariable, value: number) => setWeights(w => ({...w, [key]: value}));
  const resetScenario = () => selectScenario(scenarioId);
  const resetWeights = () => setWeights(DEFAULT_WEIGHTS);
  const [saved, setSaved] = useState(snapshot ? 'Escenario recuperado del cuaderno.' : '');
  async function saveToNotebook(note: string) {
    try {
      const top = ranked instanceof Error ? [] : ranked.slice(0, 3).map(r => r.runId);
      await saveSessionRecord(createSession(catalog, {kind: 'scenario', title: scenario.name, runIds: top, filters: null, scenario, weights, note, citations: []}));
      setSaved('Escenario, pesos y las tres corridas más similares guardados en el cuaderno (Explorador).');
    } catch (e) { setSaved(e instanceof RangeError ? e.message : 'No se pudo guardar en este navegador.'); }
  }
  return {saved, saveToNotebook, scenarios: set.scenarios, sources: set.sources, scenarioId, scenario, weights, ranked, error, selectScenario, edit, setWeight, resetScenario, resetWeights};
}
