/** Pintores del campo del motor, separados del componente para poder medir su coste (scripts/medir-render.mjs).
 * WebGL 2 es la vía principal; si el navegador no la ofrece se usa WebGL 1 con el mismo shader GLSL ES 1.0,
 * y si tampoco hay WebGL, un Canvas 2D con la sección plana. Ninguno modifica el campo calculado. */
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

export type Draw = (field: Field) => void;
export type GpuApi = 'webgl2' | 'webgl';

export function createGpuPainter(canvas: HTMLCanvasElement, blue: boolean): {draw: Draw; dispose: () => void; api: GpuApi; gl: WebGLRenderingContext | WebGL2RenderingContext} | undefined {
  const options: WebGLContextAttributes = {alpha:true, antialias:false, premultipliedAlpha:false};
  const gl2 = canvas.getContext('webgl2', options) as WebGL2RenderingContext | null;
  const gl: WebGLRenderingContext | WebGL2RenderingContext | null = gl2 ?? (canvas.getContext('webgl', options) as WebGLRenderingContext | null);
  if (!gl) return;
  const api: GpuApi = gl2 ? 'webgl2' : 'webgl';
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
    api, gl,
    draw(field) {
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,NX,NY,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array(field.emission));
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    },
    dispose() {gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);}
  };
}


/** Sección 2D en Canvas 2D: misma emisión, sin volumen. */
export function createPlanarPainter(canvas: HTMLCanvasElement, blue: boolean): Draw | undefined {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(NX, NY);
  return f => {
    for (let i = 0; i < f.emission.length; i++) {
      const l = f.emission[i] / 255;
      img.data[i * 4] = blue ? 30 + l * l * 130 : 250;
      img.data[i * 4 + 1] = blue ? 145 + l * 95 : 62 + l * 135;
      img.data[i * 4 + 2] = blue ? 255 : 21 + l * l * 95;
      img.data[i * 4 + 3] = f.emission[i];
    }
    ctx.putImageData(img, 0, 0);
  };
}
