import { formatReading, normalize, type Experiment } from '../research.ts';

export interface CatalogFilters { q: string; fuel: string; type: string; oxygen: string }
export const EMPTY_FILTERS: CatalogFilters = {q: '', fuel: '', type: '', oxygen: ''};

/** Oxígeno del registro tal como se muestra en el filtro («no reportado» si falta). */
export const oxygenOf = (record: Experiment) => formatReading(record.conditions.find(v => v.key === 'oxygen'));

/** Opciones únicas y ordenadas para un selector. */
export const distinct = (values: string[]) => [...new Set(values)].sort();

export function filterRecords(records: Experiment[], f: CatalogFilters): Experiment[] {
  const query = normalize(f.q.trim());
  return records.filter(r =>
    (!f.fuel || r.fuel === f.fuel) &&
    (!f.type || r.type === f.type) &&
    (!f.oxygen || oxygenOf(r) === f.oxygen) &&
    normalize([r.id, r.title, r.program, r.platform, r.fuel].join(' ')).includes(query));
}
