/** Recuperación léxica de evidencia con memoria de sesión (RF-20, ADR 0006/0009). Determinista y sin embeddings. */
import { normalize } from '../../frontend/research.ts';
import { VARIABLES, type Entity, type Evidence, type Knowledge } from './knowledge.ts';

export interface Retrieval {
  entities: Entity[];
  variables: string[];
  evidence: Evidence[];
  missing: string[];
  usedMemory: boolean;
  /** Si existe, la pregunta queda fuera del dominio de los datos y se debe abstener con este motivo. */
  outOfScope: {reason: string; missing: string[]} | null;
}

const MAX_EVIDENCE = 14;
/** Coincidencia de término completo. El guion cuenta como parte de la palabra: «flex» no coincide dentro de «flex-006». */
const hasTerm = (q: string, term: string) => new RegExp(`(^|[^\\p{L}\\p{N}-])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}-])`, 'u').test(q);

/** Preguntas que los datos ingeridos no pueden responder: riesgo, seguridad, causalidad hipotética o gravedad parcial. */
export function scopeCheck(q: string): Retrieval['outOfScope'] {
  if (/riesgo|peligro|probabilidad|es segur|seria segur|seguro (encender|usar|quemar)|certific|garantiz/.test(q))
    return {reason: 'PYROS no estima riesgo ni seguridad con estos datos: los ensayos describen condiciones y observaciones, no frecuencias de incendio ni consecuencias.',
      missing: ['frecuencia de ignición por hora de misión', 'inventario de materiales y fuentes de ignición del hábitat', 'consecuencias por evento (daño, toxicidad)', 'eficacia medida de detección y supresión en ese entorno']};
  if (/\b(luna|lunar|marte|marciano|gravedad parcial)\b/.test(q))
    return {reason: 'Los ensayos integrados son orbitales (microgravedad) o terrestres; no hay datos de combustión en gravedad parcial y PYROS no extrapola a la Luna ni a Marte.',
      missing: ['ensayos de combustión en gravedad lunar (1,6 m/s²) o marciana (3,7 m/s²) con la misma atmósfera y material']};
  if (/que pasaria|si (subo|bajo|aumento|reduzco|cambio)|hubiera|habria|predic/.test(q))
    return {reason: 'La pregunta pide un resultado hipotético. Los datos solo describen ensayos realizados; para predecir haría falta un modelo validado que PYROS no tiene.',
      missing: ['un ensayo realizado con la condición planteada', 'un modelo físico validado para ese rango']};
  return null;
}

export function retrieve(k: Knowledge, question: string, memory: string[]): Retrieval {
  const q = normalize(question.trim()).replace(/[¿?¡!.,;:]/g, ' ');
  const outOfScope = scopeCheck(q);
  const variables = Object.entries(VARIABLES).filter(([, terms]) => terms.some(t => hasTerm(q, t))).map(([v]) => v);
  // Las columnas de tablas PSI ingeridas también son variables (por su nombre normalizado).
  const columnVars = [...new Set([...k.evidence.values()].filter(e => e.id.startsWith('CALC:') && hasTerm(q, e.variable)).map(e => e.variable))];
  let entities = k.entities.filter(e => e.terms.some(t => hasTerm(q, t)));
  // Una corrida mencionada es más específica que su programa: se descarta el programa si ya hay corridas suyas.
  if (entities.some(e => e.type === 'corrida')) entities = entities.filter(e => e.type !== 'programa' || !entities.some(r => r.type === 'corrida' && r.related.includes(e.id)));
  let usedMemory = false;
  if (!entities.length && memory.length) {
    entities = memory.map(id => k.entity(id)).filter((e): e is Entity => !!e);
    usedMemory = entities.length > 0;
  }
  const wanted = [...variables, ...columnVars];
  const vars = wanted.length ? wanted : ['summary', 'objective', 'limitation', 'table'];
  // Un programa se expande a sus investigaciones y corridas; se recuperan sus evidencias.
  const scope = new Map<string, Entity>();
  for (const e of entities) {
    scope.set(e.id, e);
    if (e.type === 'programa') for (const id of e.related) { const r = k.entity(id); if (r) scope.set(r.id, r); }
  }
  const evidence: Evidence[] = [];
  const missing: string[] = [];
  for (const e of scope.values()) {
    const own = k.byEntity(e.id);
    for (const v of vars) {
      const found = own.filter(ev => ev.variable === v);
      if (found.length) evidence.push(...found);
      else if (wanted.length && e.type !== 'programa' && !(v === 'summary' || v === 'limitation') ) {
        const label = v in VARIABLES ? VARIABLES[v][0] : v;
        if (!(e.type === 'corrida' && ['objective', 'doi', 'platform', 'dates', 'size', 'table', 'license'].includes(v)) && !(e.type === 'investigacion' && ['summary', 'limitation'].includes(v)))
          missing.push(`${e.id} no tiene dato de «${label}» en las fuentes integradas.`);
      }
    }
  }
  const unique = [...new Map(evidence.map(e => [e.id, e])).values()];
  if (!entities.length) missing.push('La pregunta no menciona una corrida, investigación PSI o programa reconocible (por ejemplo FLEX-005, PSI-69 o BASS).');
  return {entities: [...scope.values()].filter(e => entities.includes(e) || e.type !== 'programa'), variables: vars, evidence: unique.slice(0, MAX_EVIDENCE), missing, usedMemory, outOfScope};
}
