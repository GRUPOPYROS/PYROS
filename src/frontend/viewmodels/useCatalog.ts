import { useMemo, useState } from 'react';
import type { Experiment } from '../research';
import { distinct, EMPTY_FILTERS, filterRecords, oxygenOf, type CatalogFilters } from './catalog.logic';

/** ViewModel del catálogo: filtros, opciones disponibles y resultados. */
export function useCatalog(records: Experiment[]) {
  const [filters, setFilters] = useState<CatalogFilters>(EMPTY_FILTERS);
  const options = useMemo(() => ({
    fuel: distinct(records.map(r => r.fuel)),
    type: distinct(records.map(r => r.type)),
    oxygen: distinct(records.map(oxygenOf)),
  }), [records]);
  const matches = useMemo(() => filterRecords(records, filters), [records, filters]);
  const setFilter = (key: keyof CatalogFilters, value: string) => setFilters(f => ({...f, [key]: value}));
  const clear = () => setFilters(EMPTY_FILTERS);
  return {filters, options, matches, setFilter, clear};
}
