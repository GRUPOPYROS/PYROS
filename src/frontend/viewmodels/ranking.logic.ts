import type { EvidenceKind, Scenario } from '../../data/schema.ts';

export type ScenarioKey = 'gravity' | 'pressure' | 'oxygen' | 'flow';
type Param = Scenario[ScenarioKey];

/** Un parámetro con fuente se muestra como DATO PUBLICADO; uno sin fuente, como SUPUESTO. */
export const scenarioParamKind = (p: Param): EvidenceKind => p.sourceId !== null && !p.assumption ? 'DATO PUBLICADO' : 'SUPUESTO';

/** Cambiar un valor rompe el vínculo con su fuente: el parámetro pasa a ser SUPUESTO DE ESCENARIO. */
export function editScenarioParam(s: Scenario, key: ScenarioKey, value: number): Scenario {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(`Valor inválido para ${key}`);
  if (s[key].value === value) return s;
  return {...s, [key]: {...s[key], value, sourceId: null, assumption: true}};
}
