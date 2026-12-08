/** RF-43 · Conversación de Pyro sobre los datos NASA integrados. Se carga en diferido al abrir el chat: el inventario PSI
 * y las tablas ingeridas solo viajan cuando alguien pregunta. Responde en el navegador, sin servidor ni modelo. */
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import inventoryData from '../../data/psi/inventario.json';
import scenarioData from '../data/scenarios.json';
import { parseInventory } from '../data/psi/inventory';
import type { TableRecord } from '../data/psi/ingest';
import { parseScenarioSet, type Catalog } from '../data/schema';
import { EvidenceTag } from './EvidenceTag';
import { answerPyro, pyroData, PYRO_SUGGESTIONS, type PyroAnswer } from './viewmodels/pyroChat.logic';

const inventory = parseInventory(inventoryData);
const scenarios = parseScenarioSet(scenarioData);
const tables: TableRecord[] = Object.values(import.meta.glob<{tablas: TableRecord[]}>('../../data/psi/tablas/*.json', {eager: true, import: 'default'})).flatMap(f => f.tablas);
const MAX_LOG = 40;

type Msg = {id: number; role: 'user'; text: string} | {id: number; role: 'pyro'; answer: PyroAnswer};

export function PyroAnswerView({a}: {a: PyroAnswer}) {
  return <div className={'pyro-msg from-pyro' + (a.status === 'abstencion' ? ' is-abstention' : '')}>
    <p className="pyro-head">{a.text}</p>
    {a.items.length > 0 && <ul className="pyro-items">{a.items.map((it, i) => <li key={i}>
      {it.kind === 'LÍMITE' ? <span className="evidence-tag tag-limite">LÍMITE</span> : <EvidenceTag kind={it.kind}/>} {it.text}
      {it.source && <> <a href={it.source.url} target="_blank" rel="noreferrer" title={it.source.locator} aria-label={`Fuente: ${it.source.title}`}>Fuente</a></>}
    </li>)}</ul>}
    {a.missing.length > 0 && <p className="pyro-missing"><strong>{a.status === 'abstencion' ? 'Haría falta:' : 'Sin dato:'}</strong> {a.missing.join(' ')}</p>}
  </div>;
}

export function usePyroData(catalog: Catalog) {
  return useMemo(() => pyroData(catalog, inventory, tables, scenarios), [catalog]);
}

export default function PyroChat({catalog, pair, tip, inputRef}: {
  catalog: Catalog; pair: [string, string] | null; tip: string | null;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const data = usePyroData(catalog);
  const [log, setLog] = useState<Msg[]>([]);
  const [question, setQuestion] = useState('');
  const memory = useRef<string[]>([]);
  const seq = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);
  // Se monta en diferido al abrir el chat: el foco va al campo cuando ya existe.
  useEffect(() => { inputRef.current?.focus(); }, [inputRef]);
  function send(text: string) {
    if (!text.trim()) return;
    const answer = answerPyro(data, text, {pair, memory: memory.current});
    if (answer.entities.length) memory.current = answer.entities;
    setLog(l => [...l, {id: ++seq.current, role: 'user' as const, text: text.trim()}, {id: ++seq.current, role: 'pyro' as const, answer}].slice(-MAX_LOG));
    setQuestion('');
    // La respuesta nueva queda a la vista; el foco sigue en el campo para encadenar preguntas.
    requestAnimationFrame(() => {
      const box = logRef.current;
      const asked = box?.lastElementChild?.previousElementSibling as HTMLElement | null | undefined;
      if (box && asked) box.scrollTop = asked.offsetTop - 8;
    });
  }
  return <>
    <div className="pyro-log" ref={logRef} role="log" aria-live="polite" aria-label="Conversación con Pyro">
      {tip && <div className="pyro-msg from-pyro"><p>{tip}</p></div>}
      <div className="pyro-msg from-pyro"><p>Pregúntame por las corridas, programas, investigaciones y tablas de la NASA. Solo te digo lo que muestran los datos, con su fuente; no interpreto causas ni riesgos.</p></div>
      {log.map(m => m.role === 'user'
        ? <div key={m.id} className="pyro-msg from-user"><p>{m.text}</p></div>
        : <PyroAnswerView key={m.id} a={m.answer}/>)}
    </div>
    <div className="pyro-suggest" role="group" aria-label="Preguntas sugeridas">
      {PYRO_SUGGESTIONS.map(s => <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>)}
    </div>
    <form className="pyro-form" onSubmit={e => { e.preventDefault(); send(question); }}>
      <label className="sr" htmlFor="pyro-pregunta">Pregunta a Pyro</label>
      <input id="pyro-pregunta" ref={inputRef} value={question} maxLength={500} autoComplete="off" enterKeyHint="send"
        placeholder="¿Qué quieres saber de los datos NASA?" onChange={e => setQuestion(e.target.value)}/>
      <button className="btn primary" type="submit" disabled={!question.trim()}>Enviar</button>
    </form>
  </>;
}
