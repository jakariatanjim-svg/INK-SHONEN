import * as THREE from 'three';

/*
 * Three.js rendering backend for the city game.
 *
 * The game code builds its world from small vertex lists (see Geo in
 * game.js) and draws each list with a model matrix. This module turns
 * those lists into BufferGeometry objects and draws them with Three.js
 * RawShaderMaterial, using the same shaders and lighting as the
 * original page, so the look stays the same.
 */

const canvas = document.getElementById('c');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
} catch (err) {
  document.body.innerHTML = '<p style="padding:20px">এই ব্রাউজারে WebGL2 নেই। Chrome ব্যবহার করুন।</p>';
  throw err;
}
renderer.autoClear = false;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

/* ---------- shared uniforms ---------- */

const v3 = () => new THREE.Vector3();

// Every material shares these uniform objects, so one update reaches all draws.
export const GU = {
  VP: { value: new THREE.Matrix4() },
  SM: { value: new THREE.Matrix4() },
  sun: { value: v3() },
  sunC: { value: v3() },
  amb: { value: v3() },
  fogC: { value: v3() },
  eye: { value: v3() },
  night: { value: 0 },
  time: { value: 0 },
  wet: { value: 0 },
  fogD: { value: 0 },
  bmin: { value: new Float32Array(24) },
  bmax: { value: new Float32Array(24) },
  shadow: { value: null },
};

/* ---------- shadow target ---------- */

const SHADOW_SIZE = 512;
const shadowDepth = new THREE.DepthTexture(SHADOW_SIZE, SHADOW_SIZE);
shadowDepth.minFilter = THREE.NearestFilter;
shadowDepth.magFilter = THREE.NearestFilter;
shadowDepth.wrapS = THREE.ClampToEdgeWrapping;
shadowDepth.wrapT = THREE.ClampToEdgeWrapping;
const shadowTarget = new THREE.WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, { depthTexture: shadowDepth });
GU.shadow.value = shadowDepth;

/* ---------- shaders (same code as the original page) ---------- */

const MAIN_VS = `#version 300 es
precision highp float;
in vec3 position,normal,color;in vec2 uv;uniform mat4 modelMatrix,VP,SM;uniform float kind,time;out vec3 W,N,C;out vec2 T;out vec4 S;
void main(){vec4 w=modelMatrix*vec4(position,1.);if(kind>4.5){float a=time*1.7+w.x*.35+w.z*.27+w.y;w.x+=sin(a)*.09+sin(a*2.7)*.03;w.z+=cos(a*1.3)*.07;w.y+=sin(a*3.1)*.025;}W=w.xyz;N=mat3(modelMatrix)*normal;C=color;T=uv;S=SM*w;gl_Position=VP*w;}`;

const MAIN_FS = `#version 300 es
precision highp float;
in vec3 W,N,C;in vec2 T;in vec4 S;out vec4 o;uniform sampler2D tex,shadow;uniform vec3 sun,sunC,amb,fogC,eye;uniform float night,time,wet,kind,fogD;uniform vec3 bmin[8],bmax[8];
float sh(){vec3 s=S.xyz/S.w*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;float r=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)r+=s.z-.0015>texture(shadow,s.xy+vec2(i,j)/1024.).r?0.:1.;return r/9.;}
void main(){vec4 tx=texture(tex,T);if(kind>4.5&&tx.a<.45)discard;vec3 n=normalize(N),v=normalize(eye-W),base=tx.rgb*C;
if(kind>.5&&kind<1.5){n=normalize(vec3(sin(W.x*.9+time*1.6)*.07+sin((W.x+W.z)*2.3-time*2.2)*.05,1.,cos(W.z*1.1+time*1.3)*.07+sin(W.z*2.7+W.x+time*2.)*.05));}
float d=max(dot(n,sun),0.),s=d>0.?sh():1.;
vec3 hemi=amb*(.7+.3*n.y);vec3 c=base*(hemi+sunC*d*s);
vec3 h=normalize(sun+v);
if(kind>.5&&kind<1.5){float fr=pow(1.-max(dot(n,v),0.),3.);c=mix(c,fogC*1.05,.15+.75*fr)+sunC*pow(max(dot(n,h),0.),120.)*s;}
else if(kind>1.5&&kind<2.5){vec3 rf=reflect(-v,n);c+=mix(vec3(.18,.17,.16),fogC,smoothstep(-.1,.4,rf.y))*(.08+.5*pow(1.-max(dot(n,v),0.),3.))+sunC*pow(max(dot(n,h),0.),80.)*s*.7;}
else if(wet>0.&&n.y>.7){float fr=pow(1.-max(dot(n,v),0.),4.);c=mix(c*(1.-.35*wet),fogC,fr*wet*.7);}
if(kind>2.5&&kind<3.5)c=base*1.6;
if(kind>3.5&&kind<4.5){float k=fract(sin(floor(W.z*5.+W.x*5.)*91.7)*4375.5);float st=fract(W.y*.35+time*(1.1+k*.5)+k*7.);c=mix(base,vec3(.95,.98,1.),smoothstep(.2,1.,st)*.8)*(.35+.65*(1.-night));}
float ins=0.;for(int i=0;i<8;i++){vec3 a=step(bmin[i],W)*step(W,bmax[i]);ins=max(ins,a.x*a.y*a.z);}
if(ins>.5){c=base*(.74+.2*abs(n.y)+.12*abs(n.x));if(kind>2.5)c=base*1.5;}
if(kind>4.5)c=base*(amb+sunC*(.35+.65*abs(dot(n,sun)))*(.45+.55*s));
if(tx.a<.9&&kind<4.5){c=mix(c,fogC*.75,pow(1.-abs(dot(n,v)),3.)*.6);float on=step(.45,fract(sin(dot(floor(T),vec2(12.9,78.2)))*43758.5));c+=vec3(1.,.74,.38)*on*night*.9;}
float f=(1.-exp(-pow(length(eye-W)*fogD,2.)))*(1.-ins);c=mix(c,fogC,f);
c=c/(1.+c*.18)*1.14;o=vec4(c,1.);}`;

const DEPTH_VS = `#version 300 es
precision highp float;
in vec3 position;in vec2 uv;uniform mat4 modelMatrix,SM;uniform float kind,time;out vec2 T;
void main(){vec4 w=modelMatrix*vec4(position,1.);if(kind>4.5){float a=time*1.7+w.x*.35+w.z*.27+w.y;w.x+=sin(a)*.09+sin(a*2.7)*.03;w.z+=cos(a*1.3)*.07;w.y+=sin(a*3.1)*.025;}T=uv;gl_Position=SM*w;}`;

const DEPTH_FS = `#version 300 es
precision highp float;
in vec2 T;uniform sampler2D tex;uniform float kind;out vec4 o;
void main(){if(kind>4.5&&texture(tex,T).a<.45)discard;o=vec4(1.);}`;

const SKY_VS = `#version 300 es
precision highp float;
in vec3 position;out vec2 P;
void main(){P=position.xy;gl_Position=vec4(position.xy,.9999,1.);}`;

const SKY_FS = `#version 300 es
precision highp float;
in vec2 P;out vec4 o;uniform vec3 top,fogC,sun,f,r,u;uniform float night,time,cloud,flash;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float no(vec2 p){vec2 i=floor(p),k=fract(p);k=k*k*(3.-2.*k);return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+1.),k.x),k.y);}
void main(){vec3 d=normalize(f+r*P.x+u*P.y);vec3 c=mix(fogC,top,pow(clamp(d.y,0.,1.),.55));
if(d.y>0.){vec2 q=d.xz/(d.y+.15)*1.6+time*.008;float n=no(q)*.55+no(q*2.7)*.3+no(q*7.)*.15;c=mix(c,mix(fogC*1.18,vec3(.25,.27,.3),cloud*(1.-night)),smoothstep(.55-cloud*.35,.85,n)*smoothstep(0.,.2,d.y));
c+=vec3(step(.9975,h(floor(d.xz/(d.y+.3)*220.))))*night*(1.-cloud);}
float s=max(dot(d,sun),0.);c+=vec3(1.,.85,.6)*(pow(s,600.)*3.+pow(s,8.)*.2)*(1.-cloud*.9)*(1.-night*.6);o=vec4(c+flash,1.);}`;

/* ---------- materials ---------- */

const matCache = new Map();

function matFor(pass, kind, tex) {
  const key = pass + '|' + kind + '|' + tex.uuid;
  let mat = matCache.get(key);
  if (!mat) {
    const depth = pass === 'depth';
    mat = new THREE.RawShaderMaterial({
      uniforms: { ...GU, tex: { value: tex }, kind: { value: kind } },
      vertexShader: depth ? DEPTH_VS : MAIN_VS,
      fragmentShader: depth ? DEPTH_FS : MAIN_FS,
      side: THREE.DoubleSide,
    });
    matCache.set(key, mat);
  }
  return mat;
}

const SKY = {
  f: { value: v3() },
  r: { value: v3() },
  u: { value: v3() },
  top: { value: v3() },
  fogC: { value: v3() },
  sun: { value: v3() },
  night: { value: 0 },
  time: { value: 0 },
  cloud: { value: 0 },
  flash: { value: 0 },
};
const skyMaterial = new THREE.RawShaderMaterial({
  uniforms: SKY,
  vertexShader: SKY_VS,
  fragmentShader: SKY_FS,
  side: THREE.DoubleSide,
  depthTest: false,
  depthWrite: false,
});
const skyGeometry = new THREE.BufferGeometry();
skyGeometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));

/* ---------- textures and geometry ---------- */

// Canvas textures match the original: repeat wrapping, mipmaps, flipped Y, no colour conversion.
export function makeTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 2;
  return t;
}

// Turns the vertex lists from Geo into BufferGeometry objects.
// Each vertex is 11 floats: position (3), normal (3), uv (2), colour (3).
export function buildMeshes(lists, chunk, TEX) {
  let src = lists;
  if (chunk) {
    src = {};
    for (const k in lists) {
      const a = lists[k];
      for (let i = 0; i < a.length; i += 33) {
        const cx = Math.floor((a[i] + a[i + 11] + a[i + 22]) / 300);
        const cz = Math.floor((a[i + 2] + a[i + 13] + a[i + 24]) / 300);
        const key = k + '|' + cx + '|' + cz;
        const q = src[key] || (src[key] = []);
        for (let j = 0; j < 33; j++) q.push(a[i + j]);
      }
    }
  }
  const out = [];
  for (const key in src) {
    const [k, cx, cz] = key.split('|');
    const d = src[key];
    const n = d.length / 11;
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const s = i * 11;
      pos[i * 3] = d[s];
      pos[i * 3 + 1] = d[s + 1];
      pos[i * 3 + 2] = d[s + 2];
      nor[i * 3] = d[s + 3];
      nor[i * 3 + 1] = d[s + 4];
      nor[i * 3 + 2] = d[s + 5];
      uv[i * 2] = d[s + 6];
      uv[i * 2 + 1] = d[s + 7];
      col[i * 3] = d[s + 8];
      col[i * 3 + 1] = d[s + 9];
      col[i * 3 + 2] = d[s + 10];
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.push({
      cx: cx * 100 + 50,
      cz: cz * 100 + 50,
      geo,
      tex: TEX[k] || TEX.flat,
      kind: k === 'leaf' ? 5 : k === 'fall' ? 4 : k === 'water' ? 1 : (k === 'paint' || k === 'glass') ? 2 : k === 'lamp' ? 3 : 0,
    });
  }
  return out;
}

/* ---------- drawing ---------- */

const camera = new THREE.Camera();
const scratchScene = new THREE.Scene();
const drawObject = new THREE.Mesh();

// Draws one list of meshes with a model matrix. Shadow pass uses the depth material.
export function drawItems(meshes, M, cull, depth) {
  drawObject.matrixWorld.fromArray(M);
  for (const m of meshes) {
    if (cull && (Math.abs(m.cx - cull[0]) > cull[2] || Math.abs(m.cz - cull[1]) > cull[2])) continue;
    const mat = depth
      ? (m.depthMat || (m.depthMat = matFor('depth', m.kind, m.tex)))
      : (m.mainMat || (m.mainMat = matFor('main', m.kind, m.tex)));
    mat.uniformsNeedUpdate = true;
    renderer.renderBufferDirect(camera, scratchScene, m.geo, mat, drawObject, null);
  }
}

export function setCanvasSize(w, h) {
  renderer.setSize(w, h, false);
}

export function beginShadowPass(SM) {
  GU.SM.value.fromArray(SM);
  renderer.setRenderTarget(shadowTarget);
  renderer.setViewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
  renderer.clear(false, true, false);
}

export function endShadowPass(w, h) {
  renderer.setRenderTarget(null);
  renderer.setViewport(0, 0, w, h);
  renderer.clear(true, true, false);
}

export function drawSky(f, r, u, top, fogC, sun, night, time, cloud, flash) {
  SKY.f.value.set(f[0], f[1], f[2]);
  SKY.r.value.set(r[0], r[1], r[2]);
  SKY.u.value.set(u[0], u[1], u[2]);
  SKY.top.value.set(top[0], top[1], top[2]);
  SKY.fogC.value.set(fogC[0], fogC[1], fogC[2]);
  SKY.sun.value.set(sun[0], sun[1], sun[2]);
  SKY.night.value = night;
  SKY.time.value = time;
  SKY.cloud.value = cloud;
  SKY.flash.value = flash;
  skyMaterial.uniformsNeedUpdate = true;
  renderer.renderBufferDirect(camera, scratchScene, skyGeometry, skyMaterial, drawObject, null);
}

export function setMainUniforms(VP, SM, sun, sunC, amb, fogC, eye, night, time, wet, fogD) {
  GU.VP.value.fromArray(VP);
  GU.SM.value.fromArray(SM);
  GU.sun.value.set(sun[0], sun[1], sun[2]);
  GU.sunC.value.set(sunC[0], sunC[1], sunC[2]);
  GU.amb.value.set(amb[0], amb[1], amb[2]);
  GU.fogC.value.set(fogC[0], fogC[1], fogC[2]);
  GU.eye.value.set(eye[0], eye[1], eye[2]);
  GU.night.value = night;
  GU.time.value = time;
  GU.wet.value = wet;
  GU.fogD.value = fogD;
}

// Up to eight interior boxes; unused slots stay empty.
export function setRoomBounds(mn, mx) {
  GU.bmin.value.fill(0);
  GU.bmax.value.fill(0);
  for (let i = 0; i < mn.length && i < 24; i++) {
    GU.bmin.value[i] = mn[i];
    GU.bmax.value[i] = mx[i];
  }
}
