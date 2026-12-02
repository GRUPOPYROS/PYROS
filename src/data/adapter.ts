/** Adaptador del catálogo v2 a la forma que usa el comparador (Experiment). Así el comparador lee una sola
 * fuente de verdad (catalog.v2.json); test/frontend/adapter.test.ts prueba que el resultado es idéntico al v1. */
import type { Citation, Experiment, Reading } from '../frontend/research.ts';
import type { Catalog, Run } from './schema.ts';

export function runAsExperiment(catalog: Catalog, run: Run): Experiment {
  const investigation = catalog.investigations.find(i => i.id === run.investigationId);
  if (!investigation) throw new Error(`Investigación inexistente: ${run.investigationId}`);
  const reading = (role: 'condition' | 'observation'): Reading[] => run.measurements.filter(m => m.role === role)
    .map(m => ({key: m.key, label: m.label, value: m.value, unit: m.unit, sourceId: m.sourceId}));
  const ids = [...new Set(run.measurements.map(m => m.sourceId))];
  const sources: Citation[] = ids.map(id => {
    const s = catalog.sources.find(x => x.id === id);
    if (!s) throw new Error(`Fuente inexistente: ${id}`);
    return {id: s.id, title: s.title, locator: s.locator, url: s.url, ...(s.localUrl ? {localUrl: s.localUrl} : {}), excerpt: s.excerpt};
  });
  return {
    id: run.id, title: run.title, program: run.campaign, fuel: run.fuel, platform: investigation.platform, type: run.type,
    summary: run.summary, limitation: run.limitation, conditions: reading('condition'), observations: reading('observation'), sources,
  };
}

export const runsAsExperiments = (catalog: Catalog): Experiment[] => catalog.runs.map(run => runAsExperiment(catalog, run));
