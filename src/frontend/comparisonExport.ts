import { rowsToCsv } from '../data/csv.ts';
import { buildRows, RELATION_LABELS, type Experiment, type Reading } from './research.ts';

const sections = [['conditions', 'Condiciones'], ['observations', 'Observaciones']] as const;
const fields = ['Registro', 'Valor', 'Unidad', 'Fuente', 'Localizador'];
const signedNumber = /^[+-](?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

function measurement(record: Experiment, reading: Reading | undefined) {
  const source = record.sources.find(item => item.id === reading?.sourceId);
  const value = reading?.value ?? null;
  const numeric = value !== null && signedNumber.test(value) && Number.isFinite(Number(value));
  return [record.id, numeric ? Number(value) : value, reading?.unit ?? '', source?.url ?? '', source?.locator ?? ''];
}

export function comparisonToCsv(a: Experiment, b: Experiment): string {
  const columns = ['Sección', 'Variable', ...fields.map(name => 'A · ' + name), ...fields.map(name => 'B · ' + name), 'Comparación'];
  const rows = sections.flatMap(([key, label]) => buildRows(a, b, key).map(row =>
    [label, row.label, ...measurement(a, row.a), ...measurement(b, row.b), RELATION_LABELS[row.relation]]));
  return rowsToCsv([columns, ...rows]);
}
