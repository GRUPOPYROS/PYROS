/** Página de inicio «Órbita» (RF-37 a RF-41). Logotipo animado, accesos a análisis, datos y simulador, carrusel
 * continuo de los 12 programas del inventario PSI con previsualización y detalle, y los tres módulos de análisis.
 * Solo muestra campos reales: el inventario PSI y las corridas del catálogo; lo que falta se lee «no reportado». */
import { useEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import inventoryData from '../../data/psi/inventario.json';
import manifestData from '../../data/psi/manifest.json';
import type { Inventory, Manifest } from '../data/psi/inventory';
import type { ProgramId } from '../data/psi/programs';
import type { Catalog } from '../data/schema';
import { BrandMark } from './Brand';
import { EvidenceTag } from './EvidenceTag';
import { Icon } from './Icon';
import { NOT_REPORTED, previewOf, programCards, psiUrl, type Page, type ProgramCard } from './viewmodels/inicio.logic';
import { useCarousel } from './viewmodels/useCarousel';

// Validados con Zod en test/frontend/inicio.test.ts y centro.test.ts; aquí se tipan sin cargar Zod en el fragmento inicial.
const inventory = inventoryData as unknown as Inventory;
const manifest = manifestData as unknown as Manifest;
const heroSource = 'https://www.nasa.gov/image-article/studying-flames-microgravity/';
const HOVER_DELAY = 200;

export interface Go { (dest: Page, opts?: {program?: '' | ProgramId; view3d?: boolean}): void }
const quietPyro = () => window.dispatchEvent(new Event('pyros:pyro-cerrar'));
const smooth = (): ScrollBehavior => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
const clip = (text: string, max: number) => text.length <= max ? text : text.slice(0, text.lastIndexOf(' ', max)) + '…';
const Missing = ({value}: {value: string}) => value === NOT_REPORTED ? <span className="missing">{value}</span> : <>{value}</>;

function CardBody({c}: {c: ProgramCard}) {
  return <>
    <span className="prog-top"><span className="prog-id">{c.id}</span><span className={'prog-dot' + (c.runs ? ' on' : '')} aria-hidden="true"/></span>
    <span className="prog-name">{c.name}</span>
    <span className={'prog-sub' + (c.subarea ? '' : ' missing')}>{c.subarea ?? NOT_REPORTED}</span>
    <span className={'prog-status' + (c.runs ? ' has-runs' : '')}>{c.status}</span>
  </>;
}

/** Barras de investigaciones PSI por programa (dato del inventario, no una estimación). */
function InventoryBars() {
  const rows = inventory.programas.map(p => ({id: p.id, n: inventory.investigaciones.filter(i => i.programa === p.id).length}));
  const max = Math.max(...rows.map(r => r.n));
  return <svg className="modulo-bars" viewBox={`0 0 250 ${rows.length * 15}`} role="img" aria-label={'Investigaciones PSI por programa: ' + rows.map(r => `${r.id} ${r.n}`).join(', ')}>
    {rows.map((r, i) => <g key={r.id} transform={`translate(0 ${i * 15})`}>
      <text x="0" y="11">{r.id}</text>
      <rect x="62" y="4" height="8" rx="1.5" width={Math.max(4, r.n / max * 150)} className={r.id === 'FLEX' || r.id === 'SAFFIRE' ? 'in-pyros' : undefined}/>
      <text x={68 + r.n / max * 150} y="11" className="bar-n">{r.n}</text>
    </g>)}
  </svg>;
}

export function InicioView({catalog, go}: {catalog: Catalog; go: Go}) {
  const cards = useMemo(() => programCards(inventory, catalog, manifest), [catalog]);
  const car = useCarousel(cards.length);
  const [selected, setSelected] = useState<ProgramId | null>(null);
  const [preview, setPreview] = useState<{id: ProgramId; left: number; top: number; width: number} | null>(null);
  const sectionRef = useRef<HTMLElement>(null), regionRef = useRef<HTMLDivElement>(null), detailRef = useRef<HTMLElement>(null);
  const hoverTimer = useRef(0), leaveTimer = useRef(0), quietFocus = useRef(false);
  const sel = cards.find(c => c.id === selected) ?? null;
  const shown = cards.find(c => c.id === preview?.id) ?? null;
  const {pause, viewportRef} = car;

  useEffect(() => { pause('detalle', !!selected); }, [selected, pause]);
  useEffect(() => () => { window.clearTimeout(hoverTimer.current); window.clearTimeout(leaveTimer.current); }, []);
  // Pyro calla cuando el carrusel entra en pantalla: su burbuja no tapa las tarjetas ni sus controles (RNF-12).
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) quietPyro(); }, {threshold: 0.2});
    io.observe(el);
    return () => io.disconnect();
  }, [viewportRef]);
  // Al abrir el detalle, el foco pasa al panel y en pantallas pequeñas se desplaza hasta él.
  useEffect(() => {
    const panel = detailRef.current;
    if (!selected || !panel) return;
    panel.focus({preventScroll: true});
    panel.scrollIntoView({behavior: smooth(), block: 'nearest'});
  }, [selected]);

  const cardButton = (id: ProgramId) => car.trackRef.current?.querySelector<HTMLButtonElement>(`button[data-programa="${id}"]`) ?? null;
  const place = (el: HTMLElement, id: ProgramId) => {
    const region = regionRef.current;
    if (!region) return;
    const r = el.getBoundingClientRect(), box = region.getBoundingClientRect();
    const width = Math.min(360, box.width);
    setPreview({id, width, top: r.bottom - box.top + 10, left: Math.max(0, Math.min(r.left - box.left, box.width - width))});
  };
  const closePreview = () => { window.clearTimeout(hoverTimer.current); setPreview(null); };
  const select = (id: ProgramId) => {
    closePreview();
    quietPyro();
    setSelected(id);
    const btn = cardButton(id);
    if (btn) car.reveal(btn);
  };
  const closeDetail = () => {
    const id = selected;
    setSelected(null);
    const btn = id && cardButton(id);
    if (!btn) return;
    quietFocus.current = true;
    btn.focus({preventScroll: true});
    btn.scrollIntoView({behavior: smooth(), block: 'nearest'});
  };

  const hoverIn = (e: PointerEvent<HTMLElement>, id: ProgramId) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(leaveTimer.current);
    window.clearTimeout(hoverTimer.current);
    const el = e.currentTarget;
    hoverTimer.current = window.setTimeout(() => place(el, id), HOVER_DELAY);
  };
  const hoverOut = () => {
    window.clearTimeout(hoverTimer.current);
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => setPreview(null), 160);
  };
  const focusIn = (e: FocusEvent<HTMLElement>, id: ProgramId) => {
    const el = e.currentTarget;
    if (quietFocus.current) { quietFocus.current = false; return; }
    if (!el.matches(':focus-visible')) return;
    car.reveal(el);
    place(el, id);
  };
  const focusOut = (e: FocusEvent<HTMLElement>) => {
    if (!(e.relatedTarget instanceof Node && document.getElementById('programa-preview')?.contains(e.relatedTarget))) closePreview();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    if (preview) { closePreview(); return; }
    if (selected) { e.preventDefault(); closeDetail(); }
  };
  // Los clones son inertes: un clic sobre uno llega a la pista y selecciona el programa original que representa.
  const onTrackClick = (e: MouseEvent<HTMLUListElement>) => {
    if (e.target !== e.currentTarget) return;
    const clone = [...e.currentTarget.querySelectorAll<HTMLElement>('li[inert]')].find(li => {
      const r = li.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    const id = clone?.dataset.programa as ProgramId | undefined;
    if (id) select(id);
  };

  const p = shown && previewOf(shown);
  const d = sel && previewOf(sel);
  return <main id="main" className="inicio">
    <section className="orbita-hero wrap" aria-labelledby="inicio-titulo">
      <div className="orbita-copy">
        <p className="home-eyebrow">Laboratorio de combustión espacial</p>
        <h1 id="inicio-titulo" className="orbita-word"><span className="orbita-mark"><span className="orbita-glow" aria-hidden="true"/><BrandMark className="orbita-flame" width={64} height={72}/></span>PYROS</h1>
        <p className="orbita-lead">Investiga cómo arde una llama en microgravedad con ensayos de la NASA y un simulador interactivo.</p>
        <div className="orbita-actions">
          <button className="btn primary" onClick={() => go('pitch')}><Icon name="play"/> Recorrido de 90 segundos</button>
          <button className="btn quiet" onClick={() => go('explorer')}><Icon name="layers"/> Explorar investigaciones</button>
          <button className="btn quiet" onClick={() => go('simulation')}><Icon name="orbit"/> Abrir simulador</button>
        </div>
        <dl className="orbita-facts">
          <div><dt>Ensayos comparables</dt><dd>{catalog.runs.length}</dd></div>
          <div><dt>Programas catalogados</dt><dd>{inventory.programas.length}</dd></div>
          <div><dt>Investigaciones PSI</dt><dd>{inventory.investigaciones.length}</dd></div>
        </dl>
      </div>

    </section>

    <div className="research-steps wrap" aria-label="Cómo usar PYROS"><p><strong>01 · Explora</strong><span>Encuentra estudios y consulta sus fuentes.</span></p><p><strong>02 · Compara</strong><span>Revisa condiciones y resultados publicados.</span></p><p><strong>03 · Interpreta</strong><span>Obtén hallazgos con citas y límites claros.</span></p></div>
    <section ref={sectionRef} className={'programas wrap' + (sel ? ' has-detail' : '')} aria-labelledby="programas-titulo" aria-roledescription="carrusel" onKeyDown={onKey} onPointerDown={() => {quietPyro(); closePreview();}} onWheel={closePreview} onFocus={quietPyro}>
      <div className="programas-head">
        <div>
          <h2 id="programas-titulo">Datos de combustión</h2>
          <p><EvidenceTag kind="DATO PUBLICADO"/> {cards.length} programas del inventario PSI. Cada tarjeta dice si sus corridas ya están en PYROS.</p>
        </div>
        <button className="text-link" onClick={() => go('datos')}>Ver catálogo <Icon name="arrow"/></button>
      </div>
      <div ref={regionRef} className="programas-region" data-estado={car.running ? 'en-marcha' : 'en-pausa'}>
        <button className="carousel-side prev" aria-label="Programa anterior" onClick={() => car.step(-1)}><Icon name="prev"/></button>
        <button className="carousel-side next" aria-label="Programa siguiente" onClick={() => car.step(1)}><Icon name="next"/></button>
        <div ref={car.viewportRef} className="programas-viewport" {...car.viewportEvents}>
          <ul ref={car.trackRef} className="programas-track" onTransitionEnd={car.onTransitionEnd} onClick={onTrackClick}>
            {cards.map(c => <li key={c.id}>
              <button type="button" className={'prog-card' + (selected === c.id ? ' is-selected' : '')} data-programa={c.id}
                aria-expanded={selected === c.id} aria-controls={selected === c.id ? 'programa-detalle' : undefined}
                aria-describedby={preview?.id === c.id ? 'programa-preview' : undefined}
                onClick={() => { if (!car.suppressClick()) select(c.id); }} onPointerEnter={e => hoverIn(e, c.id)} onPointerLeave={hoverOut}
                onFocus={e => focusIn(e, c.id)} onBlur={focusOut}><CardBody c={c}/></button>
            </li>)}
            {cards.map(c => <li key={'clon-' + c.id} className="is-clone" data-programa={c.id} aria-hidden="true" inert><div className="prog-card"><CardBody c={c}/></div></li>)}
          </ul>
        </div>
        {shown && p && preview && <div id="programa-preview" className="prog-preview" style={{left: preview.left, top: preview.top, width: preview.width}}
          onPointerEnter={() => window.clearTimeout(leaveTimer.current)} onPointerLeave={hoverOut}>
          <p className="prog-preview-id">{shown.id} <EvidenceTag kind="DATO PUBLICADO"/></p>
          <h3>{p.name}</h3>
          <dl>
            <dt>Investigaciones</dt><dd>{p.investigations}</dd>
            <dt>Plataforma</dt><dd><Missing value={p.platform}/></dd>
            <dt>Fechas</dt><dd><Missing value={p.dates}/></dd>
            <dt>Datos</dt><dd>{p.data}</dd>
          </dl>
          <p className="prog-preview-obj"><Missing value={p.objective === NOT_REPORTED ? p.objective : clip(p.objective, 170)}/></p>
          <p className="prog-preview-links">{p.links.map(l => <a key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.label} <Icon name="out" size={11}/></a>)}</p>
        </div>}
      </div>
      <p className="sr" aria-live="polite">{sel ? `Detalle de ${sel.id} abierto debajo del carrusel.` : ''}</p>
      {sel && d && <section ref={detailRef} id="programa-detalle" className="panel prog-detail" tabIndex={-1} aria-labelledby="programa-detalle-titulo">
        <div className="prog-detail-head">
          <div>
            <h3 id="programa-detalle-titulo"><span>{sel.id}</span> {sel.name}</h3>
            <p className="prog-detail-meta"><EvidenceTag kind="DATO PUBLICADO"/> <Missing value={sel.subarea ?? NOT_REPORTED}/> · <Missing value={d.platform}/> · <Missing value={d.dates}/></p>
          </div>
          <button className="btn quiet" onClick={closeDetail}><Icon name="close" size={15}/> Cerrar detalle</button>
        </div>
        <p className="prog-detail-obj"><Missing value={d.objective}/></p>
        <p className="prog-detail-data"><strong>{d.investigations}</strong> · {d.data}</p>
        <div className="row-actions">
          {sel.runs > 0 && <button className="btn primary" onClick={() => go('explorer', {program: sel.id})}><Icon name="layers"/> Ver sus corridas en el Explorador</button>}
          {sel.runs > 1 && <button className="btn outline" onClick={() => go('centro', {program: sel.id})}><Icon name="grid"/> Comparar sus corridas en el Centro SI</button>}
          <button className="btn quiet" onClick={() => go('datos', {program: sel.id})}><Icon name="data"/> Ver en Datos PSI</button>
        </div>
        {!sel.runs && <p className="body-note">Programa inventariado: sus datos aún no están ingeridos en PYROS, así que no tiene corridas que explorar ni comparar.</p>}
        <h4>Investigaciones PSI</h4>
        <ul className="prog-invs">{sel.investigations.map(i => <li key={i.psiId}>
          <span>{i.title}</span>
          <span className="row-actions"><a className="text-link" href={psiUrl(i.psiId)} target="_blank" rel="noreferrer">{i.psiId} en PSI <Icon name="out" size={12}/></a><a className="text-link" href={'https://doi.org/' + i.doi} target="_blank" rel="noreferrer">DOI {i.doi} <Icon name="out" size={12}/></a></span>
        </li>)}</ul>
      </section>}
    </section>

    <section className="orbita-modulos wrap" aria-labelledby="modulos-titulo">
      <h2 id="modulos-titulo">De la investigación a la comprensión</h2>
      <div className="modulos-grid">
        <article className="panel modulo laboratory-feature">
          <div className="laboratory-copy">
            <EvidenceTag kind="RESULTADO DEL MODELO"/>
            <h3>Laboratorio de simulación</h3>
            <p>Una misma llama. Distintas condiciones. Explora la gravedad y la atmósfera con dos cámaras sincronizadas o entra al laboratorio 3D.</p>
            <div className="lab-environments" aria-label="Entornos del simulador"><span>Tierra</span><span>ISS</span><span>Luna</span><span>Marte</span></div>
            <div className="row-actions"><button className="btn primary" onClick={() => go('simulation', {view3d: true})}>Abrir el laboratorio 3D <Icon name="arrow" size={15}/></button><button className="text-link" onClick={() => go('simulation')}>Cámaras 2D</button></div>
            <p className="lab-caption">Modelo educativo · advección y difusión. Fotografía NASA con partículas animadas ilustrativas; no representan mediciones.</p>
          </div>
      <div className="orbita-visual lab-orbit">
        <svg className="orbita-rings" viewBox="0 0 400 400" aria-hidden="true">
          <circle cx="200" cy="200" r="196"/><circle cx="200" cy="200" r="150" className="dash"/><circle cx="200" cy="200" r="104"/>
          <circle cx="396" cy="200" r="4" className="node a"/><circle cx="94" cy="306" r="3.5" className="node b"/><circle cx="200" cy="96" r="3" className="node"/>
        </svg>
        <div className="orbita-screen"><img src="./media/flame-design.png" alt="Llama esférica con puntos brillantes de hollín en el experimento Flame Design de la ISS."/><span className="orbita-particles" aria-hidden="true">{Array.from({length: 36}, (_, i) => <i key={i} style={{left: `${18 + (i * 17 % 65)}%`, top: `${25 + (i * 23 % 53)}%`, animationDelay: `${-i * .37}s`, animationDuration: `${3 + i % 5}s`}}/>)}</span></div>
        <a href={heroSource} target="_blank" rel="noreferrer">Flame Design · ISS, 2020 · NASA <Icon name="out" size={11}/></a>
      </div>
        </article>
        <article className="panel modulo">
          <svg className="modulo-visual rings" viewBox="0 0 200 120" aria-hidden="true">
            <circle cx="100" cy="60" r="54"/><circle cx="100" cy="60" r="34"/><circle cx="100" cy="60" r="14" className="core"/>
            {catalog.runs.map((r, i) => { const t = i / catalog.runs.length * Math.PI * 2; return <circle key={r.id} className="run" cx={100 + Math.cos(t) * 54} cy={60 + Math.sin(t) * 54} r="4"/>; })}
          </svg>
          <EvidenceTag kind="INTERPRETACIÓN DE IA"/>
          <h3>Pregunta a la evidencia</h3>
          <p>Responde sobre las {catalog.runs.length} corridas con fragmentos citados. Si ninguna fuente respalda la pregunta, dice que no hay evidencia suficiente.</p>
          <div className="row-actions"><button className="btn primary" onClick={() => go('scientist')}>Preguntar al AI Scientist <Icon name="arrow" size={15}/></button></div>
        </article>
        <article className="panel modulo">
          <div className="modulo-visual"><InventoryBars/></div>
          <EvidenceTag kind="DATO PUBLICADO"/>
          <h3>Resume, clasifica e interpreta</h3>
          <p>Una selección de corridas coordina tabla, gráficas, clasificaciones y resumen. Incluye las tablas experimentales PSI ingeridas, graficadas sin servidor.</p>
          <div className="row-actions"><button className="btn primary" onClick={() => go('centro')}>Abrir análisis SI <Icon name="arrow" size={15}/></button></div>
        </article>
      </div>
    </section>
  </main>;
}
