/** RF-49 · Interpretación sin servidor. Reglas deterministas que se ejecutan en el navegador sobre los datos mostrados:
 * describen covariaciones y vacíos de evidencia, nunca causas, predicciones ni valoraciones de seguridad. */
import { comparableGroups } from './centro.ts';
import { compareRuns, MAX_COMPARE } from './explore.ts';
import { atmosphereRanges, type HabitatRanking } from './habitat.ts';
import type { TableRecord } from './psi/ingest.ts';
import type { Inventory } from './psi/inventory.ts';
import { burnsSolids, CHALLENGE_SOURCE_ID, FUEL_CLASS } from './safety.ts';
import type { Catalog, Run } from './schema.ts';
import type { ProgramId } from './psi/programs.ts';

export const INSIGHT_METHOD = 'Interpretación sin servidor: reglas deterministas en el navegador, sin modelo de lenguaje. Los mismos datos dan siempre las mismas frases.';
export interface Insight {
  kind: 'INTERPRETACIÓN DE IA';
  text: string;
  /** Advertencia que acompaña siempre a la frase. */
  caveat: string;
  /** Corridas, investigaciones o fuentes en que se apoya. */
  basis: string[];
}

const KIND = 'INTERPRETACIÓN DE IA' as const;
const lower = (s: string) => s.toLocaleLowerCase('es');
const listJoin = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`;
const fmt = (x: number) => x.toLocaleString('es-EC', {maximumFractionDigits: 2});
const META: [string, (r: Run) => string][] = [['material', r => r.fuel], ['tipo de ensayo', r => r.type], ['campaña', r => r.campaign]];

/** Lectura prudente de una comparación de 2 a 6 corridas del catálogo. */
export function comparisonInsights(catalog: Catalog, ids: string[]): Insight[] {
  const c = compareRuns(catalog, ids);
  const runs = ids.map(id => catalog.runs.find(r => r.id === id)!);
  const cond = c.rows.filter(r => r.role === 'condition');
  const changed = [
    ...cond.filter(r => r.relation === 'difiere' || r.relation === 'unidades distintas').map(r => lower(r.label)),
    ...META.filter(([, get]) => new Set(runs.map(get)).size > 1).map(([label]) => label),
  ];
  const obsRows = c.rows.filter(r => r.role === 'observation' && r.relation !== 'faltante');
  const differs = obsRows.filter(r => r.relation === 'difiere').map(r => lower(r.label));
  const who = listJoin(ids);
  const n = ids.length === 2 ? 'dos ensayos' : `${ids.length} ensayos`;
  const out: Insight[] = [];
  if (!changed.length) out.push({kind: KIND, basis: ids,
    text: `Entre ${who} no cambió ninguna condición registrada${differs.length ? `, pero difieren ${listJoin(differs)}` : ''}.`,
    caveat: differs.length ? 'Esa diferencia no se asocia a ninguna condición registrada: puede reflejar la variación entre repeticiones o algo que el catálogo no registra.'
      : 'Sin diferencias registradas no hay nada que interpretar.'});
  else if (changed.length === 1) out.push({kind: KIND, basis: ids,
    text: `Entre ${who} solo cambió ${changed[0]}` + (differs.length ? ` y a la vez difieren ${listJoin(differs)}. Es una covariación entre ${n}, no una relación establecida.`
      : obsRows.length ? ' y las observaciones publicadas en ambas coinciden.' : '; no hay observaciones publicadas de la misma magnitud en todas.'),
    caveat: `Para atribuir una diferencia a ${changed[0]} harían falta ensayos repetidos que cambien solo esa condición.`});
  else out.push({kind: KIND, basis: ids,
    text: `Entre ${who} cambiaron a la vez ${listJoin(changed)}${differs.length ? ` y difieren ${listJoin(differs)}` : ''}.`,
    caveat: 'Con estos datos no se puede atribuir una diferencia a una sola condición: el conjunto no es un experimento controlado.'});
  const gaps = cond.filter(r => r.relation === 'faltante');
  if (gaps.length) out.push({kind: KIND, basis: ids,
    text: `Sin dato en alguna corrida: ${gaps.map(g => `${lower(g.label)} (${g.missing.join(', ')})`).join('; ')}.`,
    caveat: 'No se puede descartar que esas condiciones también cambiaran entre los ensayos.'});
  return out;
}

/** Interpreta la selección por grupos comparables; sin grupos, compara todas sus corridas si caben. */
export function selectionInsights(catalog: Catalog, runs: Run[]): Insight[] {
  if (runs.length < 2) return [];
  const out = comparableGroups(catalog, runs).groups.flatMap(g => comparisonInsights(catalog, g.runIds.slice(0, MAX_COMPARE)));
  if (out.length) return out;
  if (runs.length <= MAX_COMPARE) return comparisonInsights(catalog, runs.map(r => r.id));
  return [{kind: KIND, basis: runs.map(r => r.id), text: 'Ninguna pareja de la selección cumple los criterios de comparabilidad declarados.',
    caveat: 'Sin ensayos comparables no se interpreta una diferencia entre ellos.'}];
}

const num = (id: string) => Number(id.slice(4));
const fuel = (programa: string) => FUEL_CLASS[programa as ProgramId]?.clase ?? 'humo o polvo';

/** Lectura prudente del ranking de un hábitat: cobertura del O₂ en las tablas ingeridas, vacío de sólidos y gravedad. */
export function habitatInsights(ranking: HabitatRanking, inventory: Inventory, tables: TableRecord[]): Insight[] {
  const o2 = ranking.habitat.oxygen;
  const o2Text = `${fmt(o2.value)} ${o2.unit}${o2.assumption ? ', SUPUESTO de PYROS' : ''}`;
  const ranges = atmosphereRanges(tables);
  const programa = (psiId: string) => inventory.investigaciones.find(i => i.psiId === psiId)?.programa ?? '';
  const tested = [...ranges].filter(([, r]) => r.oxygen).map(([psiId, r]) => ({psiId, programa: programa(psiId), ...r.oxygen!}))
    .sort((a, b) => num(a.psiId) - num(b.psiId));
  const covers = tested.filter(t => o2.value >= t.min && o2.value <= t.max);
  const label = ranking.profile.label.toLocaleLowerCase('es');
  const out: Insight[] = [covers.length
    ? {kind: KIND, basis: covers.map(t => t.psiId),
      text: `El O₂ de ${label} (${o2Text}) queda dentro del rango ensayado en ${covers.length === 1 ? 'una tabla ingerida' : `${covers.length} tablas ingeridas`}: ${covers.map(t => `${t.psiId} (${t.programa}, ${fuel(t.programa)})`).join(', ')}.`,
      caveat: 'Coincidir en O₂ no vuelve comparable el ensayo: cambian el combustible, el flujo, la presión y la gravedad.'}
    : {kind: KIND, basis: tested.map(t => t.psiId),
      text: `Ninguna tabla ingerida cubre el O₂ de ${label} (${o2Text}).`,
      caveat: 'Harían falta ensayos con ese O₂ para describir la combustión en ese hábitat.'}];
  const solids = tested.filter(t => burnsSolids(t.programa));
  const solidCovers = solids.filter(t => covers.includes(t));
  if (!solids.length) out.push({kind: KIND, basis: [], text: 'Ninguna tabla ingerida de materiales sólidos publica el O₂ como número.',
    caveat: 'No se puede situar el O₂ del hábitat frente a los ensayos de sólidos.'});
  else if (!solidCovers.length) {
    const top = solids.reduce((a, b) => b.max > a.max ? b : a);
    out.push({kind: KIND, basis: [top.psiId],
      text: `Ninguna tabla ingerida de materiales sólidos llega a ${o2Text.replace(/, SUPUESTO.*/, '')} de O₂: la máxima ensayada es ${fmt(top.max)} % (${top.psiId}, ${top.programa}).`,
      caveat: 'Es un vacío de evidencia para elegir materiales con esa atmósfera: harían falta ensayos de sólidos con más oxígeno.'});
  } else out.push({kind: KIND, basis: solidCovers.map(t => t.psiId),
    text: `Tablas de materiales sólidos que cubren ese O₂: ${solidCovers.map(t => `${t.psiId} (${t.programa}, de ${fmt(t.min)} a ${fmt(t.max)} %)`).join(', ')}.`,
    caveat: 'El rango cubre el O₂, no la presión, el flujo ni la gravedad del hábitat.'});
  if (!ranking.profile.microgravity) out.push({kind: KIND, basis: ['PSI-22', CHALLENGE_SOURCE_ID],
    text: `PSI no tiene datos de combustión en gravedad parcial (${fmt(ranking.habitat.gravity.value)} ${ranking.habitat.gravity.unit}). E-FIELD (PSI-22) la imitó con un campo eléctrico, y los ensayos en microgravedad y en 1 g solo acotan lo que ocurre en gravedad intermedia.`,
    caveat: 'Según la página del reto (POTENTIAL CONSIDERATIONS · Partial-gravity data). PYROS no extrapola entre gravedades.'});
  return out;
}
