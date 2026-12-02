import { FlameViewport } from './FlameViewport';
import { EvidenceTag } from '../frontend/EvidenceTag';
import { gravity, OXYGEN_LIMIT, ENGINE_LIMITS, STEPS_PER_SECOND, type Environment, type FramePair } from './model';
import { isEnvironment } from '../frontend/viewmodels/simulation.logic';
import { useSimulation } from '../frontend/viewmodels/useSimulation';
import './simulation.css';

const names:Record<Environment,string> = {earth:'Tierra',space:'Microgravedad',moon:'Luna',mars:'Marte'};
const fmt=(n:number,d=2)=>n.toLocaleString('es-EC',{minimumFractionDigits:d,maximumFractionDigits:d});
const choices=['Más alargada','Más redondeada','La misma forma'];
const citation='https://science.nasa.gov/image-detail/amf-grc-1998-c-00485/';
const digits = (value: string): Environment => {
  if (!isEnvironment(value)) throw new RangeError('Entorno desconocido');
  return value;
};

function Hypothesis({choice,setChoice,reveal}:{choice:number|null;setChoice:(index:number)=>void;reveal:()=>void}){
  return <div className="sim-prediction">
    <div className="sim-kicker"><i/> Hipótesis del jurado</div>
    <h2>¿Cómo cambiará la forma de la llama si solo cambia la gravedad?</h2>
    <p>Del laboratorio terrestre a una cámara en caída libre. Elige la forma que esperas ver en microgravedad.</p>
    <div className="sim-options" role="group" aria-label="Predicciones">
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

/** Vista del Simulation Lab. El estado y las acciones viven en el ViewModel useSimulation. */
export function SimulationLab({jury,onExit}:{jury:boolean;onExit:()=>void}){
  const {choice,setChoice,revealed,running,left,setLeft,right,setRight,conditions,speed,setSpeed,notice,pair,reset,reveal,retry,toggle,update,setFuel,save,load}=useSimulation(jury);
  return <section className="sim-lab" aria-label="Laboratorio de simulación">
    <div className="sim-heading"><div><div className="sim-kicker"><i/> Simulation Lab</div><h1>{jury?'Predice y comprueba':'Cámara de combustión'}</h1></div>
      <button className="sim-ghost" onClick={onExit}>← Volver al catálogo</button></div>
    {jury && !revealed ? <Hypothesis choice={choice} setChoice={setChoice} reveal={reveal}/> : <>
      <div className="sim-toolbar"><div className="sim-kicker"><i/> Simulación educativa</div><EvidenceTag kind="RESULTADO DEL MODELO"/><span className="sim-synced">Cámaras sincronizadas</span>
        <time aria-label="Tiempo de simulación">{fmt(pair.tick/STEPS_PER_SECOND,1)} s</time>
        <button onClick={toggle} aria-keyshortcuts="Space">{running?'Pausar':'Reanudar'}</button><button onClick={reset} aria-keyshortcuts="R">Reiniciar</button>
        <select aria-label="Velocidad de reproducción" value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value="0.5">0,5×</option><option value="1">1×</option><option value="2">2×</option></select></div>
      <div className="sim-cameras"><Camera which="A" env={left} field={pair.left} locked={jury} onChange={setLeft}/><Camera which="B" env={right} field={pair.right} locked={jury} onChange={setRight}/></div>
      <div className="sim-caption"><span>Misma escala · emisión relativa · color por cámara</span><span>Atajos: Espacio pausa o reanuda · R reinicia</span><span>Sección de 76 × 128 celdas</span></div>
      {jury?<aside className="sim-evidence">
        <a href={import.meta.env.BASE_URL+'media/candle-gravity.jpg'} aria-label="Ampliar fotografía NASA sin conexión" target="_blank" rel="noreferrer"><img src={import.meta.env.BASE_URL+'media/candle-gravity.jpg'} alt="Fotografía NASA de velas en gravedad terrestre (izquierda) y microgravedad (derecha)"/></a>
        <div><div className="sim-kicker"><i/> Observación NASA · Glenn</div><h2>La llama pierde su punta.</h2>
        <p>En la fotografía, la vela terrestre forma una punta ascendente. En microgravedad, el contorno se redondea. La imagen respalda la tendencia de forma. Las medidas de arriba proceden del motor.</p>
        <a href={citation} target="_blank" rel="noreferrer">Abrir imagen original GRC-1998-C-00485 ↗</a></div>
        <div className="sim-answer"><small>Tu hipótesis</small><b>{choices[choice ?? 0]}</b><button onClick={retry}>Repetir el reto</button></div></aside>:null}
      <details className="sim-controls" open={!jury}><summary>{jury?'Condiciones de ambas cámaras':'Condiciones compartidas'}</summary>
        {jury?<p>Atmósfera de ensayo · 101,3 kPa · 21 % O₂ · 293 K · flujo 0 m/s · fuente tipo mecha. Solo cambia la aceleración efectiva.</p>:<>
        <div className="sim-control-grid">{([
          ['pressure','Presión','kPa',ENGINE_LIMITS.pressure.min,ENGINE_LIMITS.pressure.max,0.1],['oxygen','Oxígeno','%',ENGINE_LIMITS.oxygen.min,ENGINE_LIMITS.oxygen.max,0.5],['temperature','Temperatura','K',ENGINE_LIMITS.temperature.min,ENGINE_LIMITS.temperature.max,1],['wind','Flujo lateral','m/s',ENGINE_LIMITS.wind.min,ENGINE_LIMITS.wind.max,0.01]
        ] as const).map(([k,label,unit,min,max,step])=>{const text=fmt(conditions[k],step>=1?0:step===0.01?2:1)+' '+unit;return <label key={k}>{label}<output>{text}</output><input aria-label={label} aria-valuetext={text} type="range" min={min} max={max} step={step} value={conditions[k]} onChange={e=>update(k,Number(e.target.value))}/></label>})}</div>
        <div className="sim-storage"><label>Fuente <select aria-label="Perfil de fuente" value={conditions.fuel} onChange={e=>setFuel(e.target.value==='gas'?'gas':'wax')}><option value="wax">Mecha ideal</option><option value="gas">Emisor de gas ideal</option></select></label><button onClick={save}>Guardar sesión</button><button onClick={load}>Recuperar sesión</button></div>
        <span role="status">{notice}</span></>}</details>
      <p className="sim-limits">Cada cámara muestra un <strong>corte vertical</strong> del campo. La luz sale de la capa donde se mezclan combustible y oxígeno, y el interior oscuro es zona rica en combustible. Por eso, en microgravedad, la llama casi esférica se ve en el corte como un anillo; en la foto de la NASA se ve la llama entera. La flotación está prescrita en función de g: la diferencia de forma entre entornos es una consecuencia del modelo, no una medición.</p>
      <p className="sim-limits">Modelo educativo simplificado; no predice incendios reales. La microgravedad se aproxima con 0 m/s² en el marco de la cámara. Luna y Marte representan hábitats con la atmósfera de ensayo.</p>
    </>}
  </section>;
}
