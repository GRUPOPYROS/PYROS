/** RF-29 y RF-52 · Pyro, llama astronauta en diseño plano. Ofrece la burbuja de cada pantalla una sola vez; la burbuja
 * no tiene botones y se cierra sola a los 4 s. No habla. Nunca cubre la pantalla ni atrapa el foco.
 * RF-43 · Al pulsarlo abre su chat sobre los datos NASA integrados; la ayuda de la pantalla es su primer mensaje. */
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { Catalog } from '../data/schema';
import { markSeen, nextTip, TIP_MS, tipFor, type PyroContext, type PyroPrefs, type Tip } from './viewmodels/pyro.logic';

const PyroChat = lazy(() => import('./PyroChat'));

export function PyroFigure() {
  return <svg className="pyro-figure" aria-hidden="true" viewBox="0 0 64 72" width="56" height="63">
    <ellipse className="pyro-suit" cx="32" cy="64" rx="15" ry="7"/>
    <rect className="pyro-suit" x="16" y="51" width="32" height="9" rx="4.5"/>
    <line className="pyro-ring" x1="45" y1="9" x2="50" y2="3"/><circle className="pyro-antenna" cx="51" cy="2.5" r="2.2"/>
    <g className="pyro-flame">
      <path className="pyro-outer" d="M32 12C38 20 44 26 44 35C44 42 38.6 47 32 47C25.4 47 20 42 20 35C20 29 24 26 26 21C27 25 29 27 30 27C29 22 30 17 32 12Z"/>
      <path className="pyro-core" d="M32 26C35 30 38 33 38 37.5C38 41 35.3 43.5 32 43.5C28.7 43.5 26 41 26 37.5C26 34 29 31 32 26Z"/>
      <ellipse className="pyro-eye" cx="29.2" cy="36.5" rx="1.4" ry="2"/><ellipse className="pyro-eye" cx="34.8" cy="36.5" rx="1.4" ry="2"/>
      <path className="pyro-smile" d="M29.6 40.2Q32 42.2 34.4 40.2"/>
    </g>
    <circle className="pyro-glass" cx="32" cy="31" r="24"/>
    <path className="pyro-shine" d="M17 24a16 16 0 0 1 9-10"/>
  </svg>;
}


export function Pyro({context, prefs, update, catalog, pair}: {
  context: PyroContext; prefs: PyroPrefs; update: (f: (p: PyroPrefs) => PyroPrefs) => void;
  catalog: Catalog; pair: [string, string] | null;
}) {
  const [tip, setTip] = useState<Tip | null>(null);
  const [hold, setHold] = useState(false);
  const [chat, setChat] = useState(false);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chatRef = useRef(chat);
  chatRef.current = chat;
  // Al cambiar de pantalla se cierra la burbuja anterior y, si la de esta pantalla no se ha visto, se ofrece una vez.
  // Con el chat abierto no se superpone ninguna burbuja: la ayuda ya está en la conversación.
  useEffect(() => {
    if (chatRef.current) return;
    const next = nextTip(context, prefsRef.current);
    setTip(next);
    if (next) update(p => markSeen(p, next.id));
  }, [context, update]);
  // RF-52 · La burbuja se cierra sola a los 4 s; mientras el puntero está encima, espera.
  useEffect(() => {
    if (!tip || hold) return;
    const t = window.setTimeout(() => setTip(null), TIP_MS);
    return () => window.clearTimeout(t);
  }, [tip, hold]);
  // Otra vista puede pedir silencio (el inicio, al mostrar el carrusel): burbuja y chat se cierran y Pyro sigue a un toque.
  useEffect(() => {
    const quiet = () => { setTip(null); setChat(false); };
    window.addEventListener('pyros:pyro-cerrar', quiet);
    return () => window.removeEventListener('pyros:pyro-cerrar', quiet);
  }, []);
  if (prefs.hidden) return null;
  const openChat = () => { setTip(null); setChat(true); };
  const closeChat = () => { setChat(false); buttonRef.current?.focus(); };
  const toggle = () => { if (chat) closeChat(); else openChat(); };
  const screenTip = tipFor(context)?.text ?? null;
  // Región viva persistente: existe antes de que cambie el texto, así el lector de pantalla anuncia cada burbuja.
  return <aside className={'pyro' + (prefs.still ? ' is-still' : '') + (tip || chat ? ' is-talking' : '') + (chat ? ' is-chatting' : '')} aria-label="Pyro, ayudante">
    <p className="sr" aria-live="polite">{tip?.text ?? ''}</p>
    {tip && !chat && <div className="pyro-bubble" id="pyro-bubble" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <p>{tip.text}</p>
    </div>}
    {chat && <section className="pyro-chat" id="pyro-chat" role="dialog" aria-modal="false" aria-labelledby="pyro-chat-title"
      onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); closeChat(); } }}>
      <header className="pyro-chat-top">
        <div><h2 id="pyro-chat-title">Pyro</h2><p>Datos NASA con su fuente · sin servidor</p></div>
        <button className="btn quiet icon-only" aria-label="Cerrar" onClick={closeChat}>×</button>
      </header>
      <Suspense fallback={<p className="pyro-loading" role="status">Pyro está cargando los datos de la NASA…</p>}>
        <PyroChat catalog={catalog} pair={pair} tip={screenTip} inputRef={inputRef}/>
      </Suspense>
    </section>}
    <button ref={buttonRef} className="pyro-button" aria-expanded={chat} aria-controls={chat ? 'pyro-chat' : undefined}
      aria-label={chat ? 'Cerrar el chat de Pyro' : 'Abrir el chat de Pyro'} onClick={toggle}><PyroFigure/></button>
  </aside>;
}
