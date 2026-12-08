/** RF-49 · Lista de interpretaciones sin servidor: cada frase con su etiqueta, advertencia y base enlazada. */
import { INSIGHT_METHOD, type Insight } from '../data/insights';
import { psiUrl } from '../data/psi/programs';
import { EvidenceTag } from './EvidenceTag';

function Basis({id}: {id: string}) {
  return /^PSI-\d+$/.test(id) ? <a href={psiUrl(id)} target="_blank" rel="noreferrer">{id}</a> : <code>{id}</code>;
}

export function InsightList({items, empty}: {items: Insight[]; empty: string}) {
  return <div className="insights">
    <p className="insight-method"><EvidenceTag kind="INTERPRETACIÓN DE IA"/> {INSIGHT_METHOD}</p>
    {items.length ? <ul className="claims insight-list">{items.map(i => <li key={i.text}>
      {i.text}
      <span className="insight-caveat"><strong>Advertencia:</strong> {i.caveat}</span>
      {i.basis.length > 0 && <span className="insight-basis">Se apoya en: {i.basis.map(id => <Basis key={id} id={id}/>)}</span>}
    </li>)}</ul> : <p className="body-note">{empty}</p>}
  </div>;
}
