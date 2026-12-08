import { useEffect, useMemo, useRef, useState } from 'react';
import type { Catalog } from '../data/schema';
import { FlameViewport } from '../sim-engine/FlameViewport';
import { DEFAULT_CONDITIONS, gravity, samplePair, STEPS_PER_SECOND } from '../sim-engine/model';
import { EvidenceTag } from './EvidenceTag';
import { PyroAnswerView, usePyroData } from './PyroChat';
import { buildRows, comparisonScope, formatReading, type Experiment } from './research';
import { answerPyro } from './viewmodels/pyroChat.logic';
import type { Go } from './InicioView';

const steps = [
  {label: 'NASA', title: 'Un dato de la NASA', kind: 'DATO PUBLICADO'},
  {label: 'Comparación', title: 'Compara dos corridas', kind: 'DATO PUBLICADO'},
  {label: 'Simulación', title: 'Cambia la gravedad', kind: 'RESULTADO DEL MODELO'},
  {label: 'Pyro', title: 'Pregunta a Pyro', kind: 'INTERPRETACIÓN DE IA'},
  {label: 'Límites', title: 'Qué podemos concluir', kind: 'SUPUESTO'},
] as const;

function Cameras() {
  const frame = useMemo(() => samplePair(DEFAULT_CONDITIONS, gravity.earth, gravity.space, 4 * STEPS_PER_SECOND), []);
  return <div className="pitch-cameras">
    <article className="sim-camera camera-A"><header>Tierra · {gravity.earth} m/s²</header>
      <FlameViewport field={frame.left} channel="A" name="Tierra"/>
    </article>
    <article className="sim-camera camera-B"><header>Microgravedad · {gravity.space} m/s²</header>
      <FlameViewport field={frame.right} channel="B" name="Microgravedad"/>
    </article>
  </div>;
}

function AskPyro({catalog, a, b}: {catalog: Catalog; a: Experiment; b: Experiment}) {
  const data = usePyroData(catalog);
  const question = `¿Cuánto duró ${a.id}?`;
  const answer = answerPyro(data, question, {pair: [a.id, b.id], memory: []});
  return <><p className="pitch-question">{question}</p><PyroAnswerView a={answer}/></>;
}

export default function PitchView({catalog, a, b, go}: {catalog: Catalog; a: Experiment; b: Experiment; go: Go}) {
  const [index, setIndex] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = steps[index];
  const last = index === steps.length - 1;
  const duration = buildRows(a, b, 'observations').find(row => row.key === 'burnTime');
  const source = a.sources.find(s => s.id === duration?.a?.sourceId) ?? a.sources[0];

  useEffect(() => { heading.current?.focus({preventScroll: true}); }, [index]);

  return <main id="main" className="wrap pitch" onKeyDown={event => {
    if (event.target !== heading.current || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    setIndex(Math.max(0, Math.min(steps.length - 1, index + (event.key === 'ArrowRight' ? 1 : -1))));
  }}>
    <h1>PYROS en 90 segundos</h1>
    <ol className="pitch-progress" aria-label="Progreso del recorrido">
      {steps.map((entry, position) => <li key={entry.label} aria-current={position === index ? 'step' : undefined}>{entry.label}</li>)}
    </ol>
    <section className="panel pitch-panel" aria-labelledby="pitch-step">
      <EvidenceTag kind={step.kind}/>
      <h2 id="pitch-step" tabIndex={-1} ref={heading} aria-describedby="pitch-position">{step.title}</h2>
      {index === 0 && <>
        <p>{a.title} · {a.platform}</p>
        <p className="pitch-reading">{duration?.label} · <strong>{formatReading(duration?.a)}</strong></p>
        <p><a className="text-link" href={source.url} target="_blank" rel="noreferrer">Fuente NASA</a> · {source.locator}</p>
      </>}
      {index === 1 && <>
        <p>Compara la duración publicada para cada ensayo FLEX.</p>
        <table className="pitch-table"><caption>{duration?.label}</caption><thead><tr><th scope="col"><span className="color-a">A</span> · {a.id}</th>
          <th scope="col"><span className="color-b">B</span> · {b.id}</th></tr></thead>
          <tbody><tr><td>{formatReading(duration?.a)}</td><td>{formatReading(duration?.b)}</td></tr></tbody>
        </table>
        <p>{comparisonScope(a, b)}</p>
      </>}
      {index === 2 && <>
        <p>El motor usa las mismas condiciones y el mismo instante para ambas cámaras. Solo cambia la gravedad.</p>
        <Cameras/>
        <button className="btn quiet" onClick={() => go('simulation')}>Abrir simulador completo</button>
      </>}
      {index === 3 && <AskPyro catalog={catalog} a={a} b={b}/>}
      {index === 4 && <>
        <p>Las corridas aportan observaciones de laboratorio. La diferencia de forma entre las cámaras sale del modelo de PYROS.</p>
        <p><strong>Modelo educativo simplificado.</strong> Sus resultados no predicen incendios reales ni demuestran que la gravedad explique por sí sola las diferencias entre los ensayos.</p>
      </>}
      <div className="pitch-controls">
        <button className="btn quiet" disabled={index === 0} onClick={() => setIndex(index - 1)}>Anterior</button>
        <span id="pitch-position">Paso {index + 1} de {steps.length}</span>
        {last ? <button className="btn primary" onClick={() => setIndex(0)}>Volver al inicio del recorrido</button>
          : <button className="btn primary" onClick={() => setIndex(index + 1)}>Siguiente</button>}
      </div>
    </section>
  </main>;
}
