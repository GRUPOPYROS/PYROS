/** Lógica pura de la página de inicio «Órbita» (RF-37 a RF-41): rutas por hash, tarjetas de programas desde el inventario
 * PSI y el catálogo, contenido de la previsualización y estado del carrusel. No toca el DOM; la vista lo aplica. */
import type { Catalog } from '../../data/schema.ts';
import type { Inventory, Manifest } from '../../data/psi/inventory.ts';
import { PROGRAM_IDS, psiUrl, type ProgramId } from '../../data/psi/programs.ts';
import type { Pair } from './comparison.logic.ts';

export { psiUrl };

export type Page = 'inicio' | 'research' | 'centro' | 'explorer' | 'ranking' | 'scientist' | 'simulation' | 'datos' | 'cuenta' | 'pitch';
export interface Route { page: Page; program: '' | ProgramId; view3d: boolean; comparison?: Pair | null }

const SLUGS: Record<Page, string> = {
  inicio: 'inicio', research: 'comparador', centro: 'centro', explorer: 'explorar', ranking: 'escenarios',
  simulation: 'simulacion', scientist: 'ia', datos: 'datos', cuenta: 'cuenta', pitch: 'pitch',
};
const BY_SLUG = new Map(Object.entries(SLUGS).map(([page, slug]) => [slug, page as Page]));
const HOME: Route = {page: 'inicio', program: '', view3d: false};

/** «#explorar/FLEX» → Explorador filtrado por FLEX. Un hash desconocido abre el inicio; un programa desconocido se ignora. */
export function parseHash(hash: string, recordIds?: ReadonlySet<string>): Route {
  const raw = hash.replace(/^#/, '');
  if (raw.startsWith('comparador/')) {
    let comparison: Pair | null = null;
    try {
      const [, a, b, extra] = raw.split('/').map(segment => decodeURIComponent(segment));
      if (extra === undefined && a !== b && recordIds?.has(a) && recordIds.has(b)) comparison = [a, b];
    } catch { /* Un enlace incompleto o mal codificado se muestra como inválido. */ }
    return {page: 'research', program: '', view3d: false, comparison};
  }
  let text: string;
  try { text = decodeURIComponent(raw); } catch { return HOME; }
  const [slug = '', rawProgram = ''] = text.split('/');
  if (slug === 'jurado') return {...HOME, page: 'simulation'};
  if (slug === 'laboratorio-3d') return {...HOME, page: 'simulation', view3d: true};
  const page = BY_SLUG.get(slug);
  if (!page) return HOME;
  const program = (PROGRAM_IDS as readonly string[]).includes(rawProgram.toUpperCase()) ? rawProgram.toUpperCase() as ProgramId : '';
  return {page, program, view3d: false};
}
export function toHash(r: Route): string {
  if (r.page === 'simulation' && r.view3d) return '#laboratorio-3d';
  if (r.page === 'research' && r.comparison) return '#comparador/' + r.comparison.map(encodeURIComponent).join('/');
  return '#' + SLUGS[r.page] + (r.program ? '/' + r.program : '');
}

export const NOT_REPORTED = 'no reportado';
export interface ProgramCard {
  id: ProgramId; name: string; investigations: {psiId: string; title: string; doi: string}[];
  subarea: string | null; platforms: string[]; start: string | null; end: string | null; objective: string | null;
  runs: number; psiTable: boolean; status: string;
}
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Una tarjeta por programa, en el orden del inventario. Las corridas se cuentan en el catálogo; nada se estima. */
export function programCards(inventory: Inventory, catalog: Catalog, manifest: Manifest): ProgramCard[] {
  const programOfRun = (investigationId: string) => catalog.investigations.find(i => i.id === investigationId)?.program.toUpperCase();
  const tableRows = new Map<string, number>();
  for (const f of manifest.files) if (f.asset === 'tabla-experimental' && f.parse?.ok) tableRows.set(f.psiId, (tableRows.get(f.psiId) ?? 0) + f.parse.rows);
  return inventory.programas.map(p => {
    const invs = inventory.investigaciones.filter(i => i.programa === p.id);
    const dates = (k: 'inicio' | 'fin') => invs.map(i => i[k]).filter((d): d is string => !!d).sort();
    const runs = catalog.runs.filter(r => programOfRun(r.investigationId) === p.id).length;
    const rows = invs.reduce((s, i) => s + (tableRows.get(i.psiId) ?? 0), 0);
    const psiTable = invs.some(i => tableRows.has(i.psiId));
    return {
      id: p.id, name: p.nombre,
      investigations: invs.map(i => ({psiId: i.psiId, title: i.titulo, doi: i.doi})),
      subarea: invs.find(i => i.subarea)?.subarea ?? null,
      platforms: [...new Set(invs.map(i => i.plataforma).filter((x): x is string => !!x))],
      start: dates('inicio')[0] ?? null, end: dates('fin').at(-1) ?? null,
      objective: invs.find(i => i.objetivoExtracto)?.objetivoExtracto ?? null,
      runs, psiTable,
      status: runs ? plural(runs, 'corrida en PYROS', 'corridas en PYROS') : psiTable ? `Integrado · tabla PSI · ${plural(rows, 'fila', 'filas')}` : 'Inventariado · datos aún no ingeridos',
    };
  });
}

export interface Preview { name: string; investigations: string; platform: string; dates: string; objective: string; data: string; links: {label: string; href: string}[] }
const year = (d: string | null) => d ? d.slice(0, 4) : null;
/** Contenido de la previsualización y del detalle: solo campos del inventario; lo ausente se muestra «no reportado». */
export function previewOf(c: ProgramCard): Preview {
  const [a, b] = [year(c.start), year(c.end)];
  const first = c.investigations[0];
  return {
    name: c.name,
    investigations: plural(c.investigations.length, 'investigación PSI', 'investigaciones PSI'),
    platform: c.platforms.length ? c.platforms.join(' · ') : NOT_REPORTED,
    dates: a && b ? (a === b ? a : `${a}–${b}`) : a ?? b ?? NOT_REPORTED,
    objective: c.objective ?? NOT_REPORTED,
    data: c.status + (c.runs && c.psiTable ? ' · tabla experimental PSI ingerida' : ''),
    links: first ? [{label: `${first.psiId} en PSI`, href: psiUrl(first.psiId)}, {label: `DOI ${first.doi}`, href: `https://doi.org/${first.doi}`}] : [],
  };
}

/** Motivos por los que el carrusel se detiene (RF-39). «usuario» es el botón Pausar y solo lo quita Reanudar. */
export const pauseReasons = ['puntero', 'foco', 'interaccion', 'oculta', 'detalle', 'usuario'] as const;
export type PauseReason = typeof pauseReasons[number];
export const carouselRunning = (reasons: ReadonlySet<PauseReason>, reducedMotion: boolean) => !reducedMotion && reasons.size === 0;

/** Desplazamiento continuo: `speed` px/s durante `dtMs`, en bucle sobre el ancho de un juego de tarjetas. */
export function carouselAdvance(offset: number, dtMs: number, speed: number, loopWidth: number): number {
  if (loopWidth <= 0) return offset;
  return (offset + speed * dtMs / 1000) % loopWidth;
}
/** Anterior y Siguiente encajan en el borde de una tarjeta (`pitch` = ancho + separación) y dan la vuelta. */
export function carouselStep(offset: number, dir: 1 | -1, pitch: number, loopWidth: number): number {
  if (pitch <= 0 || loopWidth <= 0) return offset;
  const count = Math.round(loopWidth / pitch);
  const index = Math.floor(offset / pitch + 1e-6);
  const next = dir === 1 ? index + 1 : (offset - index * pitch > 1e-6 ? index : index - 1);
  return ((next % count) + count) % count * pitch;
}
