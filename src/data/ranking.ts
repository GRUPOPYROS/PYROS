/** Ranking determinista de corridas por SIMILITUD DE CONDICIONES con un escenario (RF-12).
 * No mide riesgo, probabilidad de incendio ni aplicabilidad. Usa solo valores publicados normalizados;
 * una variable ausente se excluye (baja la cobertura) y nunca se imputa.
 * Ver docs/adr/0004-ranking-determinista.md. */
import type { Catalog, EvidenceKind, Run, Scenario } from './schema.ts';

export const RANKING_VARIABLES = ['oxygen', 'pressure', 'flow', 'gravity'] as const;
export type RankingVariable = typeof RANKING_VARIABLES[number];
export type Weights = Record<RankingVariable, number>;

export const DEFAULT_WEIGHTS: Weights = {oxygen: 3, pressure: 2, flow: 2, gravity: 3};

/** Diferencia a la que la similitud cae a 0. Elección EDUCATIVA, documentada en el ADR 0004; no es un umbral físico. */
export const SPANS: Record<Exclude<RankingVariable, 'gravity'>, {span: number; unit: string}> = {
  oxygen: {span: 20, unit: '%'},
  pressure: {span: 60, unit: 'kPa'},
  flow: {span: 0.3, unit: 'm/s'},
};
/** Todos los ensayos del catálogo son orbitales; por debajo de este valor el escenario se considera microgravedad. */
export const MICROGRAVITY_LIMIT = 0.1;

export interface BreakdownItem {
  variable: RankingVariable;
  runValue: number | null;
  scenarioValue: number;
  unit: string;
  similarity: number;
  weight: number;
  contribution: number;
  status: 'presente' | 'ausente';
  kind: EvidenceKind;
  note: string;
}
export interface RankedRun {
  runId: string;
  score: number;
  coverage: number;
  breakdown: BreakdownItem[];
  kind: 'RANKING';
  disclaimer: string;
}
export const DISCLAIMER = 'Similitud de condiciones entre el escenario y el ensayo publicado. No es una evaluación de riesgo, ni una probabilidad de incendio, ni indica que el resultado sea aplicable.';

function validWeights(w: Weights) {
  for (const v of RANKING_VARIABLES) if (!Number.isFinite(w[v]) || w[v] < 0) throw new RangeError(`Peso inválido para ${v}`);
  if (RANKING_VARIABLES.every(v => w[v] === 0)) throw new RangeError('Al menos un peso debe ser mayor que 0');
}

const published = (run: Run, key: string) => {
  const m = run.measurements.find(x => x.key === key && x.role === 'condition');
  return m?.normalized ? m.normalized : null;
};

function item(run: Run, scenario: Scenario, variable: RankingVariable, weight: number): BreakdownItem {
  if (variable === 'gravity') {
    const g = scenario.gravity.value;
    const micro = g < MICROGRAVITY_LIMIT;
    return {
      variable, runValue: 0, scenarioValue: g, unit: 'm/s²', weight, status: 'presente', kind: 'SUPUESTO',
      similarity: micro ? 1 : 0, contribution: 0,
      note: micro
        ? 'El ensayo es orbital (microgravedad); se asume g ≈ 0 por la plataforma.'
        : 'El catálogo no contiene ensayos en gravedad parcial; un resultado de microgravedad no se extrapola a este escenario.',
    };
  }
  const value = published(run, variable);
  const target = scenario[variable].value;
  const {span, unit} = SPANS[variable];
  if (!value) return {variable, runValue: null, scenarioValue: target, unit, weight, status: 'ausente', kind: 'DATO PUBLICADO',
    similarity: 0, contribution: 0, note: 'La fuente no reporta este valor; no se imputa y no cuenta en la puntuación.'};
  const diff = Math.abs(value.value - target);
  return {variable, runValue: value.value, scenarioValue: target, unit, weight, status: 'presente', kind: 'DATO PUBLICADO',
    similarity: Math.max(0, 1 - diff / span), contribution: 0,
    note: `Diferencia de ${Number(diff.toFixed(3))} ${unit} sobre una escala de ${span} ${unit}.`};
}

export function rankRuns(catalog: Catalog, scenario: Scenario, weights: Weights): RankedRun[] {
  validWeights(weights);
  const totalWeight = RANKING_VARIABLES.reduce((s, v) => s + weights[v], 0);
  return catalog.runs.map(run => {
    const breakdown = RANKING_VARIABLES.map(v => item(run, scenario, v, weights[v]));
    const present = breakdown.filter(b => b.status === 'presente' && b.weight > 0);
    const presentWeight = present.reduce((s, b) => s + b.weight, 0);
    for (const b of present) b.contribution = (b.weight * b.similarity) / presentWeight;
    const score = presentWeight ? present.reduce((s, b) => s + b.weight * b.similarity, 0) / presentWeight : 0;
    return {runId: run.id, score, coverage: presentWeight / totalWeight || 0, breakdown, kind: 'RANKING' as const, disclaimer: DISCLAIMER};
  }).sort((a, b) => b.score - a.score || (a.runId < b.runId ? -1 : 1));
}
