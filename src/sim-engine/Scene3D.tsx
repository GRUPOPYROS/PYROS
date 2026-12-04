/** Laboratorio 3D (RF-25, ADR 0008). Se carga con import() diferido: Three.js no entra en el fragmento principal.
 * Geometría procedural; la llama es el campo del motor educativo (model.ts) en t = 5 s, proyectado como textura.
 * La escena solo representa el estado de scene3d.logic.ts: cada vista declara su modo y la simulación validada
 * figura como «no disponible». */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Catalog, Run, ScenarioSet } from '../data/schema';
import { EvidenceTag } from '../frontend/EvidenceTag';
import { prefersReducedMotion } from '../frontend/viewmodels/useSimulation';
import { NX, NY, STEPS_PER_SECOND, sampleField } from './model';
import { BODIES, MODE_LABELS, RANGES, editScene, fabricPlane, flowArrow, fmt, measurementNumber, gravityArrow, sceneFromRun, sceneFromScenario, sensorLayout, toEngineConditions, type BodyId, type EditableKey, type SceneState } from './scene3d.logic';

const SNAPSHOT_TICK = 5 * STEPS_PER_SECOND;
/** 1 unidad de escena = 10 cm. La gota se dibuja con 1 cm de diámetro y el tejido con 10 cm de largo y la proporción
 * publicada (`fabricPlane`): se declara el factor respecto al tamaño publicado de la corrida. */
export function sampleNote(sample: SceneState['sample'], run: Run | undefined): string {
  if (sample === 'gota') { const d = measurementNumber(run, 'initialDiameter'); return d ? `gota ampliada ×${fmt(10 / d)} (diámetro inicial publicado ${fmt(d)} mm)` : 'gota ampliada (diámetro no reportado)'; }
  if (sample === 'tejido') { const w = measurementNumber(run, 'sampleWidth'), l = measurementNumber(run, 'sampleLength'); return w && l ? `muestra reducida ×${fmt(10 / l)} (publicada ${fmt(w)} × ${fmt(l)} cm)` : 'muestra de tejido genérica de 4 × 10 cm (tamaño no reportado)'; }
  return 'fuente esquemática sin tamaño publicado';
}

/** Colorea el campo de emisión (0–255) como una textura RGBA con transparencia. */
function flameTexture(state: SceneState): {texture: THREE.DataTexture; extinguished: boolean; aspect: number} {
  const field = sampleField(toEngineConditions(state), state.gravity.value ?? 0, SNAPSHOT_TICK);
  const rgba = new Uint8Array(NX * NY * 4);
  for (let i = 0; i < NX * NY; i++) {
    const e = field.emission[i] / 255;
    rgba.set([255, Math.round(90 + 150 * e), Math.round(40 + 140 * e * e), Math.round(255 * Math.min(1, e * 1.4))], i * 4);
  }
  const texture = new THREE.DataTexture(rgba, NX, NY, THREE.RGBAFormat);
  texture.flipY = true; texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true;
  return {texture, extinguished: field.extinguished, aspect: field.aspect};
}

function buildScene(state: SceneState, run: Run | undefined) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0d10);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(4, 6, 5); scene.add(sun);
  const body = BODIES[state.body];
  // Entorno: planeta visto desde órbita o suelo del cuerpo.
  if (state.body === 'orbita') {
    const earth = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 32), new THREE.MeshStandardMaterial({color: 0x24508a, roughness: 0.9}));
    earth.position.set(0, -38, -18); scene.add(earth);
  } else {
    const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshStandardMaterial({color: body.color, roughness: 1}));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -1.6; scene.add(ground);
  }
  // Hábitat o vehículo (esquema) y cámara experimental transparente.
  const habitat = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 5, 32, 1, true), new THREE.MeshStandardMaterial({color: 0x8a96a3, wireframe: true, transparent: true, opacity: 0.25}));
  habitat.rotation.z = Math.PI / 2; scene.add(habitat);
  const chamber = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshPhysicalMaterial({color: 0x9cc7e6, transparent: true, opacity: 0.12, roughness: 0.1, depthWrite: false}));
  scene.add(chamber, new THREE.LineSegments(new THREE.EdgesGeometry(chamber.geometry), new THREE.LineBasicMaterial({color: 0x80cced})));
  // Muestra.
  const fabric = fabricPlane(run);
  const sample = state.sample === 'gota'
    ? new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), new THREE.MeshStandardMaterial({color: 0xd9e6f2}))
    : state.sample === 'tejido'
      ? new THREE.Mesh(new THREE.PlaneGeometry(fabric.width, fabric.length), new THREE.MeshStandardMaterial({color: 0xe8dcc2, side: THREE.DoubleSide}))
      : new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 16), new THREE.MeshStandardMaterial({color: 0xefe6d0}));
  if (state.sample === 'mecha') sample.position.y = -0.35;
  scene.add(sample);
  // Llama del motor educativo (billboard con el campo calculado).
  const flame = flameTexture(state);
  if (!flame.extinguished) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9 * NY / NX), new THREE.MeshBasicMaterial({map: flame.texture, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending}));
    // Se dibuja después del vidrio de la cámara (que no escribe profundidad) para que no la oculte.
    plane.position.y = state.sample === 'mecha' ? 0.35 : 0.1; plane.name = 'llama'; plane.renderOrder = 1; scene.add(plane);
  }
  // Vector g (hacia abajo) y flujo (en +x), con longitudes de scene3d.logic.
  const g = gravityArrow(state.gravity.value ?? 0);
  if (g.length > 0) scene.add(new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(1.35, 0.9, 0), g.length, 0xffd166, 0.12, 0.08));
  const f = flowArrow(state.flow.value);
  if (f.length > 0) scene.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-0.95, -0.75, 0.6), f.length, 0x80cced, 0.1, 0.07));
  // Escala: 1 unidad de escena = 10 cm en la cámara.
  const bar = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1, -1.05, 1.05), new THREE.Vector3(0, -1.05, 1.05)]), new THREE.LineBasicMaterial({color: 0xf5f4ee}));
  scene.add(bar);
  for (const s of sensorLayout(state)) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshStandardMaterial({color: 0x9bd8b5}));
    m.position.set(...s.position); m.name = s.id; scene.add(m);
  }
  return {scene, flame};
}

/** Campo numérico con borrador local: se puede vaciar y reescribir, y solo un número finito llega a la escena. */
function NumberField({label, field, value, step, placeholder, onCommit}: {label: string; field: keyof typeof RANGES; value: number | null; step: number; placeholder?: string; onCommit: (key: EditableKey, v: number) => void}) {
  const [draft, setDraft] = useState(value === null ? '' : String(value));
  useEffect(() => { setDraft(value === null ? '' : String(value)); }, [value]);
  const r = RANGES[field];
  return <label className="label">{label}<input type="number" min={r.min} max={r.max} step={step} value={draft} placeholder={placeholder}
    onChange={e => { setDraft(e.target.value); const n = e.target.valueAsNumber; if (Number.isFinite(n)) onCommit(field, n); }}/></label>;
}

function Viewport({state, platform, note, run, onFallback}: {state: SceneState; platform: string; note: string; run: Run | undefined; onFallback: () => void}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<{renderer: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera; controls: OrbitControls} | null>(null);
  const [aspect, setAspect] = useState<number | null>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({antialias: true}); } catch { onFallback(); return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    camera.position.set(2.6, 1.6, 3.4);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !prefersReducedMotion();
    controls.minDistance = 1.5; controls.maxDistance = 12;
    el.append(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    view.current = {renderer, camera, controls};
    const resize = () => { const w = el.clientWidth, h = Math.max(320, Math.round(w * 0.6)); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);
    const lost = (e: Event) => { e.preventDefault(); onFallback(); };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    return () => { ro.disconnect(); renderer.domElement.removeEventListener('webglcontextlost', lost); controls.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); view.current = null; };
  }, [onFallback]);
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const {scene, flame} = buildScene(state, run);
    setAspect(flame.extinguished ? null : flame.aspect);
    let frame = 0;
    const loop = () => { v.controls.update(); v.renderer.render(scene, v.camera); frame = requestAnimationFrame(loop); };
    loop();
    return () => {
      cancelAnimationFrame(frame);
      scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach(x => x.dispose()); });
      flame.texture.dispose();
    };
  }, [state, run]);
  const preset = (p: [number, number, number]) => { const v = view.current; if (v) { v.camera.position.set(...p); v.controls.target.set(0, 0, 0); v.controls.update(); } };
  return <div className="scene3d-view">
    <div ref={host} className="scene3d-canvas" role="img" aria-label={`Escena 3D esquemática: ${BODIES[state.body].label}, ${platform}, cámara experimental con ${note}. ${aspect === null ? 'Sin llama: oxígeno por debajo del umbral educativo.' : `Llama del motor educativo, relación alto/ancho ${aspect.toFixed(2)}.`}`}/>
    <div className="row-actions" role="group" aria-label="Punto de vista">
      <button className="btn quiet" onClick={() => preset([0, 0.4, 4.2])}>Frente</button>
      <button className="btn quiet" onClick={() => preset([4.2, 0.4, 0])}>Lado</button>
      <button className="btn quiet" onClick={() => preset([0.01, 5, 0.01])}>Arriba</button>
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
  const sensors = sensorLayout(state);
  return <section className="panel lab3d" aria-labelledby="lab3d-title">
    <div className="panel-top"><h2 id="lab3d-title">Laboratorio 3D</h2>
      <p className="modes" aria-live="polite"><span className={'mode mode-' + state.mode}>{MODE_LABELS[state.mode]}</span> <span className="mode mode-off">{MODE_LABELS.validada}</span></p></div>
    <div className="lab3d-grid">
      <div>
        {fallback ? <p className="notice" role="status">Este navegador no ofrece WebGL: se muestran los parámetros de la escena en tabla. Las cámaras 2D siguen disponibles con Canvas 2D.</p>
          : <Viewport state={state} platform={platform} note={note} run={run} onFallback={onFallback}/>}
        <ul className="legend3d">
          <li><span className="sw sw-g"/> Gravedad: {g.label}</li>
          <li><span className="sw sw-f"/> Flujo de aire: {f.label}</li>
          <li><span className="sw sw-s"/> Escala: la barra blanca mide 10 cm de la cámara; {note}.</li>
          <li>Llama: campo del motor educativo en t = 5 s (no es un modelo validado de propagación).</li>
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
    <details><summary>Sensores ({sensors.length}) · ubicación esquemática</summary><ul>{sensors.map(s => <li key={s.id}><EvidenceTag kind={s.kind}/> {s.label}. {s.note}</li>)}</ul></details>
    <p className="body-note">Gráficas del ensayo: {run ? `ninguna tabla experimental PSI de ${run.investigationId} está ingerida todavía (ver «Datos PSI»); cuando se ingiera, sus columnas se podrán graficar desde allí.` : 'una plantilla no tiene tabla experimental.'}</p>
  </section>;
}
