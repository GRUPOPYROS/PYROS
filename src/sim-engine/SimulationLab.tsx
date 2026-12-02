import { useEffect, useRef, useState } from 'react';
import { FlameViewport } from './FlameViewport';
import { DEFAULT_CONDITIONS, gravity, OXYGEN_LIMIT, OXYGEN_RANGE, samplePair, STEPS_PER_SECOND, validConditions, type Conditions, type Environment, type FramePair } from './model';
import './simulation.css';

const names:Record<Environment,string> = {earth:'Tierra',space:'Microgravedad',moon:'Luna',mars:'Marte'};
const fmt=(n:number,d=2)=>n.toLocaleString('es-EC',{minimumFractionDigits:d,maximumFractionDigits:d});
const choices=['Más alargada','Más redondeada','La misma forma'];
const citation='https://science.nasa.gov/image-detail/amf-grc-1998-c-00485/';
const digits = (value: string): Environment => {
  if (!Object.hasOwn(names,value)) throw new RangeError('Entorno desconocido');
  return value as Environment;
};
interface Snapshot {left:Environment;right:Environment;conditions:Conditions; tick:number;}
const memoryKey='pyros.camera.v1';
function readSnapshot():Snapshot {
  const raw=localStorage.getItem(memoryKey);
  if(!raw) throw new Error('Aún no hay una sesión de cámara guardada en este navegador.');
  const s=JSON.parse(raw) as Snapshot;
  if(!s || !validConditions(s.conditions) || !Number.isSafeInteger(s.tick) || s.tick<0) throw new Error('La sesión guardada no se pudo leer.');
  return {...s,left:digits(s.left),right:digits(s.right)};
}

function useFrames(c:Conditions,a:Environment,b:Environment,running:boolean,speed:number,clock:React.RefObject<number>,epoch:number) {
  const [pair,setPair]=useState<FramePair>(()=>samplePair(c,gravity[a],gravity[b],clock.current));
  useEffect(()=>{
    let alive=true;
    let timer:ReturnType<typeof setTimeout>;
    let worker:Worker|undefined;
    const render=(frame:FramePair)=>{
      if (!alive) return;
      clock.current=frame.tick;setPair(frame);
      if(running) timer=setTimeout(()=>request(frame.tick+1),1000/STEPS_PER_SECOND/speed);
    };
    function request(tick:number) {
      if(!alive) return;
      if(worker) worker.postMessage({conditions:c,left:gravity[a],right:gravity[b],tick});
      else render(samplePair(c,gravity[a],gravity[b],tick));
    }
    try {
      worker=new Worker(new URL('./engine.worker.ts',import.meta.url),{type:'module'});
      worker.onmessage=(event:MessageEvent<FramePair>)=>render(event.data);
      worker.onerror=()=>{worker?.terminate();worker=undefined;request(clock.current);};
    } catch { worker=undefined; }
    request(clock.current);
    return ()=>{alive=false;clearTimeout(timer);worker?.terminate();};
  },[c,a,b,running,speed,clock,epoch]);
  return pair;
}
function Hypothesis({choice,setChoice,reveal}:{choice:number|null;setChoice:(index:number)=>void;reveal:()=>void}){
  return <div className="sim-prediction">
    <div className="sim-kicker"><i/> Hipótesis del jurado</div>
    <h2>¿Cómo cambiará la forma de la llama si solo cambia la gravedad?</h2>
    <p>Del laboratorio terrestre a una cámara en caída libre. Elige la forma que esperas ver en microgravedad.</p>
    <div className="sim-options" aria-label="Predicciones">
      {choices.map((label,i)=><button className={choice===i?'selected':''} aria-pressed={choice===i} key={label} onClick={()=>setChoice(i)}>
        <span className={'sim-diagram variant-'+i} aria-hidden="true"><b/><em/><i/></span>
        <span>{label}</span>
      </button>)}
    </div>
    <button className="sim-primary" disabled={choice===null} onClick={reveal}>Revelar comparación <span aria-hidden="true">→</span></button>
  </div>;
}
function Camera({which,env,field,locked,onChange}:{which:'A'|'B';env:Environment;field:FramePair['left'];locked:boolean;onChange:(e:Environment)=>void}){
  return <article className={'sim-camera camera-'+which} aria-label={'Cámara '+which}>
    <header><span className="sim-channel">{which}</span>
      {locked?<h3>{names[env]}</h3>:<select aria-label={'Entorno '+which} value={env} onChange={e=>onChange(digits(e.target.value))}>{Object.entries(names).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>}
      <span className="sim-gravity">{env==='space'?'≈ 0':fmt(gravity[env])} <small>m/s²</small></span>
    </header>
    <FlameViewport channel={which} field={field} name={names[env]}/>
    {field.extinguished
      ? <div className="sim-telemetry sim-out" role="status"><span>ESTADO</span><strong>Sin llama</strong><em>O₂ &lt; {fmt(OXYGEN_LIMIT,0)} % (umbral educativo)</em></div>
      : <div className="sim-telemetry"><span>ALTO / ANCHO</span><strong>{fmt(field.aspect)}<small>×</small></strong><em>{field.height} × {field.width} celdas</em></div>}
  </article>;
}

export function SimulationLab({jury,onExit}:{jury:boolean;onExit:()=>void}){
  const [choice,setChoice]=useState<number|null>(null);
  const [revealed,setRevealed]=useState(!jury);
  const [running,setRunning]=useState(!jury);
  const [left,setLeft]=useState<Environment>('earth'),[right,setRight]=useState<Environment>('space');
  const [conditions,setConditions]=useState<Conditions>({...DEFAULT_CONDITIONS});
  const [speed,setSpeed]=useState(1),[epoch,setEpoch]=useState(0);
  const [notice,setNotice]=useState('');
  const clock=useRef(jury?0:4*STEPS_PER_SECOND);
  const pair=useFrames(conditions,left,right,running && revealed,speed,clock,epoch);
  const reset=()=>{clock.current=0;setEpoch(e=>e+1);setRunning(false);};
  const reveal=()=>{clock.current=0;setEpoch(e=>e+1);setRevealed(true);setRunning(true);};
  useEffect(()=>{
    if(!revealed) return;
    function shortcuts(e:KeyboardEvent){
      if(e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.repeat || (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,button,a,summary,[contenteditable]'))) return;
      if(e.code==='Space'){e.preventDefault();setRunning(x=>!x);}
      else if(e.key.toLowerCase()==='r'){reset();}
    }
    window.addEventListener('keydown',shortcuts);
    return ()=>window.removeEventListener('keydown',shortcuts);
  },[revealed]);
  const update=(k:keyof Omit<Conditions,'fuel'>,v:number)=>setConditions(c=>({...c,[k]:v}));
  function save(){try{localStorage.setItem(memoryKey,JSON.stringify({left,right,conditions,tick:pair.tick}));setNotice('Sesión de cámara guardada.');}catch{setNotice('El navegador no permitió guardar la sesión.');}}
  function load(){try{const s=readSnapshot();setLeft(s.left);setRight(s.right);setConditions(s.conditions);clock.current=s.tick;setEpoch(e=>e+1);setRunning(false);setNotice('Sesión recuperada en pausa.');}catch(e){setNotice(e instanceof Error ? e.message : 'No se pudo recuperar la sesión.');}}
  return <section className="sim-lab" aria-label="Laboratorio de simulación">
    <div className="sim-heading"><div><div className="sim-kicker"><i/> Simulation Lab</div><h1>{jury?'Predice y comprueba':'Cámara de combustión'}</h1></div>
      <button className="sim-ghost" onClick={onExit}>← Volver al catálogo</button></div>
    {jury && !revealed ? <Hypothesis choice={choice} setChoice={setChoice} reveal={reveal}/> : <>
      <div className="sim-toolbar"><div className="sim-kicker"><i/> Simulación educativa</div><span className="sim-synced">Cámaras sincronizadas</span>
        <time aria-label="Tiempo de simulación">{fmt(pair.tick/STEPS_PER_SECOND,1)} s</time>
        <button onClick={()=>setRunning(x=>!x)}>{running?'Pausar':'Reanudar'}</button><button onClick={reset}>Reiniciar</button>
        <select aria-label="Velocidad de reproducción" value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value="0.5">0,5×</option><option value="1">1×</option><option value="2">2×</option></select></div>
      <div className="sim-cameras"><Camera which="A" env={left} field={pair.left} locked={jury} onChange={setLeft}/><Camera which="B" env={right} field={pair.right} locked={jury} onChange={setRight}/></div>
      <div className="sim-caption"><span>Misma escala · emisión relativa · color por cámara</span><span>Sección de 76 × 128 celdas</span></div>
      {jury?<aside className="sim-evidence">
        <a href={import.meta.env.BASE_URL+'media/candle-gravity.jpg'} aria-label="Ampliar fotografía NASA sin conexión" target="_blank" rel="noreferrer"><img src={import.meta.env.BASE_URL+'media/candle-gravity.jpg'} alt="Fotografía NASA de velas en gravedad terrestre (izquierda) y microgravedad (derecha)"/></a>
        <div><div className="sim-kicker"><i/> Observación NASA · Glenn</div><h2>La llama pierde su punta.</h2>
        <p>En la fotografía, la vela terrestre forma una punta ascendente. En microgravedad, el contorno se redondea. La imagen respalda la tendencia de forma. Las medidas de arriba proceden del motor.</p>
        <a href={citation} target="_blank" rel="noreferrer">Abrir imagen original GRC-1998-C-00485 ↗</a></div>
        <div className="sim-answer"><small>Tu hipótesis</small><b>{choices[choice ?? 0]}</b><button onClick={()=>{reset();setRevealed(false);setChoice(null);}}>Repetir el reto</button></div></aside>:null}
      <details className="sim-controls" open={!jury}><summary>{jury?'Condiciones de ambas cámaras':'Condiciones compartidas'}</summary>
        {jury?<p>Atmósfera de ensayo · 101,3 kPa · 21 % O₂ · 293 K · flujo 0 m/s · fuente tipo mecha. Solo cambia la aceleración efectiva.</p>:<>
        <div className="sim-control-grid">{([
          ['pressure','Presión','kPa',60,125,0.1],['oxygen','Oxígeno','%',OXYGEN_RANGE[0],OXYGEN_RANGE[1],0.5],['temperature','Temperatura','K',260,325,1],['wind','Flujo lateral','m/s',0,0.35,0.01]
        ] as const).map(([k,label,unit,min,max,step])=><label key={k}>{label}<output>{fmt(conditions[k],step>=1?0:step===0.01?2:1)} {unit}</output><input aria-label={label} type="range" min={min} max={max} step={step} value={conditions[k]} onChange={e=>update(k,Number(e.target.value))}/></label>)}</div>
        <div className="sim-storage"><label>Fuente <select aria-label="Perfil de fuente" value={conditions.fuel} onChange={e=>setConditions(c=>({...c,fuel:e.target.value==='gas'?'gas':'wax'}))}><option value="wax">Mecha ideal</option><option value="gas">Emisor de gas ideal</option></select></label><button onClick={save}>Guardar sesión</button><button onClick={load}>Recuperar sesión</button></div>
        <span role="status">{notice}</span></>}</details>
      <p className="sim-limits">Modelo educativo simplificado; no predice incendios reales. La microgravedad se aproxima con 0 m/s² en el marco de la cámara. Luna y Marte representan hábitats con la atmósfera de ensayo.</p>
    </>}
  </section>;
}
