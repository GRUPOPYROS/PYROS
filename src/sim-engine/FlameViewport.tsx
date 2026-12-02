import { useEffect, useRef, useState } from 'react';
import { NX, NY, type Field } from './model';
import { createGpuPainter, createPlanarPainter, type Draw } from './painters';

interface Props {field: Field; channel: 'A' | 'B'; name: string}
export function FlameViewport({field, channel, name}: Props) {
  const accelerated = useRef<HTMLCanvasElement>(null), planar = useRef<HTMLCanvasElement>(null);
  const painter = useRef<Draw | undefined>(undefined);
  const latest = useRef(field);
  const [mode,setMode]=useState('Sección 2D');
  useEffect(() => {latest.current=field;painter.current?.(field);},[field]);
  useEffect(() => {
    const canvas=accelerated.current, fallback=planar.current;
    if (!canvas || !fallback) return;
    const blue=channel==='B';
    function useFallback() {
      if (!canvas || !fallback) return;
      canvas.hidden=true;fallback.hidden=false;setMode('Sección 2D');
      painter.current=createPlanarPainter(fallback,blue);
      painter.current?.(latest.current);
    }
    let gpuView: ReturnType<typeof createGpuPainter>;
    function restore() {
      if (!canvas || !fallback) return;
      gpuView=createGpuPainter(canvas,blue);
      if (!gpuView) {useFallback();return;}
      canvas.hidden=false;fallback.hidden=true;setMode(gpuView.api==='webgl2'?'Volumen WebGL 2':'Volumen WebGL');painter.current=gpuView.draw;
      painter.current(latest.current);
    }
    function lost(event: Event){event.preventDefault();useFallback();}
    canvas.addEventListener('webglcontextlost',lost);
    canvas.addEventListener('webglcontextrestored',restore);
    restore();
    return () => {
      canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restore);
      gpuView?.dispose();painter.current=undefined;
    };
  },[channel]);
  return <div className="sim-field" role="img" aria-label={field.extinguished ? `Sin llama en ${name}: oxígeno por debajo del umbral educativo.` : `Llama simulada de ${name}. Relación alto sobre ancho ${field.aspect.toFixed(2)}.`}>
    <span className="sim-sensor">{mode}</span><span className="sim-cross" aria-hidden="true">+</span>
    <canvas ref={accelerated} width={NX*4} height={NY*4} aria-hidden="true" />
    <canvas ref={planar} width={NX} height={NY} aria-hidden="true" hidden />
    <div className="sim-ruler" aria-hidden="true"/><div className="sim-xruler" aria-hidden="true"/>
  </div>;
}
