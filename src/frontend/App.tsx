import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import catalogue from '../data/catalog.json';
import { rankEvidence } from '../data/ollama';
import { SimulationLab } from '../sim-engine/SimulationLab';
import { ask, buildRows, comparisonScope, formatReading, normalize } from './research';
import type { Answer, Citation, Experiment, Reading, Reference, Section } from './research';
import { readHistory, savePair } from './notebook';
import type { SavedComparison } from './notebook';
import './console.css';

const records: Experiment[] = catalogue.records;
const ids = new Set(records.map(r => r.id));
type Page = 'research' | 'scientist' | 'simulation';
type Overlay = 'catalog' | 'notebook' | Reference | null;
const heroSource = 'https://www.nasa.gov/image-article/studying-flames-microgravity/';
const names = {research:'Comparador', simulation:'Simulación', scientist:'AI Scientist'};
type IconName = 'chart'|'orbit'|'spark'|'book'|'arrow'|'play'|'layers'|'filter'|'save'|'close'|'out'|'chevron'|'check'|'menu'|'source';
const paths:Record<IconName,string> = {
  chart:'M3 4v16h18M7 15l4-5 4 2 5-7', orbit:'M20 12a8 8 0 1 1-8-8M18 3v6m-3-3h6M3 18l17-9',
  spark:'m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z',
  book:'M5 3h14v17H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 13h14M8 7h7',
  arrow:'M4 12h15m-6-6 6 6-6 6', play:'m7 4 13 8-13 8Z', layers:'m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5m-18 5 9 5 9-5',
  filter:'M4 7h16M7 12h10m-7 5h4',save:'M6 3h12v18l-6-4-6 4Z',close:'m5 5 14 14M19 5 5 19',
  out:'M14 3h7v7m0-7L10 14m-1-9H4v15h15v-5',chevron:'m6 9 6 6 6-6',check:'m3 12 6 6L21 5',menu:'M3 6h18M3 12h18M3 18h18',
  source:'M6 3h8l4 4v14H6Zm7 0v5h5M9 12h6m-6 4h6'
};
function Icon({name,size=17}:{name:IconName;size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
function Logo() {
  return <span className="brand"><svg aria-hidden="true" viewBox="0 0 34 38" width="32" height="36"><path fill="#ff7941" d="m18 1 2 9 5-5 1 9c1 5 7 9 5 15-1 4-4 7-8 8 3-5 1-8-3-12l-2-5c0 6-7 8-7 13 0 2 1 3 2 4C5 35 2 30 3 24 4 16 14 12 18 1Z"/></svg>PYROS</span>;
}
function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=ref.current;dialog?.showModal();return ()=>dialog?.close()},[]);
  return <dialog ref={ref} aria-labelledby="overlay-title" className="py-dialog" onCancel={onClose} onClick={e=>{if(e.target===ref.current){const b=ref.current!.getBoundingClientRect();if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)onClose()}}}>
    <div className="dialog-head"><h2 id="overlay-title">{title}</h2><button aria-label="Cerrar" onClick={onClose} className="icon-only"><Icon name="close"/></button></div>{children}
  </dialog>;
}
function SourceView({record,source}:{record:Experiment;source:Citation}){
  return <div className="padded source-view"><span className="eyebrow">Dato NASA · {record.id}</span><h3>{source.title}</h3><p className="source-locator">{source.locator}</p>
    <h4>Lectura del fragmento</h4><p>{source.excerpt}</p><h4>Alcance de la evidencia</h4><p>{record.limitation}</p>
    <div className="row-actions">{source.localUrl && <a className="btn primary" target="_blank" rel="noreferrer" href={source.localUrl}><Icon name="source"/>Ver página local</a>}<a className="btn quiet" target="_blank" rel="noreferrer" href={source.url}>Original NASA <Icon name="out" size={14}/></a></div></div>;
}
type OpenRef = (rec:Experiment,id?:string)=>void;
function Selector({slot,record,change,open}:{slot:'A'|'B';record:Experiment;change:(id:string)=>void;open:OpenRef}) {
  return <section className={'pair-card slot-'+slot.toLowerCase()}>
    <div className="pair-head"><span className="eyebrow"><i>{slot}</i> Registro {slot}</span><button className="text-link" aria-label={'Abrir fuente de '+record.id} onClick={()=>open(record)}><Icon name="source" size={14}/> Fuente</button></div>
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
  const labels={same:'Igual',different:'Cambió',incomplete:'Sin par',incompatible:'Unidades distintas'};
  return <div className="result-grid"><section className="panel matrix">
    <div className="panel-top"><span className="eyebrow"><Icon name="layers" size={15}/> Matriz experimental</span></div>
    <div className="segment" role="group" aria-label="Datos de la tabla">{(['conditions','observations'] as const).map((s,i)=><button key={s} aria-pressed={section===s} onClick={()=>setSection(s)}>{i?'Observaciones':'Condiciones'}</button>)}</div>
    <div className="table-scroll"><table><caption className="sr">{section==='conditions'?'Condiciones':'Observaciones'} de las corridas seleccionadas</caption><thead><tr><th>Variable</th><th><b className="color-a">A</b> · {a.id}</th><th><b className="color-b">B</b> · {b.id}</th><th>Comparación</th></tr></thead><tbody>{rows.map(r=><tr key={r.key}><th scope="row">{r.label}</th><td><Value rec={a} field={r.a} open={open}/></td><td><Value rec={b} field={r.b} open={open}/></td><td><span className={'relation '+r.relation}>{labels[r.relation]}</span></td></tr>)}</tbody></table></div>
    <div className="matrix-foot">{changed.length ? 'Cambió: '+changed.map(r=>r.label.toLocaleLowerCase('es')).join(', ')+'.' : 'Los campos numéricos con unidades compartidas no muestran diferencias.'}{a.type!==b.type&&<p>{comparisonScope(a,b)}</p>}</div>
  </section><section className="panel readings"><div className="panel-top"><span className="eyebrow"><Icon name="chart" size={15}/> Dato NASA</span></div>
    <h3>{observable?.label ?? 'Observaciones publicadas'}</h3>
    {observable && <div className="bar-chart">{[a,b].map((rec,i)=>{const m=i?observable.b!:observable.a!;return <div key={rec.id} className={'bar-item slot-'+(i?'b':'a')}><header><span>{rec.id}</span><button onClick={()=>open(rec,m.sourceId)}>{m.value} <small>{m.unit}</small></button></header><div className="track"><div style={{width:((Number(m.value)/max)*100)+'%'}}/></div></div>})}</div>}
    {!observable && <p className="body-note">Estas fichas carecen de una medición numérica compartida en la misma unidad.</p>}
    {[a,b].map((r,i)=><div className="observation" key={r.id}><span className={i?'color-b':'color-a'}>{i?'B':'A'}</span><p>{r.summary} <button className="inline-ref" onClick={()=>open(r)} aria-label={'Evidencia de '+r.id}>↗</button></p></div>)}
  </section></div>
}
function Catalog({choose}:{choose:(id:string,slot:'A'|'B')=>void}) {
  const [q,setQ]=useState(''),[fuel,setFuel]=useState(''),[type,setType]=useState(''),[oxy,setOxy]=useState('');
  const options=(arr:string[])=>[...new Set(arr)].sort().map(s=><option key={s} value={s}>{s}</option>);
  const oxygen=(r:Experiment)=>formatReading(r.conditions.find(v=>v.key==='oxygen'));
  const matches=records.filter(r=>(!fuel||r.fuel===fuel)&&(!type||r.type===type)&&(!oxy||oxygen(r)===oxy)&&normalize([r.id,r.title,r.program,r.platform,r.fuel].join(' ')).includes(normalize(q.trim())));
  return <div className="padded"><label className="label">Buscar en el catálogo<input placeholder="ID, misión o material" type="search" value={q} onChange={e=>setQ(e.target.value)}/></label><div className="filters">
    <label className="label">Combustible<select value={fuel} onChange={e=>setFuel(e.target.value)}><option value="">Todos</option>{options(records.map(r=>r.fuel))}</select></label>
    <label className="label">Tipo<select value={type} onChange={e=>setType(e.target.value)}><option value="">Todos</option>{options(records.map(r=>r.type))}</select></label>
    <label className="label">Oxígeno<select value={oxy} onChange={e=>setOxy(e.target.value)}><option value="">Todos</option>{options(records.map(oxygen))}</select></label></div>
    <p className="counter" aria-live="polite">{matches.length} de {records.length} registros</p>{matches.map(r=><div key={r.id} className="catalog-line"><div><strong>{r.id}</strong><p>{r.fuel} · {r.platform}</p></div><div className="row-actions">{(['A','B'] as const).map(slot=><button key={slot} className={'chip slot-'+slot.toLowerCase()} onClick={()=>choose(r.id,slot)} aria-label={'Usar '+r.id+' en registro '+slot}>Usar {slot}</button>)}</div></div>)}
    {!matches.length&&<p>Sin registros para estos filtros. <button className="text-link" onClick={()=>{setQ('');setFuel('');setType('');setOxy('')}}>Limpiar filtros</button></p>}</div>
}
function Scientist({a,b,openRef}:{a:Experiment;b:Experiment;openRef:(r:Reference)=>void}) {
  const [question,setQuestion]=useState(''),[answer,setAnswer]=useState<Answer>(),[asked,setAsked]=useState('');
  const [rankStatus,setRankStatus]=useState(''),[ranking,setRanking]=useState(false);
  const controller=useRef<AbortController | null>(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  function submit(q:string){
    if(!q.trim())return;
    controller.current?.abort();
    setRanking(false);setRankStatus('');setQuestion(q);setAsked(q);setAnswer(ask(q,a,b));
  }
  async function reorder(){
    if (!answer) return;
    controller.current?.abort();
    const current=new AbortController();
    controller.current=current;setRanking(true);setRankStatus('Consultando el modelo local…');
    try {
      const candidates=answer.citations.map(c=>({id:c.recordId+'/'+c.sourceId, excerpt:[a,b].find(r=>r.id===c.recordId)?.sources.find(s=>s.id===c.sourceId)?.excerpt??''}));
      const order=await rankEvidence(asked,candidates,current.signal);
      if (current.signal.aborted) return;
      const sorted=order.flatMap(id=>answer.citations.filter(c=>c.recordId+'/'+c.sourceId===id));
      setAnswer({...answer,citations:sorted});
      setRankStatus('Fuentes ordenadas por pertinencia con Ollama.');
    } catch {if(!current.signal.aborted)setRankStatus('Ollama no está disponible. Conservas todas las fuentes locales.');}
    finally {if(!current.signal.aborted)setRanking(false);}
  }
  return <main id="main" className="scientist wrap"><div className="page-title"><div><span className="eyebrow"><Icon name="spark"/> Interpretación IA · recuperación local</span><h1>AI Scientist</h1><p>Consulta los fragmentos publicados de {a.id} y {b.id}. El motor de búsqueda funciona sin conexión.</p></div></div>
    <section className="panel scientist-box"><span className="eyebrow">Preguntas sobre esta comparación</span><div className="suggestions">{['¿Qué condiciones cambiaron?','¿Qué observaron?','¿Qué presión se registró?','¿Qué limita la comparación?'].map(q=><button className="btn quiet" key={q} onClick={()=>submit(q)}>{q}</button>)}</div>
    <form onSubmit={e=>{e.preventDefault();submit(question)}}><label className="label">Tu pregunta<input maxLength={500} value={question} placeholder="Pregunta por una variable o un resultado…" onChange={e=>setQuestion(e.target.value)}/></label><button className="btn primary" disabled={!question.trim()}>Consultar <Icon name="arrow"/></button></form>
    {answer&&<article className="response" aria-live="polite"><span className="eyebrow">Respuesta sobre los registros</span><h3>{asked}</h3><p>{answer.text}</p><div className="row-actions">{answer.citations.map(c=><button key={c.recordId+c.sourceId} className="btn quiet" onClick={()=>openRef(c)}><Icon name="source"/> {c.recordId} · Fragmento</button>)}</div>
    {answer.citations.length>1&&<button className="text-link" disabled={ranking} onClick={reorder}>Ordenar fuentes con Ollama <Icon name="spark" size={12}/></button>}{rankStatus&&<p className="body-note" role="status">{rankStatus}</p>}</article>}</section></main>
}
export default function App() {
  const initialJury=location.hash==='#jurado'||new URLSearchParams(location.search).has('jurado');
  const [page,setPage]=useState<Page>(initialJury?'simulation':'research'),[jury,setJury]=useState(initialJury);
  const [pair,setPair]=useState<[string,string]>([records[0].id,records[1].id]),[overlay,setOverlay]=useState<Overlay>(null);
  const [history,setHistory]=useState<SavedComparison[]>([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[notice,setNotice]=useState('');
  const interacted=useRef(false);
  useEffect(()=>{let alive=true;readHistory(ids).then(list=>{if(alive){setHistory(list);if(list[0]&&!interacted.current)setPair([list[0].a,list[0].b])}}).catch(()=>{if(alive)setNotice('No se pudo abrir el cuaderno de este navegador.')}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[]);
  const a=records.find(r=>r.id===pair[0])!,b=records.find(r=>r.id===pair[1])!;
  function choose(id:string,slot:'A'|'B'){interacted.current=true;setNotice('');setPair(([l,r])=>slot==='A'?[id,id===r?l:r]:[id===l?r:l,id])}
  function navigate(dest:Page,isJury=false){setJury(isJury);setPage(dest);setOverlay(null);window.scrollTo({top:0});}
  function open(rec:Experiment,sourceId=rec.sources[0]?.id){if(sourceId)setOverlay({recordId:rec.id,sourceId})}
  async function save(){setSaving(true);try{const saved=await savePair(a.id,b.id);setHistory(h=>[saved,...h.filter(v=>v.key!==saved.key)]);setNotice('Comparación guardada en tu cuaderno.')}catch{setNotice('No se pudo guardar la comparación. Comprueba el almacenamiento del navegador.')}finally{setSaving(false)}}
  const sourceRecord=typeof overlay==='object' && overlay ? records.find(r=>r.id===overlay.recordId) : undefined;
  const citation=sourceRecord && typeof overlay==='object' && overlay ? sourceRecord.sources.find(s=>s.id===overlay.sourceId) : undefined;
  return <div className="pyros"><a className="skip" href="#main">Saltar al contenido</a><header className="app-bar"><div className="bar-inner wrap"><button className="logo-btn" aria-label="PYROS, inicio" onClick={()=>navigate('research')}><Logo/></button><nav aria-label="Módulos">{(['research','simulation','scientist'] as const).map((dest,i)=><button key={dest} aria-current={page===dest?'page':undefined} onClick={()=>navigate(dest)}><Icon name={(['chart','orbit','spark'] as const)[i]}/>{names[dest]}</button>)}</nav><button className="notebook-btn" onClick={()=>setOverlay('notebook')}><Icon name="book"/><span>Cuaderno</span>{history.length>0&&<small>{history.length}</small>}</button></div></header>
    {page==='research'&&<main id="main" className="wrap research"><section className="research-hero"><div className="hero-copy"><span className="eyebrow"><span className="pulse"/> Laboratorio de combustión</span><h1>Fuego en <em>microgravedad.</em></h1><p>Compara experimentos de la NASA y descubre qué sucede con una llama cuando cambia la gravedad.</p><button className="btn primary jury" onClick={()=>navigate('simulation',true)}><Icon name="play" size={13}/> Modo jurado <span aria-hidden="true">/</span><small>Predice y comprueba</small></button></div><div className="hero-visual"><img src="./media/flame-design.png" alt="Llama esférica con puntos brillantes de hollín en el experimento Flame Design de la ISS."/><i className="reticle r1"/><i className="reticle r2"/><a href={heroSource} target="_blank" rel="noreferrer">Flame Design · ISS, 2020 · NASA <Icon name="out" size={11}/></a></div></section>
      <div className="section-heading"><div><span className="eyebrow"><span className="micro-rule"/> NASA Research Center</span><h2>Comparador de corridas</h2></div><div className="row-actions"><button className="btn quiet" onClick={()=>setOverlay('catalog')}><Icon name="filter"/> Catálogo <span className="n-count">{records.length}</span></button><button className="btn outline" disabled={loading||saving} onClick={save}><Icon name="save"/>{saving?'Guardando…':'Guardar comparación'}</button></div></div>
      {(notice||loading)&&<p className="notice" role="status">{notice||(loading?'Abriendo cuaderno…':'')}</p>}
      <div className="pair-grid"><Selector slot="A" record={a} change={id=>choose(id,'A')} open={open}/><Selector slot="B" record={b} change={id=>choose(id,'B')} open={open}/></div>
      <Results a={a} b={b} open={open}/>
      <details className="limits" key={pair.join('/')}><summary>Límites de esta comparación</summary><p>{comparisonScope(a,b)}</p>{[a,b].map(r=><p key={r.id}><strong>{r.id}.</strong> {r.limitation}</p>)}</details><div className="footer-nav"><span><span className="pulse"/> Catálogo local · {records.length} registros</span><button className="text-link" onClick={()=>navigate('scientist')}>Consultar con AI Scientist <Icon name="arrow" size={14}/></button></div>
    </main>}
    {page==='scientist'&&<Scientist a={a} b={b} openRef={setOverlay}/>}
    {page==='simulation'&&<main id="main" className="sim-host wrap"><SimulationLab key={jury?'jury':'lab'} jury={jury} onExit={()=>navigate('research')}/></main>}
    {overlay==='catalog'&&<Modal title="Catálogo de experimentos" onClose={()=>setOverlay(null)}><Catalog choose={(id,slot)=>{choose(id,slot);setOverlay(null)}}/></Modal>}
    {overlay==='notebook'&&<Modal title="Cuaderno de comparaciones" onClose={()=>setOverlay(null)}><div className="padded"><p className="body-note">Comparaciones guardadas en este navegador.</p>{loading?<p>Abriendo cuaderno…</p>:history.length?history.map(item=><div key={item.key} className="catalog-line"><div><strong>{item.a} / {item.b}</strong><p>{new Date(item.savedAt).toLocaleString('es-EC')}</p></div><button className="btn quiet" onClick={()=>{interacted.current=true;setPair([item.a,item.b]);navigate('research');setNotice('Comparación recuperada del cuaderno.')}}>Recuperar</button></div>):<p>Aún no hay comparaciones guardadas. Elige dos registros y pulsa «Guardar comparación».</p>}</div></Modal>}
    {sourceRecord&&citation&&<Modal title="Fuente experimental" onClose={()=>setOverlay(null)}><SourceView record={sourceRecord} source={citation}/></Modal>}
  </div>
}
