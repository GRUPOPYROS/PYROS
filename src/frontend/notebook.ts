export interface SavedComparison { key: string; a: string; b: string; savedAt: number }
const STORE = 'comparisons';
const SESSIONS = 'sessions';
// v2 añade el almacén de sesiones del cuaderno (RF-13). Los pares guardados con v1 se conservan.
const VERSION = 2;
function openNotebook(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('pyros-notebook', VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, {keyPath: 'key'});
      if (!db.objectStoreNames.contains(SESSIONS)) db.createObjectStore(SESSIONS, {keyPath: 'key'});
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Cierra las otras ventanas de PYROS e inténtalo de nuevo.'));
  });
}
async function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>, storeName = STORE): Promise<T> {
  const db = await openNotebook();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const request = run(tx.objectStore(storeName));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error ?? request.error);
      tx.onerror = () => reject(tx.error ?? request.error);
    });
  } finally { db.close(); }
}
export async function readHistory(validIds: Set<string>): Promise<SavedComparison[]> {
  const rows: unknown[] = await transaction('readonly', store => store.getAll());
  return rows.filter((row): row is SavedComparison => {
    if (!row || typeof row !== 'object') return false;
    const rec = row as Partial<SavedComparison>;
    return typeof rec.a === 'string' && typeof rec.b === 'string' && validIds.has(rec.a) && validIds.has(rec.b)
      && rec.a !== rec.b && rec.key === rec.a + '/' + rec.b && typeof rec.savedAt === 'number' && Number.isFinite(rec.savedAt);
  }).sort((a,b) => b.savedAt - a.savedAt);
}
export async function savePair(a: string, b: string): Promise<SavedComparison> {
  const comparison = {key:a+'/'+b, a,b,savedAt:Date.now()};
  await transaction('readwrite', store => store.put(comparison));
  return comparison;
}

/** Sesiones del cuaderno: se guardan tal cual y se validan al leer (readStoredSession). */
export const saveSessionRecord = (session: {key: string}) => transaction('readwrite', store => store.put(session), SESSIONS);
export const readSessionRecords = (): Promise<unknown[]> => transaction('readonly', store => store.getAll(), SESSIONS);
export const deleteSessionRecord = (key: string) => transaction('readwrite', store => store.delete(key), SESSIONS);
