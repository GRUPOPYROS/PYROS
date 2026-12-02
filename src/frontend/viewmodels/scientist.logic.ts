import type { Reference } from '../research.ts';

export const citationKey = (c: Reference) => c.recordId + '/' + c.sourceId;

/** Ordena las citas según los identificadores devueltos por el ranking.
 * Las citas que el ranking no menciona se conservan al final en su orden original:
 * el modelo opcional nunca puede hacer desaparecer evidencia recuperada. */
export function orderCitations(citations: Reference[], order: string[]): Reference[] {
  const ranked = order.flatMap(id => citations.filter(c => citationKey(c) === id));
  return [...ranked, ...citations.filter(c => !ranked.includes(c))];
}
