/** Sesiones del cuaderno de investigación (RF-13): corridas, filtros, escenario, pesos, nota y citas.
 * Validación manual (sin Zod) para no añadir la librería al bundle del navegador. */
import type { Weights } from './ranking.ts';
import type { ExplorerFilters } from './explore.ts';
import { SCHEMA_VERSION, type Catalog, type Scenario } from './schema.ts';

export const MAX_NOTE = 2000;
export interface ResearchSession {
  key: string;
  savedAt: number;
  kind: 'explorer' | 'scenario';
  title: string;
  runIds: string[];
  filters: ExplorerFilters | null;
  scenario: Scenario | null;
  weights: Weights | null;
  note: string;
  citations: string[];
}
export type SessionInput = Omit<ResearchSession, 'key' | 'savedAt'>;

/** Hash corto y determinista del contenido (FNV-1a) para la clave. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

function check(catalog: Catalog, s: SessionInput) {
  if (s.kind !== 'explorer' && s.kind !== 'scenario') throw new RangeError('Tipo de sesión desconocido');
  if (typeof s.title !== 'string' || !s.title.trim() || s.title.length > 120) throw new RangeError('El título es obligatorio (máx. 120 caracteres)');
  if (typeof s.note !== 'string' || s.note.length > MAX_NOTE) throw new RangeError(`La nota admite hasta ${MAX_NOTE} caracteres`);
  const runs = new Set(catalog.runs.map(r => r.id));
  const sources = new Set(catalog.sources.map(x => x.id));
  if (!Array.isArray(s.runIds) || s.runIds.some(id => !runs.has(id))) throw new RangeError('La sesión nombra corridas que no están en el catálogo');
  if (!Array.isArray(s.citations) || s.citations.some(id => !sources.has(id))) throw new RangeError('La sesión cita fuentes que no están en el catálogo');
}

export function createSession(catalog: Catalog, input: SessionInput, now = Date.now()): ResearchSession {
  check(catalog, input);
  const body = {...input, title: input.title.trim(), runIds: [...input.runIds], citations: [...new Set(input.citations)]};
  return {key: `${input.kind}-${now}-${hash(JSON.stringify(body))}`, savedAt: now, ...body};
}

/** Valida lo que devuelve IndexedDB; un registro dañado o que nombra datos retirados devuelve null. */
export function readStoredSession(catalog: Catalog, raw: unknown): ResearchSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as ResearchSession;
  if (typeof s.key !== 'string' || !Number.isSafeInteger(s.savedAt)) return null;
  try { check(catalog, s); } catch { return null; }
  return s;
}

export function exportSessions(catalog: Catalog, sessions: ResearchSession[], now = Date.now()): string {
  const sources = new Map(catalog.sources.map(s => [s.id, s]));
  return JSON.stringify({
    format: 'pyros-cuaderno', schemaVersion: SCHEMA_VERSION, exportedAt: new Date(now).toISOString(),
    notice: 'Las citas son DATO PUBLICADO con su localizador. Las notas son del estudiante. Los escenarios marcados como supuesto no son datos.',
    sessions: sessions.map(s => ({...s, citations: s.citations.map(id => {
      const src = sources.get(id)!;
      return {id, title: src.title, organization: src.organization, year: src.year, documentId: src.documentId, locator: src.locator, url: src.url};
    })})),
  }, null, 2);
}
