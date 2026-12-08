import { scenarioSchema, type EvidenceKind, type Scenario, type ScenarioSet } from '../../data/schema.ts';
import { RANKING_VARIABLES, type Weights } from '../../data/ranking.ts';
import { MAX_NOTE, type ResearchSession } from '../../data/sessions.ts';

export type ScenarioKey = 'gravity' | 'pressure' | 'oxygen' | 'flow';
type Param = Scenario[ScenarioKey];
export interface ScenarioSnapshot {scenario: Scenario; weights: Weights; note: string}

/** Los valores guardados se conservan. Solo se acredita una fuente si también está en la plantilla vigente. */
export function scenarioFromSession(session: ResearchSession, set: ScenarioSet): ScenarioSnapshot | null {
  const {weights, note} = session;
  if (session.kind !== 'scenario' || typeof note !== 'string' || note.length > MAX_NOTE) return null;
  if (!weights || RANKING_VARIABLES.some(key => !Number.isInteger(weights[key]) || weights[key] < 0 || weights[key] > 5)) return null;
  const parsed = scenarioSchema.safeParse(session.scenario);
  if (!parsed.success) return null;
  const template = set.scenarios.find(scenario => scenario.id === parsed.data.id);
  if (!template) return null;

  const scenario = {...template};
  for (const key of RANKING_VARIABLES) {
    const saved = parsed.data[key];
    const current = template[key];
    if (saved.unit !== current.unit || saved.value < 0) return null;
    if (saved.assumption || saved.value !== current.value || saved.sourceId !== current.sourceId) {
      scenario[key] = {...current, value: saved.value, sourceId: null, assumption: true};
    }
  }
  return {scenario, weights: {oxygen: weights.oxygen, pressure: weights.pressure, flow: weights.flow, gravity: weights.gravity}, note};
}

/** Un parámetro con fuente se muestra como DATO PUBLICADO; uno sin fuente, como SUPUESTO. */
export const scenarioParamKind = (p: Param): EvidenceKind => p.sourceId !== null && !p.assumption ? 'DATO PUBLICADO' : 'SUPUESTO';

/** Cambiar un valor rompe el vínculo con su fuente: el parámetro pasa a ser SUPUESTO DE ESCENARIO. */
export function editScenarioParam(s: Scenario, key: ScenarioKey, value: number): Scenario {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(`Valor inválido para ${key}`);
  if (s[key].value === value) return s;
  return {...s, [key]: {...s[key], value, sourceId: null, assumption: true}};
}
