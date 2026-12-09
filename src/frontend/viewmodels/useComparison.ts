import { useEffect, useRef, useState } from 'react';
import { readHistory, savePair, type SavedComparison } from '../notebook';
import type { Experiment } from '../research';
import { assignSlot, upsertHistory, type Pair, type Slot } from './comparison.logic';

/** ViewModel del comparador: selección A/B, cuaderno persistente (IndexedDB) y avisos. */
export function useComparison(records: Experiment[], linked: Pair | null | undefined) {
  const [pair, setPair] = useState<Pair>(linked ?? [records[0].id, records[1].id]);
  const [history, setHistory] = useState<SavedComparison[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const interacted = useRef(!!linked);

  useEffect(() => {
    if (!linked) return;
    interacted.current = true;
    setPair(linked);
  }, [linked]);

  useEffect(() => {
    let alive = true;
    readHistory(new Set(records.map(r => r.id)))
      .then(list => { if (alive) { setHistory(list); if (list[0] && !interacted.current) setPair([list[0].a, list[0].b]); } })
      .catch(() => { if (alive) setNotice('No se pudo abrir el cuaderno de este navegador.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [records]);

  const a = records.find(r => r.id === pair[0])!;
  const b = records.find(r => r.id === pair[1])!;

  function choose(id: string, slot: Slot) {
    interacted.current = true; setNotice(''); setPair(p => assignSlot(p, id, slot));
  }
  function restore(item: Pick<SavedComparison, 'a' | 'b'>) {
    interacted.current = true; setPair([item.a, item.b]); setNotice('Comparación recuperada.');
  }
  async function save() {
    setSaving(true);
    try {
      const saved = await savePair(a.id, b.id);
      setHistory(h => upsertHistory(h, saved));
      setNotice('Comparación guardada en tu cuaderno.');
    } catch {
      setNotice('No se pudo guardar la comparación. Comprueba el almacenamiento del navegador.');
    } finally { setSaving(false); }
  }
  return {pair, a, b, history, loading, saving, notice, choose, restore, save};
}
