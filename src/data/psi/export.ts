/** RF-45 · Exportación de las tablas PSI ingeridas para modelado (CSV y JSON). Los datos salen tal como se ingirieron:
 * cabecera original con su unidad, ausentes como celda vacía (CSV) o `null` (JSON) y la procedencia verificable. */
import type { TableRecord } from './ingest.ts';
import type { Investigation } from './inventory.ts';
import { psiUrl } from './programs.ts';
import { rowsToCsv } from '../csv.ts';

/** CSV RFC 4180 (comas, CRLF, comillas dobles), con la cabecera tal como la publica PSI. */
export function tableToCsv(t: Pick<TableRecord, 'columnas' | 'filas'>): string {
  return rowsToCsv([t.columnas.map(c => c.original), ...t.filas]);
}

/** JSON con la procedencia (investigación, DOI, licencia, archivo, SHA-256) y los datos sin transformar. */
export function tableToJson(t: TableRecord, inv: Pick<Investigation, 'doi' | 'titulo'> | undefined): string {
  return JSON.stringify({
    origen: 'DATO PUBLICADO',
    fuente: {psiId: t.psiId, titulo: inv?.titulo ?? null, doi: inv?.doi ?? null, url: psiUrl(t.psiId), archivo: t.archivo,
      licencia: t.procedencia.licencia, sha256: t.procedencia.sha256, ingerido: t.procedencia.ingerido,
      transformaciones: t.procedencia.transformaciones, incidencias: t.procedencia.incidencias},
    columnas: t.columnas.map(c => ({nombre: c.name, unidad: c.unit, original: c.original, tipo: c.type, ausentes: c.missing})),
    filas: t.filas,
  }, null, 2) + '\n';
}

/** Nombre de descarga a partir del archivo original: sin carpetas ni caracteres fuera de [A-Za-z0-9_-]. */
export function exportFileName(t: Pick<TableRecord, 'archivo'>, ext: 'csv' | 'json'): string {
  const base = t.archivo.split(/[\\/]/).at(-1)!.replace(/\.[^.]*$/, '');
  return base.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') + '.' + ext;
}
