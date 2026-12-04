/** Laboratorio 3D (RF-25, RF-30, ADR 0008). Se carga con import() diferido: Three.js no entra en el fragmento principal.
 * Laboratorio completo a escala real (1 unidad = 10 cm) con la llama en volumen calculada por el motor educativo
 * (`lab3d.scene.ts`). La escena solo representa el estado de scene3d.logic.ts y lab3d.logic.ts: cada vista declara su
 * modo y la simulación validada figura como «no disponible». */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Catalog, Run, ScenarioSet } from '../data/schema';
import { EvidenceTag } from '../frontend/EvidenceTag';
import { prefersReducedMotion } from '../frontend/viewmodels/useSimulation';
import { STEPS_PER_SECOND, sampleField } from './model';
import { BODIES, MODE_LABELS, RANGES, editScene, flowArrow, fmt, measurementNumber, gravityArrow, sceneFromRun, sceneFromScenario, toEngineConditions, type BodyId, type EditableKey, type SceneState } from './scene3d.logic';
import { dropletBurn, flameExtent, flamePalette, labEquipment } from './lab3d.logic';
import { buildLab, type LabScene, type ViewId } from './lab3d.scene';

const SNAPSHOT_TICK = 5 * STEPS_PER_SECOND;
/** Tamaño de la muestra respecto al publicado: todo se dibuja a escala real (1 unidad = 10 cm). */
export function sampleNote(sample: SceneState['sample'], run: Run | undefined): string {
  if (sample === 'gota') { const d = measurementNumber(run, 'initialDiameter'); return d ? `gota a escala real de ${fmt(d)} mm (diámetro inicial publicado)` : 'gota esquemática de 2 mm (diámetro no reportado)'; }
  if (sample === 'tejido') { const w = measurementNumber(run, 'sampleWidth'), l = measurementNumber(run, 'sampleLength'); return w && l ? `muestra a escala real de ${fmt(w)} × ${fmt(l)} cm (publicada)` : 'muestra de tejido genérica de 40 × 50 cm (tamaño no reportado)'; }
  return 'vela esquemática de 2 cm de diámetro';
}

/** Campo numérico con borrador local: se puede vaciar y reescribir, y solo un número finito llega a la escena. */
function NumberField({label, field, value, step, placeholder, onCommit}: {label: string; field: keyof typeof RANGES; value: number | null; step: number; placeholder?: string; onCommit: (key: EditableKey, v: number) => void}) {
  const [draft, setDraft] = useState(value === null ? '' : String(value));
  useEffect(() => { setDraft(value === null ? '' : String(value)); }, [value]);
  const r = RANGES[field];
  return <label className="label">{label}<input type="number" min={r.min} max={r.max} step={step} value={draft} placeholder={placeholder}
    onChange={e => { setDraft(e.target.value); const n = e.target.valueAsNumber; if (Number.isFinite(n)) onCommit(field, n); }}/></label>;
}

/** Renderizador por software (SwiftShader, llvmpipe…): se usa el modo de bajo coste. */
function isSoftwareRenderer(renderer: THREE.WebGLRenderer): boolean {
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  return /swiftshader|llvmpipe|software/i.test(name);
}

const VIEW_LABELS: Record<ViewId, string> = {muestra: 'Muestra', camara: 'Cámara', laboratorio: 'Laboratorio'};

function Viewport({state, run, label, onFallback}: {state: SceneState; run: Run | undefined; label: string; onFallback: () => void}) {
  const host = useRef<HTMLDivElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const view = useRef<{renderer: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera; controls: OrbitControls; environment: THREE.Texture | null; lowPower: boolean; dirty: boolean} | null>(null);
  const lab = useRef<LabScene | null>(null);
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const [paused, setPaused] = useState(reduced);
  const clock = useRef({elapsed: reduced ? 2 : 0, paused: reduced});
  clock.current.paused = paused;
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'}); } catch { onFallback(); return; }
    const lowPower = isSoftwareRenderer(renderer);
    renderer.setPixelRatio(lowPower ? 1 : Math.min(2, window.devicePixelRatio));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !lowPower; renderer.shadowMap.type = THREE.PCFShadowMap;
    let environment: THREE.Texture | null = null;
    if (!lowPower) { const pmrem = new THREE.PMREMGenerator(renderer); environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose(); }
    const camera = new THREE.PerspectiveCamera(45, 1, 0.005, 3000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !reduced;
    controls.minDistance = 0.08; controls.maxDistance = 13;
    // La cámara se queda dentro del módulo, delante del rack.
    controls.minAzimuthAngle = -Math.PI * 0.45; controls.maxAzimuthAngle = Math.PI * 0.45;
    controls.maxPolarAngle = Math.PI * 0.62;
    el.append(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    const v = {renderer, camera, controls, environment, lowPower, dirty: true};
    view.current = v;
    const onChange = () => { v.dirty = true; };
    controls.addEventListener('change', onChange);
    const resize = () => { const w = el.clientWidth, h = Math.max(340, Math.round(w * 0.62)); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); v.dirty = true; };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);
    const lost = (e: Event) => { e.preventDefault(); onFallback(); };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    // Render bajo demanda: solo cuando la cámara se mueve o el motor avanza un paso (1/12 s).
    let frame = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!clock.current.paused) clock.current.elapsed += dt;
      controls.update();
      const l = lab.current;
      if (l) {
        const step = l.update(clock.current.elapsed);
        if (step.changed && hud.current) hud.current.textContent = step.hud;
        if (step.changed || v.dirty) { l.frame(camera); renderer.render(l.scene, camera); v.dirty = false; }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame); ro.disconnect();
      controls.removeEventListener('change', onChange);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      controls.dispose(); environment?.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); view.current = null;
    };
  }, [onFallback, reduced]);
  // Cambiar de muestra o de corrida recoloca la cámara; editar un parámetro conserva el punto de vista.
  const framing = `${state.sample}:${state.runId ?? state.scenarioId}`;
  const lastFraming = useRef('');
  const go = useCallback((id: ViewId) => {
    const v = view.current, l = lab.current;
    if (!v || !l) return;
    v.camera.position.set(...l.views[id].position); v.controls.target.set(...l.views[id].target); v.controls.update(); v.dirty = true;
  }, []);
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const l = buildLab(state, run, v.environment, v.lowPower);
    lab.current = l;
    const first = l.update(clock.current.elapsed);
    if (hud.current) hud.current.textContent = first.hud;
    if (lastFraming.current !== framing) { lastFraming.current = framing; go('camara'); }
    v.dirty = true;
    return () => { if (lab.current === l) lab.current = null; l.dispose(); };
  }, [state, run, framing, go]);
  return <div className="scene3d-view">
    <div className="scene3d-stage">
      <div ref={host} className="scene3d-canvas" role="img" aria-label={label}/>
      <div ref={hud} className="scene3d-hud" aria-hidden="true"/>
    </div>
    <div className="row-actions" role="group" aria-label="Punto de vista y reloj">
      {(Object.keys(VIEW_LABELS) as ViewId[]).map(id => <button key={id} className="btn quiet" onClick={() => go(id)}>{VIEW_LABELS[id]}</button>)}
      <button className="btn quiet" aria-pressed={paused} onClick={() => setPaused(p => !p)}>{paused ? 'Reanudar' : 'Pausar'}</button>
      <span className="body-note">Arrastra para girar y usa la rueda para acercar.</span>
    </div>
  </div>;
}

function ParamRow({label, p}: {label: string; p: SceneState['oxygen']}) {
  return <tr><th scope="row">{label}</th><td>{p.value === null ? <span className="missing">no reportado</span> : `${p.value.toLocaleString('es-EC', {maximumFractionDigits: 3})} ${p.unit}`}</td><td><EvidenceTag kind={p.kind}/></td><td className="note">{p.source ?? 'Editado en este escenario'}</td></tr>;
}

export default function Lab3D({catalog, scenarios}: {catalog: Catalog; scenarios: ScenarioSet}) {
  const [origin, setOrigin] = useState(`run:${catalog.runs[0].id}`);
  const base = useMemo(() => {
    const [kind, id] = origin.split(':');
    if (kind === 'run') return sceneFromRun(catalog.runs.find(r => r.id === id)!);
    return sceneFromScenario(scenarios.scenarios.find(s => s.id === id)!, scenarios.sources);
  }, [origin, catalog, scenarios]);
  const [state, setState] = useState(base);
  const [error, setError] = useState('');
  useEffect(() => { setState(base); setError(''); }, [base]);
  // Sin sonda previa: si el navegador no crea el renderizador WebGL o pierde el contexto, `Viewport` pide la tabla.
  const [fallback, setFallback] = useState(false);
  const onFallback = useCallback(() => setFallback(true), []);
  const run = state.runId ? catalog.runs.find(r => r.id === state.runId) : undefined;
  const note = sampleNote(state.sample, run);
  // La plataforma publicada solo describe la corrida en su entorno real (órbita); en otro cuerpo el hábitat es esquemático.
  const platform = run && state.body === 'orbita' ? (catalog.investigations.find(i => i.id === run.investigationId)?.platform ?? 'plataforma no reportada') : 'hábitat esquemático';
  const edit = (key: EditableKey, value: number | BodyId) => { try { setState(s => editScene(s, key, value)); setError(''); } catch (e) { setError((e as Error).message); } };
  const g = gravityArrow(state.gravity.value ?? 0), f = flowArrow(state.flow.value);
  const equipment = labEquipment(state);
  // Descripción accesible con el campo del motor en t = 5 s: no cambia con cada paso de la animación.
  const snapshot = useMemo(() => sampleField(toEngineConditions(state), state.gravity.value ?? 0, SNAPSHOT_TICK), [state]);
  const burn = state.sample === 'gota' ? dropletBurn(run, 0) : null;
  const size = flameExtent(state, run, null), palette = flamePalette(run);
  const label = `Escena 3D: laboratorio completo en ${BODIES[state.body].label}, ${platform}, ${state.sample === 'tejido' ? 'túnel de flujo' : 'cámara de combustión'} con ${note}. ${snapshot.extinguished ? 'Sin llama: oxígeno por debajo del umbral educativo.' : `Llama en volumen del motor educativo, relación alto/ancho ${snapshot.aspect.toFixed(2)} en t = 5 s.`}`;
  return <section className="panel lab3d" aria-labelledby="lab3d-title">
    <div className="panel-top"><h2 id="lab3d-title">Laboratorio 3D</h2>
      <p className="modes" aria-live="polite"><span className={'mode mode-' + state.mode}>{MODE_LABELS[state.mode]}</span> <span className="mode mode-off">{MODE_LABELS.validada}</span></p></div>
    <div className="lab3d-grid">
      <div>
        {fallback ? <p className="notice" role="status">Este navegador no ofrece WebGL: se muestran los parámetros de la escena en tabla. Las cámaras 2D siguen disponibles con Canvas 2D.</p>
          : <Viewport state={state} run={run} label={label} onFallback={onFallback}/>}
        <ul className="legend3d">
          <li><span className="sw sw-g"/> Gravedad: {g.label}</li>
          <li><span className="sw sw-f"/> Flujo de aire: {f.label}</li>
          <li><span className="sw sw-s"/> Escala real, 1 unidad = 10 cm: la barra blanca del banco mide 10 cm{state.sample === 'gota' ? ' y la de junto a la gota, 1 cm' : ''}; {note}.</li>
          <li>Llama en volumen: campo del motor educativo paso a paso (1/12 s), {size.mode === 'revolucion' ? 'girado alrededor del eje vertical' : 'extruido a lo ancho de la muestra'}. Tamaño: {size.note} <EvidenceTag kind={size.kind}/>; {palette.note} <EvidenceTag kind={palette.kind}/>. No es un modelo validado de combustión.</li>
          {burn && <li>Gota: ley d² con la tasa publicada de {fmt(measurementNumber(run, 'burnRate') ?? 0)} mm²/s hasta el diámetro de extinción publicado de {fmt(measurementNumber(run, 'extinctionDiameter') ?? 0)} mm <EvidenceTag kind="DATO PUBLICADO"/>. Dura {fmt(burn.duration)} s; el catálogo publica {fmt(burn.publishedBurnTime ?? 0)} s.</li>}
          {state.sample === 'tejido' && <li>Posición de la llama sobre la muestra y zona quemada: esquemáticas, porque el catálogo no reporta la velocidad de propagación <EvidenceTag kind="SUPUESTO"/>.</li>}
        </ul>
      </div>
      <div className="lab3d-controls">
        <label className="label">Partir de<select value={origin} onChange={e => setOrigin(e.target.value)}>
          <optgroup label="Ensayos publicados (datos)">{catalog.runs.map(r => <option key={r.id} value={`run:${r.id}`}>{r.id} · {r.title}</option>)}</optgroup>
          <optgroup label="Plantillas de escenario (exploratorio)">{scenarios.scenarios.map(s => <option key={s.id} value={`sc:${s.id}`}>{s.name}</option>)}</optgroup>
        </select></label>
        <label className="label">Entorno<select value={state.body} onChange={e => edit('body', e.target.value as BodyId)}>
          {(Object.keys(BODIES) as BodyId[]).map(b => <option key={b} value={b}>{BODIES[b].label} · {gravityArrow(BODIES[b].g).label}</option>)}</select></label>
        <NumberField label="Oxígeno (%)" field="oxygen" value={state.oxygen.value} step={0.5} onCommit={edit}/>
        <NumberField label="Presión (kPa)" field="pressure" value={state.pressure.value} step={0.5} onCommit={edit}/>
        <NumberField label="Flujo de aire (m/s)" field="flow" value={state.flow.value} step={0.05} placeholder="no reportado" onCommit={edit}/>
        {error && <p className="notice" role="alert">{error}</p>}
        <button className="btn quiet" onClick={() => { setState(base); setError(''); }}>Restaurar {base.runId ?? 'plantilla'}</button>
      </div>
    </div>
    <div className="table-scroll"><table className="breakdown"><caption>Parámetros de la escena: {state.title}</caption>
      <thead><tr><th>Parámetro</th><th>Valor</th><th>Origen</th><th>Fuente</th></tr></thead>
      <tbody><ParamRow label="Gravedad" p={state.gravity}/><ParamRow label="Oxígeno" p={state.oxygen}/><ParamRow label="Presión" p={state.pressure}/><ParamRow label="Flujo de aire" p={state.flow}/></tbody></table></div>
    <details><summary>Equipo y sensores ({equipment.length}) · geometría esquemática</summary><ul>{equipment.map(s => <li key={s.id}><EvidenceTag kind={s.kind}/> {s.label}. {s.note}</li>)}</ul></details>
    <p className="body-note">Gráficas del ensayo: {run ? `ninguna tabla experimental PSI de ${run.investigationId} está ingerida todavía (ver «Datos PSI»); cuando se ingiera, sus columnas se podrán graficar desde allí.` : 'una plantilla no tiene tabla experimental.'}</p>
  </section>;
}
