import { useRef, useState } from 'react';
import { ApiError } from './api';
import type { SavedComparison } from './notebook';
import type { ServerVM } from './viewmodels/useServer';

export function ComparisonNotebook({history, loading, server, onRestore, onAccount}: {
  history: SavedComparison[];
  loading: boolean;
  server: ServerVM;
  onRestore: (item: SavedComparison) => void;
  onAccount: () => void;
}) {
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const canSave = !!(server.online && server.user?.consentAt);

  async function saveToAccount(item: SavedComparison) {
    if (!canSave || pending.current || saved.includes(item.key)) return;
    pending.current = true;
    setSaving(true);
    setStatus('Guardando en tu cuenta…');
    const {a, b} = item;
    try {
      const {elementos} = await server.api.listItems('comparacion');
      const exists = elementos.some(({data}) => data !== null && typeof data === 'object' &&
        'a' in data && 'b' in data && data.a === a && data.b === b);
      if (!exists) await server.api.saveItem({kind: 'comparacion', title: a + ' / ' + b, data: {a, b}});
      setSaved(keys => [...keys, item.key]);
      setStatus(exists ? 'Esta comparación ya está en tu cuenta.' : 'Comparación guardada en tu cuenta.');
    } catch (error) {
      setStatus(error instanceof ApiError ? error.message : 'No se pudo guardar en tu cuenta. Inténtalo de nuevo.');
      if (error instanceof ApiError && (error.status === 401 || error.needsConsent)) await server.refresh();
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return <div className="padded">
    <p className="body-note">Comparaciones guardadas en este navegador.</p>
    {server.online && !canSave && (server.user || server.config?.googleClientId) &&
      <p><a className="text-link" href="#cuenta" onClick={onAccount}>{server.user ? 'Aceptar el aviso en Cuenta' : 'Iniciar sesión en Cuenta'}</a></p>}
    {loading ? <p>Abriendo cuaderno…</p> : history.length ? history.map(item =>
      <div key={item.key} className="catalog-line">
        <div><strong>{item.a} / {item.b}</strong><p>{new Date(item.savedAt).toLocaleString('es-EC')}</p></div>
        <div className="row-actions">
          <button className="btn quiet" onClick={() => onRestore(item)}>Recuperar</button>
          {canSave && <button className="btn outline" disabled={saving || saved.includes(item.key)}
            onClick={() => void saveToAccount(item)}>Guardar en mi cuenta</button>}
        </div>
      </div>) : <p>Aún no hay comparaciones guardadas. Elige dos registros y pulsa «Guardar comparación».</p>}
    <p className="body-note" role="status">{status}</p>
  </div>;
}
