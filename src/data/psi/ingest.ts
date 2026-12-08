/** Ingesta reproducible de archivos PSI (RF-18). Funciones puras: el script `scripts/psi/ingestar.ts`
 * lee el disco y escribe el manifiesto. Conserva el original, nunca imputa valores. */
import { createHash } from 'node:crypto';
import type { ManifestEntry } from './inventory.ts';

export const PROCESSOR = {name: 'pyros-psi-ingest', version: '1.0.0'} as const;

export type Format = 'csv' | 'tsv' | 'pdf' | 'zip' | 'mp4' | 'rtf' | 'texto' | 'imagen' | 'desconocido';

/** Detecta el formato por la firma; la extensión solo desempata entre textos. */
export function detectFormat(name: string, bytes: Uint8Array): Format {
  const head = Buffer.from(bytes.subarray(0, 16));
  const ascii = head.toString('latin1');
  if (ascii.startsWith('%PDF')) return 'pdf';
  if (head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04) return 'zip';
  if (ascii.slice(4, 8) === 'ftyp') return 'mp4';
  if (ascii.startsWith('{\\rtf')) return 'rtf';
  if (head[0] === 0x89 && ascii.slice(1, 4) === 'PNG') return 'imagen';
  if (head[0] === 0xff && head[1] === 0xd8) return 'imagen';
  const sample = Buffer.from(bytes.subarray(0, 4096));
  if (sample.some(b => b === 0 || (b < 9))) return 'desconocido';
  const text = sample.toString('utf8');
  const first = text.split(/\r?\n/)[0] ?? '';
  if (first.includes('\t')) return 'tsv';
  if (first.includes(',') || first.includes(';')) return 'csv';
  return /\.(txt|dat|log)$/i.test(name) ? 'texto' : 'desconocido';
}

export interface Header { name: string; unit: string | null; original: string }
/** «Ambient pressure; mmHg», «Burn time (s)», «Flow [cm/s]» → nombre y unidad, sin alterar el original. */
export function splitHeader(original: string): Header {
  const h = original.trim();
  let m = /^(.*?);\s*([^;]+)$/.exec(h);
  if (m) return {name: m[1].trim(), unit: m[2].trim(), original};
  m = /^(.*?)\s*[([]([^()[\]]+)[)\]]$/.exec(h);
  if (m && m[1].trim()) return {name: m[1].trim(), unit: m[2].trim(), original};
  return {name: h, unit: null, original};
}

function splitLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

export type Cell = number | string | null;
export interface Column extends Header { type: 'number' | 'text'; missing: number }
export interface ParsedTable { delimiter: string; columns: Column[]; rows: Cell[][]; issues: string[] }

const NUMBER = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
/** Marca que PSI usa como «sin dato»: el guion largo (0x96 en Windows-1252, U+2013). */
const MISSING = new Set(['–']);

const UTF8 = new TextDecoder('utf-8', {fatal: true});
const CP1252 = new TextDecoder('windows-1252');
// Algunos binarios de Node dejan los bytes 0x80–0x9F como controles Latin-1.
const CP1252_C1 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
/** Texto del archivo: UTF-8 si los bytes lo son; si no, Windows-1252 (así exporta PSI algunas tablas, p. ej. PSI-69). */
export function decodeText(bytes: Uint8Array): {text: string; encoding: 'utf-8' | 'windows-1252'} {
  try {
    return {text: UTF8.decode(bytes), encoding: 'utf-8'};
  } catch {
    const text = CP1252.decode(bytes).replace(/[\u0080-\u009f]/g, c => CP1252_C1[c.charCodeAt(0) - 0x80]);
    return {text, encoding: 'windows-1252'};
  }
}

/** Analiza una tabla delimitada. Celda vacía → null. Una columna es numérica solo si todos sus valores presentes lo son. */
export function parseTable(text: string): ParsedTable {
  const clean = (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  const lines = clean.split(/\r?\n/).filter(l => l.trim() !== '');
  if (!lines.length) return {delimiter: ',', columns: [], rows: [], issues: ['Archivo vacío']};
  const header = lines[0];
  const delimiter = ['\t', ';', ','].map(d => [d, splitLine(header, d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const headers = splitLine(header, delimiter).map(splitHeader);
  const issues: string[] = [];
  let blank = 0;
  const raw = lines.slice(1).flatMap((line, i) => {
    const cells = splitLine(line, delimiter);
    if (cells.every(c => c.trim() === '')) { blank++; return []; }
    if (cells.length !== headers.length) issues.push(`La fila ${i + 2} tiene ${cells.length} celdas y la cabecera ${headers.length}; las celdas faltantes quedan como dato ausente.`);
    return [headers.map((_, j) => { const v = (cells[j] ?? '').trim(); return v === '' || MISSING.has(v) ? null : v; })];
  });
  if (blank) issues.push(`Se omiten ${blank} filas sin datos (solo separadores).`);
  const columns: Column[] = headers.map((h, j) => {
    const present = raw.map(r => r[j]).filter((v): v is string => v !== null);
    const numeric = present.length > 0 && present.every(v => NUMBER.test(v));
    return {...h, type: numeric ? 'number' : 'text', missing: raw.length - present.length};
  });
  const rows = raw.map(r => r.map((v, j) => v === null ? null : columns[j].type === 'number' ? Number(v) : v));
  const names = new Set<string>();
  for (const c of columns) { if (names.has(c.name)) issues.push(`Columna repetida: ${c.name}`); names.add(c.name); }
  return {delimiter, columns, rows, issues};
}

export interface TableRecord {
  psiId: string; archivo: string;
  columnas: Column[]; filas: Cell[][];
  procedencia: {sha256: string; bytes: number; licencia: string | null; ingerido: string; processor: typeof PROCESSOR; transformaciones: string[]; incidencias: string[]};
}

export interface IngestInput { psiId: string; path: string; bytes: Uint8Array; license: string | null; expectedRows: number | null; now: string }

/** Registra un archivo en el manifiesto y, si es una tabla experimental, la convierte en un registro tipado. */
export function ingestFile(input: IngestInput): {entry: ManifestEntry; table: TableRecord | null} {
  const sha256 = createHash('sha256').update(input.bytes).digest('hex');
  const format = detectFormat(input.path, input.bytes);
  const isTable = /experimental[ _-]?table|tabla[ _-]?experimental/i.test(input.path) && (format === 'csv' || format === 'tsv');
  const asset = isTable ? 'tabla-experimental' : format === 'pdf' || format === 'rtf' ? 'documento' : /metadata/i.test(input.path) ? 'metadatos' : /raw/i.test(input.path) || format === 'mp4' || format === 'texto' || format === 'imagen' ? 'datos-crudos' : 'otro';
  const base = {psiId: input.psiId, asset, path: input.path, bytes: input.bytes.length, sha256, format, license: input.license, ingestedAt: input.now} as const;
  if (!isTable && format !== 'csv' && format !== 'tsv') return {entry: {...base, parse: null}, table: null};
  const {text, encoding} = decodeText(input.bytes);
  const parsed = parseTable(text);
  const issues = [...parsed.issues];
  // PSI cuenta la cabecera entre las filas de la tabla experimental.
  if (input.expectedRows !== null && parsed.rows.length !== input.expectedRows - 1)
    issues.push(`PSI declara ${input.expectedRows} filas contando la cabecera (${input.expectedRows - 1} de datos) y el archivo contiene ${parsed.rows.length}.`);
  const ok = parsed.columns.length > 0 && parsed.rows.length > 0;
  const entry: ManifestEntry = {...base, parse: {ok, rows: parsed.rows.length, columns: parsed.columns.length, issues}};
  if (!isTable || !ok) return {entry, table: null};
  return {entry, table: {
    psiId: input.psiId, archivo: input.path, columnas: parsed.columns, filas: parsed.rows,
    procedencia: {sha256, bytes: input.bytes.length, licencia: input.license, ingerido: input.now, processor: PROCESSOR, incidencias: issues, transformaciones: [
      encoding === 'utf-8' ? 'Texto decodificado como UTF-8.' : 'Los bytes no son UTF-8 válido: texto decodificado como Windows-1252.',
      'Se elimina el BOM y se separan líneas CRLF/LF; las filas que solo contienen separadores se omiten.',
      `Delimitador detectado: ${JSON.stringify(parsed.delimiter)}.`,
      'Cada cabecera se divide en nombre y unidad («nombre; unidad», «nombre (unidad)» o «nombre [unidad]»), conservando el original.',
      'Celda vacía o «–» (guion largo con que PSI marca «sin dato») → null (dato ausente). Columna numérica solo si todos sus valores presentes son números con punto decimal.',
    ]},
  }};
}
