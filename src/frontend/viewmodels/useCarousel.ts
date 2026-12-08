/** RF-39 · Carrusel continuo de programas. La lógica (avance, pasos y motivos de pausa) es pura y está probada en
 * inicio.logic.ts; este hook la aplica al DOM: un bucle de requestAnimationFrame mueve la pista con transform, sin
 * estado de React por fotograma. Se detiene con el puntero encima, con foco de teclado, al interactuar, con la pestaña
 * oculta, con el detalle abierto o con la preferencia de movimiento (WCAG 2.2.2). Con movimiento reducido no avanza solo. */
import { useCallback, useEffect, useRef, useState, type FocusEvent, type PointerEvent, type MouseEvent } from 'react';
import { carouselAdvance, carouselRunning, carouselStep, type PauseReason } from './inicio.logic';

const SPEED = 24; // px/s: lento, para leer las tarjetas mientras pasan
const INTERACTION_MS = 4000;
const REDUCED = '(prefers-reduced-motion: reduce)';
const STEP_TRANSITION = 'transform .5s var(--ease-in-out)';

export function useCarousel(count: number) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const offset = useRef(0);
  const metrics = useRef({pitch: 0, loop: 0});
  const settle = useRef<number | null>(null);
  const timer = useRef(0);
  const [reasons, setReasons] = useState<ReadonlySet<PauseReason>>(() => new Set());
  const [reduced, setReduced] = useState(() => typeof matchMedia === 'function' && matchMedia(REDUCED).matches);
  const running = carouselRunning(reasons, reduced);

  const apply = useCallback((animate: boolean) => {
    const track = trackRef.current;
    if (!track) return;
    track.style.transition = animate ? STEP_TRANSITION : 'none';
    track.style.transform = `translate3d(${-offset.current}px,0,0)`;
  }, []);
  const pause = useCallback((reason: PauseReason, on: boolean) => setReasons(prev => {
    if (prev.has(reason) === on) return prev;
    const next = new Set(prev);
    if (on) next.add(reason); else next.delete(reason);
    return next;
  }), []);
  useEffect(() => {
    try { pause('usuario', localStorage.getItem('pyros-carousel-paused') === 'true'); } catch { /* Almacenamiento opcional. */ }
    const on = (event: Event) => pause('usuario', (event as CustomEvent<boolean>).detail);
    window.addEventListener('pyros:carousel-pause', on);
    return () => window.removeEventListener('pyros:carousel-pause', on);
  }, [pause]);
  /** Tocar, arrastrar o pulsar Anterior/Siguiente detiene el avance unos segundos. */
  const interacted = useCallback(() => {
    pause('interaccion', true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => pause('interaccion', false), INTERACTION_MS);
  }, [pause]);

  // Medida: el ancho de un juego de tarjetas (las originales) y el paso entre dos tarjetas. Se rehace al cambiar el tamaño.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const items = track.children;
      if (items.length < count + 1 || count < 1) return;
      const first = items[0] as HTMLElement;
      const loop = (items[count] as HTMLElement).offsetLeft - first.offsetLeft;
      const pitch = count > 1 ? (items[1] as HTMLElement).offsetLeft - first.offsetLeft : loop;
      const old = metrics.current.loop;
      offset.current = loop > 0 ? (old > 0 ? offset.current / old * loop : offset.current) % loop : 0;
      metrics.current = {pitch, loop};
      apply(false);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, [count, apply]);

  useEffect(() => {
    const mq = matchMedia(REDUCED);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    const on = () => pause('oculta', document.visibilityState === 'hidden');
    on();
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, [pause]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Avance continuo. Un fotograma tardío (pestaña en segundo plano, recolección) no produce un salto: dt se acota.
  useEffect(() => {
    if (!running) return;
    let last = performance.now(), id = 0;
    const tick = (now: number) => {
      offset.current = carouselAdvance(offset.current, Math.max(0, Math.min(now - last, 64)), SPEED, metrics.current.loop);
      last = now;
      apply(false);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, apply]);

  /** Anterior/Siguiente: encaja en el borde de una tarjeta. Al dar la vuelta se anima hacia los clones y después se
   * normaliza sin transición, así nunca recorre la pista entera hacia atrás. */
  const step = useCallback((dir: 1 | -1) => {
    const {pitch, loop} = metrics.current;
    if (!pitch || !loop) return;
    interacted();
    const current = settle.current ?? offset.current;
    const target = carouselStep(current % loop, dir, pitch, loop);
    if (reduced) { settle.current = null; offset.current = target; apply(false); return; }
    let to = target;
    if (dir === 1 && target < current % loop) to = target + loop;
    if (dir === -1 && target > current % loop) {
      offset.current = current % loop + loop;
      apply(false);
      void trackRef.current?.offsetWidth; // fija la posición equivalente antes de animar
    }
    offset.current = to;
    settle.current = target;
    apply(true);
  }, [apply, interacted, reduced]);
  const onTransitionEnd = useCallback(() => {
    if (settle.current == null) return;
    offset.current = settle.current;
    settle.current = null;
    apply(false);
  }, [apply]);

  /** Deja a la vista una tarjeta (foco de teclado, selección o retorno del foco). */
  const reveal = useCallback((el: HTMLElement) => {
    const vp = viewportRef.current;
    if (!vp || !metrics.current.loop) return;
    const left = el.offsetLeft, right = left + el.offsetWidth, width = vp.clientWidth, o = offset.current;
    if (left >= o && right <= o + width) return;
    settle.current = null;
    offset.current = left < o ? left : Math.max(0, right - width);
    apply(false);
  }, [apply]);

  const drag = useRef<{x:number;y:number;offset:number;id:number;active:boolean}|null>(null);
  const suppressedUntil = useRef(0);
  const move = useCallback((value:number) => {
    const loop=metrics.current.loop;
    if(!loop)return;
    settle.current=null;
    offset.current=((value%loop)+loop)%loop;
    apply(false);
  },[apply]);
  useEffect(() => {
    const el=viewportRef.current;
    if(!el)return;
    const wheel=(e:WheelEvent)=>{
      if(e.ctrlKey)return;
      const delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?el.clientWidth:1);
      if(!delta)return;
      e.preventDefault(); interacted(); move(offset.current+delta);
    };
    el.addEventListener('wheel',wheel,{passive:false});
    return ()=>el.removeEventListener('wheel',wheel);
  },[move,interacted]);
  const viewportEvents = {
    onPointerEnter: (e: PointerEvent) => { if (e.pointerType === 'mouse') pause('puntero', true); },
    onPointerLeave: (e: PointerEvent) => { if (e.pointerType === 'mouse') pause('puntero', false); },
    onPointerDown: (e: PointerEvent) => { if(e.button!==0)return; interacted(); drag.current={x:e.clientX,y:e.clientY,offset:offset.current,id:e.pointerId,active:false}; },
    onPointerMove: (e: PointerEvent) => {
      const d=drag.current;if(!d)return;
      const dx=e.clientX-d.x,dy=e.clientY-d.y;
      if(!d.active && Math.abs(dy)>Math.abs(dx)+6){drag.current=null;return;}
      if(!d.active && Math.abs(dx)>6){d.active=true;e.currentTarget.setPointerCapture(e.pointerId);}
      if(d.active){e.preventDefault();move(d.offset-dx);suppressedUntil.current=performance.now()+600;}
    },
    onPointerUp: (e: PointerEvent) => {if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);drag.current=null;},
    onPointerCancel: () => {drag.current=null;},
    onClickCapture: (e: MouseEvent) => {if(performance.now()<suppressedUntil.current){e.preventDefault();e.stopPropagation();}},
    // Solo el foco de teclado detiene el carrusel: tras cerrar el detalle con el ratón vuelve a moverse.
    onFocus: (e: FocusEvent) => { if ((e.target as HTMLElement).matches(':focus-visible')) pause('foco', true); },
    onBlur: (e: FocusEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) pause('foco', false); },
  };

  return {
    suppressClick: () => performance.now()<suppressedUntil.current,
    viewportRef, trackRef, running, reduced, reasons, viewportEvents, step, reveal, pause, onTransitionEnd,
    userPaused: reasons.has('usuario'),
    toggleUser: () => pause('usuario', !reasons.has('usuario')),
  };
}
