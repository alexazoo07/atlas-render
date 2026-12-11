import React, {useLayoutEffect, useRef} from 'react';
import {staticFile, delayRender, continueRender} from 'remotion';

const W = 1920, H = 1080;
const S3 = (p: string) => staticFile('lava3/' + p);

// ---------------------------------------------------------------- data + textures (loaded once per tab)
type Store = {idx: any; bytes: Uint8Array; imgs: Record<string, HTMLImageElement>};
let STORE: Store | null = null;
let LOADING: Promise<Store> | null = null;
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => {const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;});
export const loadLavaGL = (): Promise<Store> => {
  if (STORE) return Promise.resolve(STORE);
  if (LOADING) return LOADING;
  LOADING = (async () => {
    const idx = await (await fetch(S3('grid_idx.json'))).json();
    const gz = await (await fetch(S3('grid.bin.gz'))).arrayBuffer();
    const ds = new Blob([gz]).stream().pipeThrough(new (window as any).DecompressionStream('gzip'));
    const bytes = new Uint8Array(await new Response(ds).arrayBuffer());
    const imgs: Record<string, HTMLImageElement> = {};
    for (const n of ['surface', 'molten', 'crust']) imgs[n] = await loadImg(S3(n + '.jpg'));
    STORE = {idx, bytes, imgs};
    return STORE;
  })();
  return LOADING;
};

// ---------------------------------------------------------------- shader
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uH; uniform sampler2D uSurf; uniform sampler2D uMolt; uniform sampler2D uCrust;
uniform vec4 uRoi; uniform float uT; uniform vec2 uFlow; uniform float uHot;
out vec4 o;
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return v; }
vec2 VMR;
vec2 voronoi(vec2 x){
  vec2 n=floor(x), f=fract(x); vec2 mg, mr; float md=8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec2 r=g+vec2(hash(n+g), hash(n+g+19.1))-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } }
  md=8.0;
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(i,j); vec2 r=g+vec2(hash(n+g), hash(n+g+19.1))-f;
    if(dot(mr-r,mr-r)>0.00001) md=min(md, dot(0.5*(mr+r), normalize(r-mr))); }
  VMR = mr;
  return vec2(sqrt(dot(mr,mr)), md);
}
float hRaw(vec2 p){ vec2 uv=(p-uRoi.xy)/uRoi.zw; if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0) return 0.0; return texture(uH, uv).r*63.75; }
float hAt(vec2 p){ float h=hRaw(p); return h<=0.0?0.0:sqrt(h)*5.5; }
void main(){
  vec2 p = vec2(gl_FragCoord.x, ${H}.0 - gl_FragCoord.y);
  vec2 w = vec2(fbm(p*0.011 + vec2(uT*0.25, 0.0)), fbm(p*0.011 + vec2(5.2, 1.3) - uT*0.21)) - 0.5;
  vec2 q = p + w*30.0;
  const float LIFT = 0.75;
  float H0 = hAt(q);
  vec2 g = q + vec2(0.0, H0*LIFT); float Hg = hAt(g);
  g = q + vec2(0.0, Hg*LIFT); Hg = hAt(g);
  float thr = 3.2 + 2.2*fbm(p*0.045);
  float top = smoothstep(thr, thr+1.6, Hg);
  float side = (1.0-top) * smoothstep(thr, thr+1.6, H0);
  float a = max(top, side);
  if(a < 0.003){ o = vec4(0.0); return; }
  float e = 9.0;
  float hx = hAt(g+vec2(e,0.0)) - hAt(g-vec2(e,0.0));
  float hy = hAt(g+vec2(0.0,e)) - hAt(g-vec2(0.0,e));
  // flow map (two phases)
  float cyc = 1.8; float ph0 = fract(uT/cyc), ph1 = fract(uT/cyc + 0.5); float wt = abs(ph0*2.0 - 1.0);
  vec2 dir = uFlow*0.0011 + vec2(-hx, -hy)*0.0035;
  vec2 b1 = g/760.0, b2 = g/520.0;
  vec3 s0 = texture(uSurf, b1 - dir*ph0*cyc).rgb, s1 = texture(uSurf, b1 - dir*ph1*cyc + 0.37).rgb;
  vec3 surf = mix(s0, s1, wt);
  vec3 m0 = texture(uMolt, b2 - dir*ph0*cyc*1.3).rgb, m1 = texture(uMolt, b2 - dir*ph1*cyc*1.3 + 0.21).rgb;
  vec3 molten = mix(m0, m1, wt)*1.12 + vec3(0.22, 0.07, 0.0);
  vec3 cr = texture(uCrust, g/600.0 - uFlow*uT*0.00055).rgb;
  // ---- cartoon crust plates on top of molten lava
  vec2 vp = (g - uFlow*uT*0.85)/118.0;
  vp += 0.25*vec2(fbm(vp*0.7 + uT*0.04), fbm(vp*0.7 + 3.1));
  vec2 vo = voronoi(vp);
  float thick = clamp(Hg/30.0, 0.0, 1.0);
  float cover = clamp(0.28 + 0.5*smoothstep(0.32, 0.72, fbm(g*0.0042 + 3.0 + uT*0.03)) - uHot*0.5 - thick*0.12, 0.0, 1.0);
  float gap = mix(0.24, 0.05, cover);                  // little crust -> wide molten channels
  float plate = smoothstep(gap, gap + 0.018, vo.y);
  float ink = smoothstep(gap - 0.004, gap + 0.004, vo.y) - smoothstep(gap + 0.012, gap + 0.026, vo.y);
  // molten: saturated, flowing streaks
  vec3 mol = clamp(molten*vec3(1.12, 0.86, 0.55), 0.0, 1.0);
  float streak = fbm(vec2(dot(g, normalize(uFlow + vec2(0.001, 0.0))) * 0.02 - uT*1.6, dot(g, vec2(-uFlow.y, uFlow.x)/ (length(uFlow) + 0.001)) * 0.06));
  vec3 hotA = vec3(1.0, 0.93, 0.48), hotB = vec3(1.0, 0.52, 0.06), hotC = vec3(0.78, 0.16, 0.02);
  float cd = clamp(vo.y / max(gap, 0.001), 0.0, 1.0);      // 0 at crack centre -> 1 at plate edge
  vec3 crackCol = mix(hotA, hotB, smoothstep(0.15, 0.6, cd));
  crackCol = mix(crackCol, hotC, smoothstep(0.7, 1.0, cd));
  vec3 moltenCol = mix(mol, crackCol, 0.72) + (streak - 0.5)*vec3(0.35, 0.22, 0.05);
  // plates: dark charcoal with bevel from the cell direction, heat tint near cracks, subtle detail texture
  float bev = 1.0 - smoothstep(gap, gap + 0.22, vo.y);
  vec3 pn = normalize(vec3(-VMR*bev*2.2, 1.0));
  vec3 Lp = normalize(vec3(-0.5, -0.6, 0.62));
  float pl = clamp(dot(pn, Lp), 0.0, 1.0);
  vec3 plateBase = mix(vec3(0.17, 0.1, 0.085), vec3(0.38, 0.22, 0.16), fbm(vp*3.0 + 7.0));
  plateBase += vec3(0.5, 0.12, 0.0)*smoothstep(0.82, 0.95, fbm(vp*6.0 + uT*0.2))*0.5;
  plateBase += (cr.r - 0.35)*0.12;
  vec3 plateCol = plateBase*(pl > 0.82 ? 1.45 : (pl > 0.55 ? 1.0 : 0.62));
  plateCol = mix(plateCol, vec3(0.62, 0.17, 0.03), (1.0 - smoothstep(gap + 0.01, gap + 0.07, vo.y))*0.7);
  vec3 col = mix(moltenCol, plateCol, plate);
  col = mix(col, vec3(0.06, 0.02, 0.01), ink*0.95);
  float crustAmt = plate;
  // big-shape lighting from the flow height (volume)
  vec3 n = normalize(vec3(-hx*0.11, -hy*0.11, 1.0));
  vec3 L = normalize(vec3(-0.45, -0.6, 0.66));
  float dif = clamp(dot(n, L), 0.0, 1.0);
  col *= dif > 0.8 ? 1.1 : (dif > 0.55 ? 0.97 : 0.8);
  float sp = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 20.0);
  col += smoothstep(0.45, 0.6, sp)*vec3(1.0, 0.95, 0.75)*0.45*(1.0 - plate);
  // side face of the flow front
  if (side > top) {
    float drip = 0.5 + 0.5*sin(p.x*0.07 + fbm(p*0.03)*6.0 + uT*2.0);
    col = mix(plateBase*0.8 + vec3(0.2, 0.04, 0.0), moltenCol*0.9, 0.25 + 0.45*drip*step(0.5, fract(p.x/37.0 + fbm(p*0.02))));
    col *= 0.85;
  }
  // fresh hot rim inside the edge + dark cartoon outline
  float rim = (1.0 - smoothstep(thr+1.5, thr+7.0, Hg))*top;
  col = mix(col, vec3(1.0, 0.78, 0.28), rim*0.65);
  float edge = smoothstep(thr-0.6, thr+0.8, Hg) - smoothstep(thr+0.8, thr+2.2, Hg);
  float edge2 = (smoothstep(thr-0.6, thr+0.8, H0) - smoothstep(thr+0.8, thr+2.2, H0))*(1.0-top);
  col = mix(col, vec3(0.1, 0.025, 0.01), clamp(max(edge, edge2)*1.7, 0.0, 1.0)*0.92);
  o = vec4(col*a, a);
}`;

type GLState = {gl: WebGL2RenderingContext; prog: WebGLProgram; texH: WebGLTexture; u: Record<string, WebGLUniformLocation | null>};
const initGL = (canvas: HTMLCanvasElement, st: Store): GLState | null => {
  const gl = canvas.getContext('webgl2', {premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false});
  if (!gl) return null;
  const sh = (type: number, src: string) => {const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s)); return s;};
  const prog = gl.createProgram()!; gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const mk = (unit: number, img?: HTMLImageElement) => {
    const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, img ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = img ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    if (img) {gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);}
    return t;
  };
  const texH = mk(0); mk(1, st.imgs.surface); mk(2, st.imgs.molten); mk(3, st.imgs.crust);
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (const n of ['uH', 'uSurf', 'uMolt', 'uCrust', 'uRoi', 'uT', 'uFlow', 'uHot']) u[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(u.uH, 0); gl.uniform1i(u.uSurf, 1); gl.uniform1i(u.uMolt, 2); gl.uniform1i(u.uCrust, 3);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  return {gl, prog, texH, u};
};

export const LavaGL: React.FC<{f: number; t: number; flow: number[]; hot?: number}> = ({f, t, flow, hot = 0}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const glr = useRef<GLState | null>(null);
  useLayoutEffect(() => {
    const c = ref.current; if (!c || !STORE) return;
    if (!glr.current) glr.current = initGL(c, STORE);
    const G = glr.current; if (!G) return;
    const {gl, u} = G;
    gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const e = STORE.idx.frames[f]; if (!e) return;
    const [off, x0, y0, w, h] = e; const cell = STORE.idx.cell;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.texH);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, STORE.bytes.subarray(off, off + w * h));
    gl.uniform4f(u.uRoi, x0 * cell, y0 * cell, w * cell, h * cell);
    gl.uniform1f(u.uT, t); gl.uniform2f(u.uFlow, flow[0] || 0, flow[1] || 0); gl.uniform1f(u.uHot, hot);
    // scissor to the lava area (+ margin for warp and lift) to keep it fast
    const sx = Math.max(0, x0 * cell - 60), sy0 = Math.max(0, y0 * cell - 120), sw = Math.min(W, (x0 + w) * cell + 60) - sx, sh = Math.min(H, (y0 + h) * cell + 60) - sy0;
    gl.enable(gl.SCISSOR_TEST); gl.scissor(sx, H - (sy0 + sh), sw, sh);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.finish();
  }, [f, t]);
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', left: 0, top: 0, width: W, height: H, filter: 'drop-shadow(0 0 10px rgba(255,130,20,0.6)) drop-shadow(0 0 34px rgba(255,80,0,0.3))'}} />;
};

export const useLavaGL = () => {
  const [ok, setOk] = React.useState(!!STORE);
  const [h] = React.useState(() => (STORE ? null : delayRender('lavagl')));
  React.useEffect(() => {if (STORE) return; loadLavaGL().then(() => {setOk(true); if (h !== null) continueRender(h);});}, []);
  return ok;
};
