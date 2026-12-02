import type { SavedComparison } from '../notebook.ts';

export type Slot = 'A' | 'B';
export type Pair = [string, string];

/** Coloca `id` en la ranura pedida. Si ya ocupaba la otra, intercambia para que A y B sigan siendo distintos. */
export function assignSlot([left, right]: Pair, id: string, slot: Slot): Pair {
  return slot === 'A' ? [id, id === right ? left : right] : [id === left ? right : left, id];
}

/** Antepone la comparación guardada y elimina la versión anterior con la misma clave. */
export function upsertHistory(history: SavedComparison[], saved: SavedComparison): SavedComparison[] {
  return [saved, ...history.filter(item => item.key !== saved.key)];
}
