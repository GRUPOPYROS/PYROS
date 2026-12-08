import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { SimulationLab } from '../sim-engine/SimulationLab';
import { buildRows, comparisonScope, formatReading, RELATION_LABELS } from './research';
import { comparisonToCsv } from './comparisonExport';
import { downloadText } from './download';
import type { Citation, Experiment, Reading, Reference, Section } from './research';
import { useCatalog } from './viewmodels/useCatalog';
import { useComparison } from './viewmodels/useComparison';
import { useScientist } from './viewmodels/useScientist';
import catalogV2 from '../data/catalog.v2.json';
import scenarioData from '../data/scenarios.json';
import type { Catalog, ScenarioSet } from '../data/schema';
import type { ResearchSession } from '../data/sessions';
import { EvidenceTag } from './EvidenceTag';
import { RankingView } from './RankingView';
import { ExplorerView } from './ExplorerView';
import { runsAsExperiments } from '../data/adapter';
import { useServer } from './viewmodels/useServer';
import { AccountView } from './AccountView';
import { ComparisonNotebook } from './ComparisonNotebook';
import { ShareComparison } from './ShareComparison';
import { assignSlot, type Slot } from './viewmodels/comparison.logic';
import { scenarioFromSession, type ScenarioSnapshot } from './viewmodels/ranking.logic';
import { ScientistChat } from './ScientistChat';

import { Icon } from './Icon';
import { BrandMark } from './Brand';
const PsiDataView = lazy(() => import('./PsiDataView'));
// El Centro SI trae el inventario PSI y sus gráficas en su propio fragmento (RF-32).
const CentroView = lazy(() => import('./CentroView'));
// Three.js solo se descarga al abrir el laboratorio 3D (ADR 0008).
const Lab3D = lazy(() => import('../sim-engine/Scene3D'));
const PitchView = lazy(() => import('./PitchView'));
import { Pyro } from './Pyro';
import { Preferences } from './Preferences';
import { usePyroPrefs, useTheme } from './viewmodels/usePreferences';
import type { PyroContext } from './viewmodels/pyro.logic';
import { parseHash, toHash, type Page, type Route } from './viewmodels/inicio.logic';
import { InicioView, type Go } from './InicioView';
import './tokens.css';
import './console.css';

// Validados por test/frontend/schema.test.ts y ranking.test.ts; en el navegador se tipan sin volver a cargar Zod.
const catalog = catalogV2 as Catalog;
const scenarios = scenarioData as ScenarioSet;
const records: Experiment[] = runsAsExperiments(catalog);
const recordIds = new Set(records.map(record => record.id));
type Overlay = 'catalog' | 'notebook' | 'share' | Reference | null;
const heroSource = 'https://www.nasa.gov/image-article/studying-flames-microgravity/';
/** RF-38 · La ruta vive en el hash (#explorar, #datos/FLEX…). Los enlaces antiguos #jurado y ?jurado abren el simulador (RF-42). */
function initialRoute(): Route {
  const route = parseHash(location.hash, recordIds);
  return new URLSearchParams(location.search).has('jurado') ? {...route, page: 'simulation', view3d: false} : route;
}
const names = {research:'Comparar ensayos', centro:'Análisis SI', explorer:'Investigaciones', ranking:'Clasificar evidencia', simulation:'Simulador', scientist:'Consultar IA', datos:'Archivos PSI', cuenta:'Cuenta'};
function Logo() {
  return <span className="brand"><BrandMark/>PYROS</span>;
}
function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=ref.current;dialog?.showModal();return ()=>dialog?.close()},[]);
  return <dialog ref={ref} aria-labelledby="overlay-title" className="py-dialog" onCancel={onClose} onClick={e=>{if(e.target===ref.current){const b=ref.current!.getBoundingClientRect();if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)onClose()}}}>
    <div className="dialog-head"><h2 id="overlay-title">{title}</h2><button aria-label="Cerrar" onClick={onClose} className="icon-only"><Icon name="close"/></button></div>{children}
  </dialog>;
}
function SourceView({record,source}:{record:Experiment;source:Citation}){
  return <div className="padded source-view"><span className="eyebrow"><EvidenceTag kind="DATO PUBLICADO"/> {record.id}</span><h3>{source.title}</h3><p className="source-locator">{source.locator}</p>
    <h4>Lectura del fragmento</h4><p>{source.excerpt}</p><h4>Alcance de la evidencia</h4><p>{record.limitation}</p>
    <div className="row-actions">{source.localUrl && <a className="btn primary" target="_blank" rel="noreferrer" href={import.meta.env.BASE_URL + source.localUrl.slice(1)}><Icon name="source"/>Ver página local</a>}<a className="btn quiet" target="_blank" rel="noreferrer" href={source.url}>Original NASA <Icon name="out" size={14}/></a></div></div>;
}
type OpenRef = (rec:Experiment,id?:string)=>void;
function Selector({slot,record,change,open}:{slot:'A'|'B';record:Experiment;change:(id:string)=>void;open:OpenRef}) {
  return <section className={'pair-card slot-'+slot.toLowerCase()}>
    <div className="pair-head"><span className="eyebrow"><i>{slot}</i> Registro<span className="slot-dup"> {slot}</span></span><button className="text-link" aria-label={'Abrir fuente de '+record.id} onClick={()=>open(record)}><Icon name="source" size={14}/> Fuente</button></div>
    <div className="select-wrap"><select aria-label={'Registro '+slot} value={record.id} onChange={e=>change(e.target.value)}>{records.map(r=><option key={r.id} value={r.id}>{r.id}</option>)}</select><Icon name="chevron"/></div>
    <p className="pair-meta">{record.fuel} <span>·</span> {record.type} <span>·</span> {record.platform}</p>
  </section>
}
function Value({rec,field,open}:{rec:Experiment;field?:Reading;open:OpenRef}) {
  if (!field || field.value == null) return <span className="missing">no reportado</span>;
  return <button className="field-value" title={'Consultar fuente de '+field.label+' en '+rec.id} onClick={()=>open(rec,field.sourceId)}>{formatReading(field)}</button>;
}
function Results({a,b,open}:{a:Experiment;b:Experiment;open:OpenRef}) {
  const [section,setSection]=useState<Section>('conditions');
  const rows=buildRows(a,b,section);
  const observable=buildRows(a,b,'observations').find(row=> row.a?.unit && row.a.unit===row.b?.unit && [row.a,row.b].every(m=>m?.value != null && m.value.trim()!=='' && Number.isFinite(Number(m.value)) && Number(m.value)>=0));
  const max=observable ? Math.max(1,Number(observable.a?.value),Number(observable.b?.value)) : 1;
  const changed=buildRows(a,b,'conditions').filter(r=>r.relation==='different');
  return <div className="result-grid"><section className="panel matrix">
    <div className="panel-top"><span className="eyebrow"><Icon name="layers" size={15}/> Matriz experimental</span></div>
    <div className="segment" role="group" aria-label="Datos de la tabla">{(['conditions','observations'] as const).map((s,i)=><button key={s} aria-pressed={section===s} onClick={()=>setSection(s)}>{i?'Observaciones':'Condiciones'}</button>)}</div>
    <div className="table-scroll"><table><caption className="sr">{section==='conditions'?'Condiciones':'Observaciones'} de las corridas seleccionadas</caption><thead><tr><th>Variable</th><th><b className="color-a">A</b> · {a.id}</th><th><b className="color-b">B</b> · {b.id}</th><th>Comparación</th></tr></thead><tbody>{rows.map(r=><tr key={r.key}><th scope="row">{r.label}</th><td><Value rec={a} field={r.a} open={open}/></td><td><Value rec={b} field={r.b} open={open}/></td><td><span className={'relation '+r.relation}>{RELATION_LABELS[r.relation]}</span></td></tr>)}</tbody></table></div>
    <div className="matrix-foot">{changed.length ? 'Cambió: '+changed.map(r=>r.label.toLocaleLowerCase('es')).join(', ')+'.' : 'Los campos numéricos con unidades compartidas no muestran diferencias.'}{a.type!==b.type&&<p>{comparisonScope(a,b)}</p>}</div>
  </section><section className="panel readings"><div className="panel-top"><span className="eyebrow"><Icon name="chart" size={15}/> <EvidenceTag kind="DATO PUBLICADO"/></span></div>
    <h3>{observable?.label ?? 'Observaciones publicadas'}</h3>
    {observable && <div className="bar-chart">{[a,b].map((rec,i)=>{const m=i?observable.b!:observable.a!;return <div key={rec.id} className={'bar-item slot-'+(i?'b':'a')}><header><span>{rec.id}</span><button onClick={()=>open(rec,m.sourceId)}>{m.value} <small>{m.unit}</small></button></header><div className="track"><div style={{width:((Number(m.value)/max)*100)+'%'}}/></div></div>})}</div>}
    {!observable && <p className="body-note">Estas fichas carecen de una medición numérica compartida en la misma unidad.</p>}
    {[a,b].map((r,i)=><div className="observation" key={r.id}><span className={i?'color-b':'color-a'}>{i?'B':'A'}</span><p>{r.summary} <button className="inline-ref" onClick={()=>open(r)} aria-label={'Evidencia de '+r.id}>↗</button></p></div>)}
  </section></div>
}
const optionList=(values:string[])=>values.map(s=><option key={s} value={s}>{s}</option>);
function Catalog({choose}:{choose:(id:string,slot:'A'|'B')=>void}) {
  const {filters,options,matches,setFilter,clear}=useCatalog(records);
  return <div className="padded"><label className="label">Buscar en el catálogo<input placeholder="ID, misión o material" type="search" value={filters.q} onChange={e=>setFilter('q',e.target.value)}/></label><div className="filters">
    <label className="label">Combustible<select value={filters.fuel} onChange={e=>setFilter('fuel',e.target.value)}><option value="">Todos</option>{optionList(options.fuel)}</select></label>
    <label className="label">Tipo<select value={filters.type} onChange={e=>setFilter('type',e.target.value)}><option value="">Todos</option>{optionList(options.type)}</select></label>
    <label className="label">Oxígeno<select value={filters.oxygen} onChange={e=>setFilter('oxygen',e.target.value)}><option value="">Todos</option>{optionList(options.oxygen)}</select></label></div>
    <p className="counter" aria-live="polite">{matches.length} de {records.length} registros</p>{matches.map(r=><div key={r.id} className="catalog-line"><div><strong>{r.id}</strong><p>{r.fuel} · {r.platform}</p></div><div className="row-actions">{(['A','B'] as const).map(slot=><button key={slot} className={'chip slot-'+slot.toLowerCase()} onClick={()=>choose(r.id,slot)} aria-label={'Usar '+r.id+' en registro '+slot}>Usar {slot}</button>)}</div></div>)}
    {!matches.length&&<p>Sin registros para estos filtros. <button className="text-link" onClick={clear}>Limpiar filtros</button></p>}</div>
}
function Scientist({a,b,openRef,checking=false}:{a:Experiment;b:Experiment;openRef:(r:Reference)=>void;checking?:boolean}) {
  const {question,setQuestion,answer,asked,rankStatus,ranking,submit,reorder}=useScientist(a,b);
  return <main id="main" className="scientist wrap"><div className="page-title"><div><span className="eyebrow"><Icon name="spark"/> Interpretación IA · recuperación local</span><h1>AI Scientist</h1><p>Consulta los fragmentos publicados de {a.id} y {b.id}. El motor de búsqueda funciona sin conexión.</p><p className="body-note" role="status">{checking?'Comprobando el servidor de PYROS…':'Modo sin servidor: recuperación local de v1 sobre el par del comparador. La conversación con memoria y verificación requiere el servidor de PYROS.'}</p></div></div>
    <section className="panel scientist-box"><span className="eyebrow">Preguntas sobre esta comparación</span><div className="suggestions">{['¿Qué condiciones cambiaron?','¿Qué observaron?','¿Qué presión se registró?','¿Qué limita la comparación?'].map(q=><button className="btn quiet" key={q} onClick={()=>submit(q)}>{q}</button>)}</div>
    <form onSubmit={e=>{e.preventDefault();submit(question)}}><label className="label">Tu pregunta<input maxLength={500} value={question} placeholder="Pregunta por una variable o un resultado…" onChange={e=>setQuestion(e.target.value)}/></label><button className="btn primary" disabled={!question.trim()}>Consultar <Icon name="arrow"/></button></form>
    {answer&&<article className="response" aria-live="polite"><span className="eyebrow">Respuesta sobre los registros</span><h3>{asked}</h3><p>{answer.text}</p><div className="row-actions">{answer.citations.map(c=><button key={c.recordId+c.sourceId} className="btn quiet" onClick={()=>openRef(c)}><Icon name="source"/> {c.recordId} · Fragmento</button>)}</div>
    {answer.citations.length>1&&<button className="text-link" disabled={ranking} onClick={reorder}>Ordenar fuentes con Ollama <Icon name="spark" size={12}/></button>}{rankStatus&&<p className="body-note" role="status">{rankStatus}</p>}</article>}</section></main>
}
/** RNF-12 · Si los módulos no caben, la navegación se desplaza: marca hacia qué lado quedan más y deja a la vista el activo. */
function useNavOverflow(active:string){
  const ref=useRef<HTMLElement>(null);
  useEffect(()=>{
    const nav=ref.current;
    if(!nav) return;
    const mark=()=>{const start=nav.scrollLeft>2,end=nav.scrollLeft+nav.clientWidth<nav.scrollWidth-2;if(start&&end)nav.dataset.more='both';else if(start)nav.dataset.more='start';else if(end)nav.dataset.more='end';else delete nav.dataset.more;};
    mark();
    nav.addEventListener('scroll',mark,{passive:true});
    const ro=new ResizeObserver(mark);ro.observe(nav);
    return ()=>{nav.removeEventListener('scroll',mark);ro.disconnect();};
  },[]);
  useEffect(()=>{
    const nav=ref.current,btn=nav?.querySelector<HTMLElement>('[aria-current]');
    if(!nav||!btn||nav.scrollWidth<=nav.clientWidth) return;
    const left=btn.offsetLeft-nav.offsetLeft-(nav.clientWidth-btn.offsetWidth)/2;
    nav.scrollTo({left,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  },[active]);
  return ref;
}
export default function App() {
  const [route,setRoute]=useState<Route>(initialRoute);
  const {page,program}=route,simView=route.view3d?'3d':'2d';
  const [overlay,setOverlay]=useState<Overlay>(null);
  const [restoredScenario,setRestoredScenario]=useState<{key: string; snapshot: ScenarioSnapshot} | null>(null);
  const {pair,a,b,history,loading,saving,notice,choose,restore,save}=useComparison(records, route.comparison);
  const server=useServer();
  const {theme,setTheme}=useTheme(),{prefs:pyroPrefs,update:updatePyro}=usePyroPrefs();
  const navRef=useNavOverflow(page);
  const pyroContext:PyroContext=page==='simulation'&&simView==='3d'?'simulation-3d':page;
  /** Cambia de ruta y la deja en el hash: atrás y adelante del navegador, y los enlaces compartidos, abren el mismo módulo. */
  function show(next:Route,replace=false){const hash=toHash(next);if(location.hash!==hash)window.history[replace?'replaceState':'pushState'](null,'',hash);setRoute(next);}
  const go:Go=(dest,opts={})=>{
    show({page:dest,program:opts.program??'',view3d:!!opts.view3d});
    setRestoredScenario(null);
    setOverlay(null);
    window.scrollTo({top:0});
  };
  const navigate=(dest:Page)=>go(dest);
  const setSimView=(v:'2d'|'3d')=>show({...route,view3d:v==='3d'},true);
  useEffect(()=>{
    const sync=()=>{
      const next=parseHash(location.hash, recordIds);
      setRoute(r=>toHash(r)===toHash(next) && (r.comparison===null)===(next.comparison===null) ? r : next);
      if (next.page !== 'ranking') setRestoredScenario(null);
      setOverlay(null);
    };
    window.addEventListener('hashchange',sync);window.addEventListener('popstate',sync);
    return ()=>{window.removeEventListener('hashchange',sync);window.removeEventListener('popstate',sync);};
  },[]);
  function open(rec:Experiment,sourceId=rec.sources[0]?.id){if(sourceId)setOverlay({recordId:rec.id,sourceId})}
  const sourceRecord=typeof overlay==='object' && overlay ? records.find(r=>r.id===overlay.recordId) : undefined;
  const citation=sourceRecord && typeof overlay==='object' && overlay ? sourceRecord.sources.find(s=>s.id===overlay.sourceId) : undefined;
  function openComparison(item: {a: string; b: string}) {
    restore(item);
    navigate('research');
  }
  function openSavedScenario(session: ResearchSession) {
    const snapshot = scenarioFromSession(session, scenarios);
    if (!snapshot) return false;
    navigate('ranking');
    setRestoredScenario({key: session.key, snapshot});
    return true;
  }
  function chooseRecord(id: string, slot: Slot) {
    choose(id, slot);
    if (route.comparison) show({...route, comparison: assignSlot(pair, id, slot)}, true);
  }
  function shareUrl() {
    const url = new URL(location.href);
    url.search = '';
    url.hash = toHash({page: 'research', program: '', view3d: false, comparison: pair});
    return url.href;
  }
  function downloadComparison() {
    downloadText('pyros-' + a.id + '-' + b.id + '.csv', '\uFEFF' + comparisonToCsv(a, b), 'text/csv;charset=utf-8');
  }
  function focusMain(event: MouseEvent<HTMLAnchorElement>) {
    const main = document.getElementById('main');
    if (!main) return;
    event.preventDefault();
    main.tabIndex = -1;
    main.focus();
  }
  const accountName = server.user?.name || names.cuenta;
  return <div className="pyros" data-page={page}><a className="skip" href="#main" onClick={focusMain}>Saltar al contenido</a><header className="app-bar"><div className="bar-inner wrap"><button className="logo-btn" aria-label="PYROS, inicio" aria-current={page==='inicio'?'page':undefined} onClick={()=>navigate('inicio')}><Logo/></button><nav ref={navRef} aria-label="Módulos">{(['explorer','centro','simulation'] as const).map((dest,i)=><button key={dest} aria-current={(page===dest || dest==='explorer'&&['datos','research'].includes(page) || dest==='centro'&&['ranking','scientist'].includes(page))?'page':undefined} onClick={()=>navigate(dest)}><Icon name={(['layers','spark','orbit'] as const)[i]}/>{names[dest]}</button>)}</nav>
    <div className="bar-tools">
      <a className="bar-account" href="#cuenta" aria-current={page==='cuenta'?'page':undefined} title={accountName}><Icon name="user"/><span>{accountName}</span></a>
      <button className="notebook-btn" title="Cuaderno" onClick={()=>setOverlay('notebook')}><Icon name="book"/><span>Cuaderno</span>{history.length>0&&<small>{history.length}</small>}</button>
      <button className="notebook-btn prefs-btn" popoverTarget="preferencias" aria-label="Preferencias: tema y Pyro" title="Preferencias"><Icon name="sliders"/></button>
    </div>
  </div></header>
    {['explorer','datos','research'].includes(page)&&<nav className="section-nav wrap" aria-label="Herramientas de investigación">{(['explorer','datos','research'] as const).map(dest=><button key={dest} className="btn quiet" aria-current={page===dest?'page':undefined} onClick={()=>navigate(dest)}>{dest==='explorer'?'Ensayos':names[dest]}</button>)}</nav>}
    {['centro','ranking','scientist'].includes(page)&&<nav className="section-nav wrap" aria-label="Herramientas de análisis">{(['centro','ranking','scientist'] as const).map(dest=><button key={dest} className="btn quiet" aria-current={page===dest?'page':undefined} onClick={()=>navigate(dest)}>{names[dest]}</button>)}</nav>}
    {page==='inicio'&&<InicioView catalog={catalog} go={go}/>}
    {page==='pitch'&&<Suspense fallback={<main id="main" className="wrap"><p role="status">Cargando el recorrido…</p></main>}>
      <PitchView catalog={catalog} a={records[0]} b={records[1]}/>
    </Suspense>}
    {page==='research'&&<main id="main" className="wrap research"><section className="research-hero"><div className="hero-copy"><span className="eyebrow"><span className="pulse"/> Laboratorio de combustión</span><h1>Fuego en <em>microgravedad.</em></h1><p>Compara experimentos de la NASA y descubre qué sucede con una llama cuando cambia la gravedad.</p><button className="btn primary" onClick={()=>navigate('centro')}>Analizar esta evidencia <Icon name="arrow"/></button></div><div className="hero-visual"><img src="./media/flame-design.png" alt="Llama esférica con puntos brillantes de hollín en el experimento Flame Design de la ISS."/><i className="reticle r1"/><i className="reticle r2"/><a href={heroSource} target="_blank" rel="noreferrer">Flame Design · ISS, 2020 · NASA <Icon name="out" size={11}/></a></div></section>
      <div className="section-heading"><div><span className="eyebrow"><span className="micro-rule"/> NASA Research Center</span><h2>Comparador de corridas</h2></div><div className="row-actions"><button className="btn quiet" onClick={()=>setOverlay('catalog')}><Icon name="filter"/> Catálogo <span className="n-count">{records.length}</span></button><button className="btn quiet" onClick={()=>setOverlay('share')}>Compartir comparación</button><button className="btn quiet" onClick={downloadComparison}>Descargar CSV</button><button className="btn outline" disabled={loading||saving} onClick={save}><Icon name="save"/>{saving?'Guardando…':'Guardar comparación'}</button></div></div>
      {route.comparison===null&&<p className="notice" role="status">El enlace de comparación no es válido. Elige dos registros para continuar.</p>}
      {(notice||loading)&&<p className="notice" role="status">{notice||(loading?'Abriendo cuaderno…':'')}</p>}
      <div className="pair-grid"><Selector slot="A" record={a} change={id=>chooseRecord(id,'A')} open={open}/><Selector slot="B" record={b} change={id=>chooseRecord(id,'B')} open={open}/></div>
      <Results a={a} b={b} open={open}/>
      <details className="limits" key={pair.join('/')}><summary>Límites de esta comparación</summary><p>{comparisonScope(a,b)}</p>{[a,b].map(r=><p key={r.id}><strong>{r.id}.</strong> {r.limitation}</p>)}</details><div className="footer-nav"><span><span className="pulse"/> Catálogo local · {records.length} registros</span><button className="text-link" onClick={()=>navigate('scientist')}>Consultar con AI Scientist <Icon name="arrow" size={14}/></button></div>
    </main>}
    {page==='centro'&&<Suspense fallback={<main id="main" className="wrap"><p role="status">Cargando el Centro SI…</p></main>}><CentroView key={program} catalog={catalog} scenarios={scenarios} server={server} program={program}/></Suspense>}
    {page==='explorer'&&<ExplorerView key={program} catalog={catalog} program={program} onRestoreScenario={openSavedScenario}/>}
    {page==='ranking'&&<RankingView key={restoredScenario?.key ?? 'plantilla'} catalog={catalog} set={scenarios} server={server} snapshot={restoredScenario?.snapshot}/>}
    {page==='scientist'&&(server.online?<ScientistChat server={server}/>:<Scientist a={a} b={b} openRef={setOverlay} checking={server.checking}/>)}
    {page==='datos'&&<Suspense fallback={<main id="main" className="wrap"><p role="status">Cargando el inventario PSI…</p></main>}><PsiDataView program={program}/></Suspense>}

    {page==='cuenta'&&<AccountView server={server} recordIds={recordIds} onRestore={openComparison}/>}
    {page==='simulation'&&<main id="main" className="sim-host wrap">
      <div className="segment sim-switch" role="group" aria-label="Vista de simulación"><button aria-pressed={simView==='2d'} onClick={()=>setSimView('2d')}>Cámaras 2D</button><button aria-pressed={simView==='3d'} onClick={()=>setSimView('3d')}>Laboratorio 3D</button></div>
      {simView==='2d'?<SimulationLab onExit={()=>navigate('research')}/>
        :<Suspense fallback={<p role="status">Cargando el laboratorio 3D…</p>}><Lab3D catalog={catalog} scenarios={scenarios}/></Suspense>}
    </main>}
    {overlay==='catalog'&&<Modal title="Catálogo de experimentos" onClose={()=>setOverlay(null)}><Catalog choose={(id,slot)=>{chooseRecord(id,slot);setOverlay(null)}}/></Modal>}
    {overlay==='share'&&<Modal title="Compartir comparación" onClose={()=>setOverlay(null)}><ShareComparison href={shareUrl()}/></Modal>}
    {overlay==='notebook'&&<Modal title="Cuaderno de comparaciones" onClose={()=>setOverlay(null)}>
      <ComparisonNotebook key={server.user?.id ?? 'visitor'} history={history} loading={loading} server={server}
        onRestore={openComparison} onAccount={()=>setOverlay(null)}/>
    </Modal>}
    {sourceRecord&&citation&&<Modal title="Fuente experimental" onClose={()=>setOverlay(null)}><SourceView record={sourceRecord} source={citation}/></Modal>}
    <Preferences theme={theme} setTheme={setTheme} prefs={pyroPrefs} update={updatePyro}/>
    <Pyro context={pyroContext} prefs={pyroPrefs} update={updatePyro} catalog={catalog} pair={a && b ? [a.id, b.id] : null}/>
  </div>
}
