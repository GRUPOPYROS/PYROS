import { gravity, validConditions, type Conditions, type Environment } from '../../sim-engine/model.ts';

export interface Snapshot { left: Environment; right: Environment; conditions: Conditions; tick: number }
export const SNAPSHOT_KEY = 'pyros.camera.v1';

export const isEnvironment = (value: unknown): value is Environment =>
  typeof value === 'string' && Object.hasOwn(gravity, value);

/** Valida el texto guardado en localStorage antes de restaurar una sesión de cámara. */
export function parseSnapshot(raw: string | null): Snapshot {
  if (!raw) throw new Error('Aún no hay una sesión de cámara guardada en este navegador.');
  const unreadable = new Error('La sesión guardada no se pudo leer.');
  let s: Partial<Snapshot> | null;
  try { s = JSON.parse(raw) as Partial<Snapshot> | null; } catch { throw unreadable; }
  if (!s || !isEnvironment(s.left) || !isEnvironment(s.right) || !s.conditions || !validConditions(s.conditions) ||
    !Number.isSafeInteger(s.tick) || (s.tick as number) < 0) throw unreadable;
  return {left: s.left, right: s.right, conditions: s.conditions, tick: s.tick as number};
}
