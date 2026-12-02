import { useEffect, useRef, useState } from 'react';
import { NX, NY, type Field } from './model';

const vertexSource = `attribute vec2 pos;
varying vec2 uv;
void main(){ uv = vec2((pos.x+1.)*.5,(1.-pos.y)*.5); gl_Position = vec4(pos,0.,1.); }`;
const fragmentSource = `precision mediump float;
varying vec2 uv;
uniform sampler2D field;
uniform float channel;
void main(){
  // Integrate a short stack of attenuated depth samples along each ray.
  // The luminous section rotates about its vertical axis into a display volume.
  float x = (uv.x-.5)*2.;
  float side = smoothstep(-.12,.12,x);
  float optical = 0.;
  float edge = texture2D(field,uv).r;
  for(int i=0;i<12;i++){
    float z=(float(i)+.5)/12.;
    float radial=sqrt(x*x+z*z);
    if(radial < .99){
      float e=mix(texture2D(field,vec2(.5-.5*radial,uv.y)).r,
                  texture2D(field,vec2(.5+.5*radial,uv.y)).r,side);
      optical+=e*.14;
    }
  }
  float intensity=clamp(.73*optical+.48*edge,0.,1.);
  vec3 tint=mix(vec3(1.,.31,.075),vec3(.09,.62,1.),channel);
  vec3 core=mix(vec3(1.,.91,.54),vec3(.64,.96,1.),channel);
  vec3 rgb=mix(tint,core,smoothstep(.40,1.,intensity));
  gl_FragColor=vec4(rgb,clamp(pow(intensity,.85)*1.16,0.,1.));
}`;

interface Props {field: Field; channel: 'A' | 'B'; name: string}
type Draw = (field: Field) => void;

function gpu(canvas: HTMLCanvasElement, blue: boolean): {draw: Draw; dispose: () => void} | undefined {
  const gl = canvas.getContext('webgl', {alpha:true, antialias:false, premultipliedAlpha:false});
  if (!gl) return;
  const shaders: WebGLShader[] = [];
  const program = gl.createProgram();
  if (!program) return;
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertexSource],[gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) { gl.deleteProgram(program); shaders.forEach(s => gl.deleteShader(s)); return; }
    shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program); shaders.forEach(s => gl.deleteShader(s));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {gl.deleteProgram(program); return;}
  gl.useProgram(program);
  const buffer = gl.createBuffer(), texture = gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program,'pos');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1f(gl.getUniformLocation(program,'channel'),blue?1:0);
  gl.uniform1i(gl.getUniformLocation(program,'field'),0);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,NX,NY,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,null);
  gl.viewport(0,0,canvas.width,canvas.height);
  return {
    draw(field) {
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,NX,NY,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array(field.emission));
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    },
    dispose() {gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);}
  };
}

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
      const ctx=fallback.getContext('2d');
      if (!ctx) return;
      const img=ctx.createImageData(NX,NY);
      painter.current=f=>{
        for(let i=0;i<f.emission.length;i++){
          const l=f.emission[i]/255;
          img.data[i*4]=blue ? 30+l*l*130 : 250;
          img.data[i*4+1]=blue ? 145+l*95 : 62+l*135;
          img.data[i*4+2]=blue ? 255 : 21+l*l*95;
          img.data[i*4+3]=f.emission[i];
        }
        ctx.putImageData(img,0,0);
      };
      painter.current(latest.current);
    }
    let gpuView: ReturnType<typeof gpu>;
    function restore() {
      if (!canvas || !fallback) return;
      gpuView=gpu(canvas,blue);
      if (!gpuView) {useFallback();return;}
      canvas.hidden=false;fallback.hidden=true;setMode('Volumen WebGL');painter.current=gpuView.draw;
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
