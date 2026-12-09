import { useRef, useState } from 'react';

export function ShareComparison({href}: {href: string}) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(href);
      setMessage('Enlace copiado.');
    } catch {
      input.current?.focus();
      input.current?.select();
      setMessage('Copia el enlace seleccionado desde el campo.');
    }
  }

  return <div className="padded">
    <p className="body-note">Quien lo abra verá las dos corridas en el mismo orden.</p>
    <label className="label">Enlace de la comparación
      <input ref={input} value={href} readOnly onFocus={event => event.currentTarget.select()}/>
    </label>
    <div className="row-actions"><button className="btn primary" onClick={() => void copy()}>Copiar enlace</button></div>
    <p className="body-note" role="status">{message}</p>
  </div>;
}
