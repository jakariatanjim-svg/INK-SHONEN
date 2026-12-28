import { GD } from "./vehicles.js";

"use strict";
const $=id=>document.getElementById(id);
const cv=$('c');
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl){document.body.innerHTML='<p style="padding:20px">এই ব্রাউজারে WebGL2 নেই। Chrome ব্যবহার করুন।</p>';throw new Error('no webgl2')}
let qualityScale=1;try{const savedQuality=Number(localStorage.getItem('dhaka-world-quality'));if([1,1.5,2].includes(savedQuality))qualityScale=savedQuality}catch(e){}
function setQuality(v){qualityScale=v;try{localStorage.setItem('dhaka-world-quality',String(v))}catch(e){};document.querySelectorAll('[data-quality]').forEach(b=>b.classList.toggle('sel',Number(b.dataset.quality)===v));$('qualityInfo').textContent='বর্তমান সেটিং: '+(v===1?'স্মুথ · মোবাইল':v===1.5?'হাই · বিস্তারিত':'আল্ট্রা · সর্বোচ্চ')+' · ডিভাইস পিক্সেল রেশিও সর্বোচ্চ '+v+'x';}
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
let seed=7;const rnd=(a=1,b=0)=>{seed=(seed*16807)%2147483647;return b+(seed/2147483647)*(a-b)};
const pick=a=>a[Math.floor(rnd(a.length))%a.length];
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];

/* ---------- matrices ---------- */
function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
function trs(x,y,z,ry=0,rx=0,rz=0,s=1){const cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx),cz=Math.cos(rz),sz=Math.sin(rz);
return new Float32Array([(cy*cz+sy*sx*sz)*s,cx*sz*s,(-sy*cz+cy*sx*sz)*s,0,(-cy*sz+sy*sx*cz)*s,cx*cz*s,(sy*sz+cy*sx*cz)*s,0,sy*cx*s,-sx*s,cy*cx*s,0,x,y,z,1])}
function persp(f,a,n,fa){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0])}
function ortho(s,n,f){return new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])}
function look(e,t){let z=[e[0]-t[0],e[1]-t[1],e[2]-t[2]],l=Math.hypot(...z);z=z.map(v=>v/l);let x=[z[2],0,-z[0]];l=Math.hypot(...x)||1;x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];const d=v=>-(v[0]*e[0]+v[1]*e[1]+v[2]*e[2]);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,d(x),d(y),d(z),1])}

/* ---------- shaders ---------- */
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
['p','n','t','col'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}}
const main=prog(`in vec3 p,n,col;in vec2 t;uniform mat4 M,VP,SM;uniform float kind,time;out vec3 W,N,C;out vec2 T;out vec4 S;
void main(){vec4 w=M*vec4(p,1.);if(kind>4.5){float a=time*1.7+w.x*.35+w.z*.27+w.y;w.x+=sin(a)*.09+sin(a*2.7)*.03;w.z+=cos(a*1.3)*.07;w.y+=sin(a*3.1)*.025;}W=w.xyz;N=mat3(M)*n;C=col;T=t;S=SM*w;gl_Position=VP*w;}`,
`in vec3 W,N,C;in vec2 T;in vec4 S;out vec4 o;uniform sampler2D tex,shadow;uniform vec3 sun,sunC,amb,fogC,eye;uniform float night,time,wet,kind,fogD;uniform vec3 bmin[8],bmax[8];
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
c=c/(1.+c*.18)*1.14;o=vec4(c,1.);}`);
const depth=prog(`in vec3 p;in vec2 t;uniform mat4 M,SM;uniform float kind,time;out vec2 T;void main(){vec4 w=M*vec4(p,1.);if(kind>4.5){float a=time*1.7+w.x*.35+w.z*.27+w.y;w.x+=sin(a)*.09+sin(a*2.7)*.03;w.z+=cos(a*1.3)*.07;w.y+=sin(a*3.1)*.025;}T=t;gl_Position=SM*w;}`,`in vec2 T;uniform sampler2D tex;uniform float kind;out vec4 o;void main(){if(kind>4.5&&texture(tex,T).a<.45)discard;o=vec4(1.);}`);
const sky=prog(`out vec2 P;void main(){P=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(P,.9999,1.);}`,
`in vec2 P;out vec4 o;uniform vec3 top,fogC,sun,f,r,u;uniform float night,time,cloud,flash;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float no(vec2 p){vec2 i=floor(p),k=fract(p);k=k*k*(3.-2.*k);return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+1.),k.x),k.y);}
void main(){vec3 d=normalize(f+r*P.x+u*P.y);vec3 c=mix(fogC,top,pow(clamp(d.y,0.,1.),.55));
if(d.y>0.){vec2 q=d.xz/(d.y+.15)*1.6+time*.008;float n=no(q)*.55+no(q*2.7)*.3+no(q*7.)*.15;c=mix(c,mix(fogC*1.18,vec3(.25,.27,.3),cloud*(1.-night)),smoothstep(.55-cloud*.35,.85,n)*smoothstep(0.,.2,d.y));
c+=vec3(step(.9975,h(floor(d.xz/(d.y+.3)*220.))))*night*(1.-cloud);}
float s=max(dot(d,sun),0.);c+=vec3(1.,.85,.6)*(pow(s,600.)*3.+pow(s,8.)*.2)*(1.-cloud*.9)*(1.-night*.6);o=vec4(c+flash,1.);}`);

/* ---------- textures ---------- */
function makeTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,2);return t}
function speckle(g,w,h,n,a){for(let i=0;i<n;i++){const v=rnd(255)|0;g.fillStyle=`rgba(${v},${v},${v},${a})`;g.fillRect(rnd(w),rnd(h),rnd(3,1),rnd(3,1))}}
const fill=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const TEX={flat:makeTex(4,4,g=>fill(g,'#fff',0,0,4,4))};
TEX.road=makeTex(256,256,(g,w,h)=>{fill(g,'#55565a',0,0,w,h);speckle(g,w,h,5000,.14);g.strokeStyle='#0003';for(let i=0;i<5;i++){g.beginPath();let x=rnd(w),y=rnd(h);g.moveTo(x,y);for(let j=0;j<5;j++)g.lineTo(x+=rnd(24,-24),y+=rnd(24,-24));g.stroke()}});
TEX.tile=makeTex(128,128,g=>{fill(g,'#e9e6df',0,0,128,128);speckle(g,128,128,700,.07);g.strokeStyle='#b9b4aa';g.lineWidth=3;g.strokeRect(0,0,128,128);g.strokeRect(0,0,64,64);g.strokeRect(64,64,64,64)});
TEX.fall=TEX.flat;
TEX.leaf=makeTex(256,256,g=>{g.clearRect(0,0,256,256);for(let i=0;i<520;i++){const a=rnd(TAU),q=Math.sqrt(rnd(1))*112,x=128+Math.cos(a)*q,y=128+Math.sin(a)*q,v=Math.round(rnd(255,150));g.save();g.translate(x,y);g.rotate(rnd(TAU));g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.ellipse(0,0,rnd(14,9),rnd(6,3.5),0,0,TAU);g.fill();g.restore()}});
TEX.conc=makeTex(256,256,g=>{fill(g,'#8f8a82',0,0,256,256);speckle(g,256,256,4200,.13);for(let i=0;i<26;i++)fill(g,'rgba(70,58,44,.12)',rnd(256),rnd(256),rnd(50,12),rnd(40,8))});
TEX.pattern=makeTex(256,256,g=>{fill(g,'#e9e9e6',0,0,256,256);const C=['#c08a2a','#1f6f8b','#9c3b2e','#26406e'];for(let i=0;i<=2;i++)for(let j=0;j<=2;j++){const x=i*128,y=j*128;for(let k=0;k<16;k++){g.fillStyle=k%2?C[(k>>1)%4]:'#f6f6f3';g.beginPath();g.moveTo(x,y);g.arc(x,y,88,k/16*TAU,(k+1)/16*TAU);g.fill()}g.strokeStyle='#fff';g.lineWidth=2;for(let k=0;k<24;k++){g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(k/24*TAU)*70,y+Math.sin(k/24*TAU)*70);g.stroke()}}});
TEX.walk=makeTex(128,128,g=>{fill(g,'#a86a57',0,0,128,128);for(let i=0;i<4;i++)for(let j=0;j<4;j++){fill(g,(i+j)%3?'#ad6e59':'#9a8f86',i*32+1,j*32+1,30,30)}speckle(g,128,128,900,.12)});
TEX.grass=makeTex(128,128,g=>{fill(g,'#4d7a35',0,0,128,128);for(let i=0;i<2500;i++)fill(g,pick(['#3f682b','#5d8c3c','#6c9642','#46712f']),rnd(128),rnd(128),2,rnd(5,2))});
/* glass pixels use alpha < 1 so they reflect the sky by day and light up at night */
function facade(wall,glass,frame,brick,curtain){return makeTex(256,256,g=>{fill(g,wall,0,0,256,256);
if(brick)for(let y=0;y<256;y+=12)for(let x=(y/12%2)*14-14;x<256;x+=28){fill(g,pick(['#8d3b2c','#9c4532','#7f3427','#a5503a']),x+1,y+1,26,10)}
speckle(g,256,256,1600,.09);
if(curtain){g.clearRect(0,0,256,256);g.fillStyle=glass;g.fillRect(0,0,256,256);fill(g,frame,0,0,256,26);for(let x=0;x<256;x+=64)fill(g,frame,x,0,5,256)}else{
for(const x of[24,146]){fill(g,frame,x-7,48,100,150);g.clearRect(x,56,86,134);g.fillStyle=glass;g.fillRect(x,56,86,134);fill(g,frame,x+41,56,5,134);fill(g,frame,x,100,86,4);for(let k=x+10;k<x+86;k+=17)fill(g,'#2229',k,140,2,50);fill(g,'#2229',x,140,86,3);fill(g,'#0004',x-10,198,106,9)}
fill(g,'#0003',0,238,256,18);fill(g,'#fff3',0,232,256,6)}
for(let i=0;i<14;i++)fill(g,'rgba(40,30,20,.08)',rnd(256),rnd(256),rnd(6,2),rnd(80,20))})}
const G='rgba(45,70,92,.78)';
const FAC=[facade('#d9cfbd',G,'#efe9dc'),facade('#c7b49a',G,'#7b6650'),facade('#e4e2dc','rgba(52,84,100,.78)','#9aa3a8'),facade('#c98f7d',G,'#f1e4d8'),facade('#8aa59a',G,'#e8eee9'),facade('#3d6f8f','rgba(62,122,160,.72)','#c3cdd3',false,true),facade('#8d3b2c',G,'#e7ddc8',true)];
FAC.forEach((t,i)=>TEX['f'+i]=t);
const SIGNS=[['#0c6b3f','রহিম জেনারেল স্টোর'],['#b3261e','ভাই ভাই বিরিয়ানি হাউস'],['#1d4e9e','নিউ ঢাকা ফার্মেসি'],['#f2f2ee','মায়ের দোয়া টেলিকম'],['#7a2b7e','শাপলা বস্ত্রালয়'],['#e08a12','চায়ের আড্ডা ও ফাস্টফুড'],['#123c3a','পদ্মা ইলেকট্রনিক্স'],['#8c1c3c','মিরপুর মিষ্টান্ন ভান্ডার'],['#0f5c8c','মেট্রো স্টেশন'],['#1b2a41','হাতিরঝিল ঘাট'],['#f7f7f2','সোনালী পরিবহন'],['#f7f7f2','যমুনা লাইন'],['#14603a','ঢাকা মেট্রো'],['#14477a','পুলিশ বক্স'],['#0e7c66','নৌ ট্যাক্সি'],['#a52a2a','পুরান ঢাকা'],['#10406e','ঢাকা সিটি মল'],['#0b5d3b','জনতার আস্থা ব্যাংক'],['#202a35','নদী মোটরস শোরুম'],['#6b3f2a','শান্তি নিবাস'],['#3b2a52','হোটেল রূপসী বাংলা'],['#17324d','আকাশদ্বার বিমানবন্দর'],['#1b2a41','ইমিগ্রেশন Immigration'],['#1b2a41','অটো ক্লিয়ারেন্স'],['#c0392b','খাবার ঘর'],['#8e44ad','পোশাক বিতান'],['#1565c0','মোবাইল কর্নার'],['#2e7d32','মুদি বাজার'],['#0d47a1','ওয়াশরুম'],['#f2f2ee','ঈদ উৎসব'],['#14603a','জুতা খুলে প্রবেশ করুন'],['#e65100','লিফট'],['#4a1010','অস্ত্রের দোকান'],['#0b5d3b','পদ্মা সেতু'],['#14603a','কমলাপুর স্টেশন'],['#14603a','ভাঙ্গা স্টেশন'],['#14603a','টঙ্গী স্টেশন'],['#f4f4f0','হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর'],['#10406e','চট্টগ্রাম বিমানবন্দর'],['#f6f6f4','বাংলা আকাশ'],['#b3121a','ফায়ার সার্ভিস ও সিভিল ডিফেন্স'],['#f2f2ee','মতিঝিল Motijheel']];
TEX.sign=makeTex(1024,4096,g=>{SIGNS.forEach(([bg,s],i)=>{const x=(i%2)*512,y=(i>>1)*128;fill(g,bg,x,y,512,128);g.strokeStyle='#fff9';g.lineWidth=6;g.strokeRect(x+8,y+8,496,112);g.fillStyle=bg>'#e'?(i===37?'#0b1a2e':'#a11d1d'):'#fff';g.font='bold 52px "Hind Siliguri","Noto Sans Bengali",FreeSans,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x+256,y+68,470)})});
const signUV=i=>{const u=(i%2)*.5,v=1-((i>>1)+1)*.03125;return[u,v,u+.5,v+.03125]};

/* ---------- geometry ---------- */
class Geo{constructor(){this.m={}}
 b(k){return this.m[k]||(this.m[k]=[])}
 v(a,p,n,t,c){a.push(p[0],p[1],p[2],n[0],n[1],n[2],t[0],t[1],c[0],c[1],c[2])}
 tri(k,p,n,t,c){const a=this.b(k);for(let i=0;i<3;i++)this.v(a,p[i],n[i]||n,t[i],c)}
 quad(k,A,B,C,D,n,uv,c){const[u0,v0,u1,v1]=uv;this.tri(k,[A,B,C],[n,n,n],[[u0,v0],[u1,v0],[u1,v1]],c);this.tri(k,[A,C,D],[n,n,n],[[u0,v0],[u1,v1],[u0,v1]],c)}
 box(x,y,z,w,h,d,col,k='flat',o={}){const c=hex(col),x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2,s=o.s,
 U=(a,b)=>o.uv||(s?[0,0,Math.max(1,Math.round(a/s[0])),Math.max(1,Math.round(b/s[1]))]:[0,0,1,1]);
 this.quad(k,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],U(w,h),c);this.quad(k,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],U(w,h),c);
 this.quad(k,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],U(d,h),c);this.quad(k,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],U(d,h),c);
 const tk=o.top||(s?'flat':k),tu=o.top||s?[0,0,w/6,d/6]:(o.uv||[0,0,1,1]),tc=o.tc!=null?hex(o.tc):c;
 this.quad(tk,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],tu,tc);if(o.bottom)this.quad(k,[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],[0,0,1,1],c)}
 ground(k,x0,z0,x1,z1,y,col,s=6){this.quad(k,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[0,1,0],[x0/s,-z1/s,x1/s,-z0/s],hex(col))}
 /* tapered tube between two points, smooth shaded */
 tube(A,B,r0,r1,col,n=8,k='flat',caps=true){const c=hex(col),d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=Math.hypot(...d),w=d.map(v=>v/l);let u=Math.abs(w[1])<.9?[w[2],0,-w[0]]:[0,-w[2],w[1]];const ul=Math.hypot(...u);u=u.map(v=>v/ul);const q=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
 for(let i=0;i<n;i++){const N=[i,i+1].map(j=>{const a=j/n*TAU;return[0,1,2].map(e=>u[e]*Math.cos(a)+q[e]*Math.sin(a))}),P=(O,r,m)=>[0,1,2].map(e=>O[e]+N[m][e]*r),a=P(A,r0,0),b=P(A,r0,1),cc=P(B,r1,1),dd=P(B,r1,0);
 this.tri(k,[a,b,cc],[N[0],N[1],N[1]],[[0,0],[1,0],[1,1]],c);this.tri(k,[a,cc,dd],[N[0],N[1],N[0]],[[0,0],[1,1],[0,1]],c);
 if(caps){const nw=w.map(v=>-v);this.tri(k,[A,b,a],[nw,nw,nw],[[0,0],[0,0],[0,0]],c);this.tri(k,[B,dd,cc],[w,w,w],[[0,0],[0,0],[0,0]],c)}}}
 ball(x,y,z,rx,ry,rz,col,n=8,k='flat'){const c=hex(col),P=(i,j)=>{const a=i/n*TAU,b=j/n*Math.PI,s=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];return[[x+s[0]*rx,y+s[1]*ry,z+s[2]*rz],s]};
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];for(const t of[[0,1,2],[0,2,3]])this.tri(k,t.map(e=>q[e][0]),t.map(e=>q[e][1]),[[0,0],[0,0],[0,0]],c)}}
 /* side profile [z,y] (convex) extruded across x */
 ext(pts,w,col,k='paint',tw=1){const c=hex(col),n=pts.length,maxY=Math.max(...pts.map(p=>p[1])),minY=Math.min(...pts.map(p=>p[1])),X=(p,s)=>[s*w/2*lerp(1,tw,(p[1]-minY)/(maxY-minY||1)),p[1],p[0]];
 let area=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1]}const sg=area>0?1:-1;
 for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],dz=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dz,dy),nn=[0,-dz/l*sg,dy/l*sg];this.quad(k,X(a,-1),X(b,-1),X(b,1),X(a,1),nn,[0,0,1,1],c)}
 for(let i=1;i<n-1;i++)for(const s of[-1,1])this.tri(k,[X(pts[0],s),X(pts[i],s),X(pts[i+1],s)],[[s,0,0],[s,0,0],[s,0,0]],[[0,0],[0,0],[0,0]],c)}
 build(chunk){const out=[];let src=this.m;if(chunk){src={};for(const k in this.m){const a=this.m[k];for(let i=0;i<a.length;i+=33){const cx=Math.floor((a[i]+a[i+11]+a[i+22])/300),cz=Math.floor((a[i+2]+a[i+13]+a[i+24])/300),key=k+'|'+cx+'|'+cz,q=src[key]||(src[key]=[]);for(let j=0;j<33;j++)q.push(a[i+j])}}}
 for(const key in src){const[k,cx,cz]=key.split('|'),d=new Float32Array(src[key]),vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);
 [[0,3,0],[1,3,12],[2,2,24],[3,3,32]].forEach(([i,s,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,44,o)});
 out.push({cx:cx*100+50,cz:cz*100+50,vao,n:d.length/11,tex:TEX[k]||TEX.flat,kind:k==='leaf'?5:k==='fall'?4:k==='water'?1:(k==='paint'||k==='glass')?2:k==='lamp'?3:0})}gl.bindVertexArray(null);return out}
}

/* ---------- world ---------- */
const W=new Geo(),solids=[],lamps=[];
const solid=(x,z,w,d,h=50,y0=0)=>solids.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h,y0});
const Z=420,LAKE={x0:62,x1:150,z0:-160,z1:160};
W.ground('grass',-600,-Z-60,-290,Z+60,-.05,0xbbbbbb);W.ground('conc',-290,-Z-20,LAKE.x0,Z+60,-.05,0xdddddd,8);W.ground('grass',-290,-540,LAKE.x0,-Z-20,-.05,0xbbbbbb);W.ground('grass',-600,-540,-290,-480,-.05,0xbbbbbb);W.ground('grass',LAKE.x0,-540,230,-480,-.05,0xbbbbbb);W.ground('grass',-600,-960,230,-800,-.05,0xbbbbbb);
W.ground('grass',LAKE.x0,-Z-60,230,LAKE.z0,-.05,0xbbbbbb);W.ground('grass',LAKE.x0,LAKE.z1,230,Z+60,-.05,0xbbbbbb);W.ground('grass',LAKE.x1,LAKE.z0,230,LAKE.z1,-.05,0xbbbbbb);
W.ground('water',LAKE.x0,LAKE.z0,LAKE.x1,LAKE.z1,-.5,0x3f6a55,8);
W.box(LAKE.x0,-.35,0,.6,.8,320,0x8a8176);W.box(LAKE.x1,-.35,0,.6,.8,320,0x8a8176);
W.ground('road',-16,-Z,16,Z,.0,0xffffff);
/* cross streets */
const CROSS=[-220,0,220];
for(const z of CROSS){W.ground('road',-90,z-6,-16,z+6,.001,0xffffff);W.ground('road',16,z-6,58,z+6,.001,0xffffff);
 for(let x=-14;x<15;x+=2.2){if(Math.abs(x)<3.4)continue;W.ground('flat',x,z-9,x+1.1,z-6.5,.012,0xe8e8e0)}}
for(const s of[-1,1]){let a=-Z;for(const z of[...CROSS,Z+6]){const b=z-6;W.box(s*19,.08,(a+b)/2,6,.16,b-a,0xffffff,'walk',{uv:[0,0,2,(b-a)/3]});
 for(let q=a;q<b-.1;q+=2)W.box(s*16.1,.13,q+1,.35,.27,Math.min(2,b-q),((q/2)&1)?0x222222:0xf0f0ea);a=z+6}}
for(let z=-Z;z<Z;z+=6)for(const x of[-9.3,9.3])W.ground('flat',x-.09,z,x+.09,z+3,.012,0xe9e9df);
for(const x of[-15.4,15.4,-3.5,3.5])W.ground('flat',x-.08,-Z,x+.08,Z,.013,0xd8c060);
/* median with red-white kerb, grass and metro viaduct */
for(const[a,b]of[[-Z,-226],[-214,-6],[6,214],[226,Z]])W.box(0,.12,(a+b)/2,6,.24,b-a,0x777777,'flat',{top:'grass',tc:0xdddddd});
for(let z=-Z;z<Z;z+=2)if(!CROSS.some(c=>Math.abs(z+1-c)<6))for(const x of[-3.05,3.05])W.box(x,.16,z+1,.2,.34,2,(z/2&1)?0x202020:0xeeeeee);
for(let z=-405;z<=405;z+=30){W.box(0,4.4,z,1.7,8.8,1.9,0xaaa59a);W.box(0,8.4,z,6.4,1,2.2,0xb3aea3,'flat',{bottom:1});solid(0,z,1.8,2,9)}
W.box(0,9.25,0,7.6,.7,Z*2,0xb8b2a6,'flat',{bottom:1,tc:0x6f6a62});
for(const x of[-3.7,3.7]){W.box(x,9.95,0,.25,.9,Z*2,0xc4beb2);for(let z=-405;z<=405;z+=20){W.box(x*.95,11.8,z,.14,3.8,.14,0x55595e)}W.box(x*.55,13.6,0,.04,.04,Z*2,0x333333)}
for(const x of[-2.4,-1,1,2.4])W.box(x,9.66,0,.1,.12,Z*2,0x4a3e34);
/* station */
const STATION=100;
for(const s of[-1,1]){W.box(s*5.2,9.5,STATION,3,.5,56,0xb5aea0,'flat',{bottom:1});W.box(s*4.1,9.77,STATION,.5,.04,56,0xf4c430);for(const q of[-15,15])W.box(s*6.6,11.6,STATION+q,.2,3.8,26,0x7d98a8,'glass');for(let q=-26;q<=26;q+=13)W.box(s*4.2,11.6,STATION+q,.22,3.8,.22,0x666666)}
W.box(0,13.9,STATION,14,.35,58,0x2f6f56,'flat',{bottom:1});for(const q of[-12,12])for(const x of[-6.45,6.45])W.box(x,11.7,STATION+q,.06,1.1,4.4,0xffffff,'sign',{uv:[0,0,.001,.001]});for(const q of[-12,12])for(const x of[-6.4,6.4])W.box(x,11.7,STATION+q,.1,1.1,4.4,0xffffff,'sign',{uv:signUV(41)});for(let q=-24;q<=24;q+=6)W.ball(0,13.3,STATION+q,.25,.25,.25,0xffdf9a,6,'lamp');
for(const s of[-1,1]){W.box(s*6.72,13,STATION,.06,1.5,12,0xffffff,'sign',{uv:signUV(8)})}
for(let i=0;i<24;i++)W.box(19.5,.2+i*.38,STATION-14+i*.55,3,.4,.6,0x999488);
W.box(13.5,9.33,STATION,14.4,.34,3,0x999488,'flat',{bottom:1});

/* buildings */
const PLAT=[],WATER=[],ROOMS=[],spots=[],seats=[],lifts=[],people=[],pigeons=[];
const plat=(x0,x1,z0,z1,y)=>PLAT.push({x0,x1,z0,z1,y});
const SHOPS=[];let bid=0;
function building(x,z,w,d,h,face,style,sign){const k='f'+style;bid++;
 if(face){const fx0=x+face*(w/2),fronts=[];for(let q=-d/2+2.2;q<d/2-1;q+=3.8)fronts.push(q);const S={type:sign%8,id:bid,x:fx0+face*1,z,cz:z,fx:fx0,face,fronts,close:1260+((bid*37)%125)};SHOPS.push(S);spots.push({x:S.x,y:0,z,r:4.8,get label(){return openNow(S)?['দোকানে ঢুকুন','Enter shop']:['বন্ধ','Closed']},fn:()=>enterShop(S)});
  addHome(x+face*(w/2+.9),z-d/2+.6,h+1.8,x,z,w,d,Math.round(h/3.1),1000+bid);for(const[a,b,c,e]of[[0,d/2,w,.3],[0,-d/2,w,.3],[w/2,0,.3,d],[-w/2,0,.3,d]])solid(x+a,z+b,c,e,h+2.8,h+1.8);plat(x-w/2,x+w/2,z-d/2,z+d/2,h+1.8)}
 W.box(x,h/2+1.8,z,w,h-3.6+3.6,d,0xffffff,k,{s:[3.4,3.1],tc:0x8b857c});
 W.box(x,1.8,z,w+.12,3.6,d+.12,0x5b534c);solid(x,z,w,d,h+2);
 const top=h+1.8;
 for(const[a,b,c,e]of[[0,d/2,w,.3],[0,-d/2,w,.3],[w/2,0,.3,d],[-w/2,0,.3,d]])W.box(x+a,top+.45,z+b,c,.9,e,0xcfc6b4);
 for(let i=0;i<3;i++){const tx=x+rnd(w/3,-w/3),tz=z+rnd(d/3,-d/3);W.tube([tx,top,tz],[tx,top+1.5,tz],.8,.8,pick([0x222a33,0x1f4f8f,0xd8d8d0]),8)}
 W.box(x+w*.2,top+1,z-d*.2,w*.25,2,d*.25,0xc4b9a5);
 if(face){const fx=x+face*(w/2+.08);
  /* shop fronts */
  for(let q=-d/2+2.2;q<d/2-1;q+=3.8){W.box(fx,1.35,z+q,.1,2.7,3.1,pick([0x2b3138,0x3a2f28,0x6d7a80,0x222222]),'glass');W.box(fx+face*.02,2.85,z+q,.1,.25,3.3,0xd8d2c4)}
  W.box(fx+face*.6,3.05,z,1.3,.14,d*.92,pick([0x9b2c2c,0x23576b,0x5a5a5a,0xc08a2a]),'flat',{bottom:1});
  W.box(fx+face*.14,3.95,z,.18,1.45,Math.min(d*.85,11),0xffffff,'sign',{uv:signUV(sign)});
  if(style!==5)for(let y=7.4;y<h;y+=3.1)for(let q=-d/2+3;q<d/2-2;q+=5.6){if(rnd()<.35)continue;W.box(fx+face*.45,y-1.2,z+q,.9,.14,3.2,0xd9d2c3,'flat',{bottom:1});W.box(fx+face*.88,y-.65,z+q,.05,.08,3.2,0x333333);for(let r=-1.5;r<=1.5;r+=.5)W.box(fx+face*.88,y-.9,z+q+r,.04,.5,.04,0x333333);if(rnd()<.3)W.box(fx+face*.86,y-.75,z+q+rnd(1,-1),.06,.55,.8,pick([0xc0392b,0x2471a3,0xf1c40f,0x8e44ad,0x239b56]))}
  for(let y=8;y<h;y+=rnd(7,4))W.box(fx+face*.25,y,z+rnd(d/2-1,-d/2+1),.45,.55,1,0xd7d9d6)
 }}
const nearCross=(a,b)=>CROSS.some(c=>b>c-8&&a<c+8);
let sg=0;
function strip(x,face,z0,z1,depthW){let z=z0;while(z<z1){const d=rnd(16,9),a=z,b=z+d;z=b+rnd(1.6,.3);if(nearCross(a,b)){z=a+2;continue}
 const old=a<-130,up=a>130;const style=old?pick([6,6,6,3,1]):up?pick([5,5,2,0,4]):pick([0,1,2,3,4,5,0]);
 building(x,a+d/2,depthW,d,old?rnd(14,8):up?rnd(34,18):rnd(27,12),face,style,old&&rnd()<.15?15:(sg++)%8)}}
strip(-29,1,-Z,Z,12);strip(29,-1,-Z,-14,12);strip(29,-1,14,42,12);strip(29,-1,128,Z,12);
function skyline(x0,x1,z0,z1){for(let x=x0;x<=x1;x+=19)for(let z=z0;z<z1;z+=rnd(24,16)){if(nearCross(z-8,z+8)&&x<100&&x>-92)continue;const h=rnd(30,9),w=rnd(14,9),d=rnd(14,9);W.box(x,h/2,z,w,h,d,0xffffff,'f'+pick([0,1,2,3,5,6]),{s:[3.4,3.1],tc:0x8b857c});solid(x,z,w,d,h);W.box(x,h+.8,z,2,1.6,2,0x2a3644);const f=x<0?1:-1;plat(x-w/2,x+w/2,z-d/2,z+d/2,h);for(const[a,b,c,e]of[[0,d/2,w,.3],[0,-d/2,w,.3],[w/2,0,.3,d],[-w/2,0,.3,d]]){W.box(x+a,h+.4,z+b,c,.8,e,0xcfc6b4);solid(x+a,z+b,c,e,h+1,h)}W.box(x+f*(w/2+.05),1.2,z,.1,2.4,1.5,0x3b2a1e);addHome(x+f*(w/2+.9),z,h,x,z,w,d,Math.round(h/3.1),3000+(++bid))}}
skyline(-84,-48,-Z,Z);skyline(46,52,-Z,-170);skyline(46,52,170,Z);skyline(162,200,-200,200);skyline(70,108,-300,-180);skyline(70,108,185,300);
/* street furniture */
function card(x,y,z,sz,col){const a=rnd(TAU),t=rnd(1.2,-1.2),u=[Math.cos(a)*sz,0,Math.sin(a)*sz],v=[-Math.sin(a)*Math.sin(t)*sz,Math.cos(t)*sz,Math.cos(a)*Math.sin(t)*sz],n=[-Math.sin(a)*Math.cos(t),Math.sin(t)*-1,Math.cos(a)*Math.cos(t)],P0=(i,j)=>[x+u[0]*i+v[0]*j,y+u[1]*i+v[1]*j,z+u[2]*i+v[2]*j];
 W.quad('leaf',P0(-1,-1),P0(1,-1),P0(1,1),P0(-1,1),n,[0,0,1,1],hex(col))}
function tree(x,z,fl){const h=rnd(3.8,2.8);W.tube([x,0,z],[x+rnd(.3,-.3),h,z],.28,.17,0x5a4332,8);
 for(let i=0;i<5;i++){const a=rnd(TAU),bx=x+Math.cos(a)*1.5,bz=z+Math.sin(a)*1.5;W.tube([x,h*.7,z],[bx,h+rnd(1.4,.5),bz],.11,.04,0x5a4332,5,'flat',false)}
 for(let i=0;i<30;i++){const a=rnd(TAU),q=Math.sqrt(rnd(1))*2.5,red=fl&&rnd()<.6;card(x+Math.cos(a)*q,h+.3+rnd(2.4)*(1-q/4),z+Math.sin(a)*q,rnd(1.1,.7),red?pick([0xff4a26,0xf2701f,0xe03a22]):pick([0x477f35,0x5a9a40,0x3b6c2e,0x6aa546]))}
 solid(x,z,.5,.5,4)}
for(let z=-405;z<410;z+=14){if(nearCross(z-2,z+2))continue;for(const s of[-1,1]){if(s>0&&Math.abs(z-STATION)<22)continue;tree(s*21,z+rnd(3,-3),rnd()<.45)}}
for(let z=-150;z<158;z+=11)if(Math.abs(z)>9)tree(59,z,rnd()<.5);
for(let z=-400;z<400;z+=36){if(nearCross(z-1,z+1))continue;for(const s of[-1,1]){const x=s*17;W.tube([x,0,z],[x,7,z],.11,.08,0x4c5258,6);W.box(x-s*.8,7,z,1.8,.1,.12,0x4c5258);W.box(x-s*1.6,6.92,z,.6,.16,.28,0xfff0c0,'lamp');solid(x,z,.3,.3,7)}}
/* utility poles and the familiar tangle of cables */
for(let z=-410;z<410;z+=22){for(const s of[-1,1]){const x=s*22.2;W.tube([x,0,z],[x,8,z],.15,.11,0x6b6257,6);W.box(x,7.6,z,1.2,.1,.1,0x333333);
 for(let i=0;i<5;i++){const y=6.3+i*.3,o=rnd(.5,-.5);W.tube([x+o,y,z],[x+o,y-rnd(.7,.3),z+11],.018,.018,0x111111,3,'flat',false);W.tube([x+o,y-.5,z+11],[x+o,y,z+22],.018,.018,0x111111,3,'flat',false)}}}
/* road-side stalls */
for(let z=-380;z<380;z+=47){if(nearCross(z-3,z+3)||Math.abs(z+82)<16)continue;const s=(z/47&1)?1:-1,x=s*20.4;W.box(x,.75,z,1.2,1.2,2,0x6e4b2a);W.box(x,2.3,z,1.8,.12,2.6,pick([0x1565c0,0xc62828,0x2e7d32]),'flat',{bottom:1});for(const q of[-1,1])W.box(x,1.6,z+q,.08,1.4,.08,0x444444);for(let i=0;i<14;i++)W.ball(x+rnd(.45,-.45),1.45,z+rnd(.8,-.8),.11,.11,.11,pick([0xe6a817,0x7cb342,0xd84315]),5);solid(x,z,1.2,2,2)}
/* Hatirjheel: jetty, arched bridge, railing */
W.box(66,-.05,0,10,.3,6,0x8b7355,'flat',{bottom:1});for(const x of[63,70])for(const z of[-2.8,2.8])W.tube([x,-1.4,z],[x,1.1,z],.16,.16,0x4e3b28,6);
for(const z of[-8,8])W.box(59.8,3.6,z,.3,7.2,.3,0x3b4650);W.box(59.8,6.8,0,.35,1.6,14,0xffffff,'sign',{uv:signUV(9)});
for(let z=-158;z<=158;z+=3){if(Math.abs(z)<5)continue;W.box(61.4,.55,z,.1,1.1,.1,0x2c4a6e);W.box(61.4,1.05,z+1.5,.08,.08,3,0x2c4a6e)}
{const bz=-90;for(let i=0;i<44;i++){const x=62+i*2,y=Math.sin(i/44*Math.PI)*5;W.box(x+1,y+.3,bz,2.05,.5,8,0xc9c4b8,'flat',{bottom:1,tc:0x55565a});for(const s of[-4,4]){W.box(x+1,y+1.3,bz+s,.12,1.5,.12,0xe8e8e8);W.box(x+1,y+2,bz+s,2.1,.12,.14,0xe8e8e8)}if(i%11===5)W.box(x,(y-1)/2,bz,1.4,y+1,7,0xb0a99c)}}
/* police box and helipad */
W.box(19.5,1.3,9.5,2.2,2.6,2.2,0x1f4e79);W.box(19.5,2.95,9.5,2.6,.7,2.6,0xffffff,'sign',{uv:signUV(13)});solid(19.5,9.5,2.2,2.2,3);
W.ground('flat',30,58,56,84,.02,0x55585c);for(let i=0;i<40;i++){const a=i/40*TAU;W.box(43+Math.cos(a)*9,.05,71+Math.sin(a)*9,.8,.05,.8,0xf4d03f)}
for(const[x,z,w,d]of[[39.5,71,1,9],[46.5,71,1,9],[43,71,7,1]])W.ground('flat',x-w/2,z-d/2,x+w/2,z+d/2,.04,0xffffff);


/* ---------- people ---------- */
function part(fn){const g=new Geo();fn(g);return g.build()}
const pcache={};
function person(o){const key=JSON.stringify(o);if(pcache[key])return pcache[key];const{skin,shirt,pant,hair,fem}=o;
 const torso=part(g=>{g.tube([0,.92,0],[0,1.2,0],fem?.155:.16,fem?.135:.15,shirt,10);g.tube([0,1.2,0],[0,1.45,0],fem?.135:.15,fem?.17:.205,shirt,10);g.ball(0,1.45,0,fem?.17:.205,.07,.13,shirt,10);g.tube([0,.9,0],[0,.99,0],.163,.163,0x2a211c,10);g.tube([0,1.46,0],[0,1.58,0],.055,.05,skin,8);
  g.ball(0,1.69,0,.11,.135,.115,skin,12);g.ball(0,1.675,.108,.022,.035,.025,skin,6);for(const s of[-1,1]){g.ball(s*.042,1.71,.102,.017,.011,.01,0x1b120c,6);g.box(s*.043,1.738,.108,.045,.011,.012,hair);g.ball(s*.112,1.69,0,.018,.032,.02,skin,6)}g.box(0,1.625,.104,.055,.014,.012,0x8a3f38);
  g.ball(0,1.755,-.018,.122,.095,.128,hair,12);g.ball(0,1.69,-.06,.112,.12,.08,hair,10);
  if(o.beard){g.ball(0,1.605,.06,.08,.05,.062,hair,10)}
  if(fem){g.ball(0,1.56,-.1,.13,.2,.07,hair,10);g.tube([0,.62,0],[0,1.05,0],.25,.16,shirt,12);g.tube([-.17,1.45,.11],[.1,.95,.19],.045,.045,o.scarf,6)}else{g.box(0,1.36,.168,.012,.3,.012,0xdddddd)}});
 const arm=s=>part(g=>{g.ball(0,0,0,.065,.065,.065,shirt);g.tube([0,0,0],[s*.03,-.3,0],.062,.048,shirt);g.tube([s*.03,-.3,0],[s*.045,-.56,.03],.045,.033,skin);g.ball(s*.048,-.62,.035,.035,.06,.045,skin)});
 const leg=()=>part(g=>{g.tube([0,0,0],[0,-.43,0],.092,.066,pant,12)}),shin=part(g=>{g.ball(0,0,0,.066,.066,.066,pant,10);g.tube([0,0,0],[0,-.2,-.008],.064,.06,pant,12);g.tube([0,-.2,-.008],[0,-.43,0],.06,.046,pant,12);g.ball(0,-.46,.05,.065,.05,.14,0x231a15,10)});
 return pcache[key]={torso,al:arm(1),ar:arm(-1),ll:leg(),lr:leg(),shin}}
const CHARS=[{n:['আরিফ','Arif'],skin:0xc08a66,shirt:0xaaa69d,pant:0x174a91,hair:0x594536,beard:0},{n:['নুসরাত','Nusrat'],skin:0xc08a66,shirt:0x8e2438,pant:0x20242c,hair:0x120c0a,fem:1,scarf:0xe2b04a},{n:['ইমরান','Imran'],skin:0x9c6644,shirt:0x3f5c3a,pant:0x4a4339,hair:0x0f0b08}];
function drawPerson(pm,x,y,z,h,ph,amp,sit,down,act){const R=down?trs(x,y+.16,z,h,-Math.PI/2):trs(x,y+(sit?-.42:Math.abs(Math.cos(ph))*.035*amp),z,h,0,0,1.08),at=(m,ox,oy,rx)=>draw(m,mul(R,trs(ox,oy,0,0,rx)));
 draw(pm.torso,R);const s=Math.sin(ph)*amp,c=Math.cos(ph)*amp;let al=sit?-.9:-s*.7,ar=sit?-.9:s*.7;
 if(act==='talk'){ar=-.75+Math.sin(time*4+x)*.35;al=-.15}else if(act==='punch'){ar=-1.45+Math.max(0,Math.sin(time*9+z))*-.35+.2;al=-.9-Math.max(0,Math.sin(time*9+z+2))*.7}else if(act==='aim'){al=ar=-1.35}
 at(pm.al,.22,1.41,al);at(pm.ar,-.22,1.41,ar);
 for(const[ox,sw,k,leg]of[[.095,s,c,pm.ll],[-.095,-s,-c,pm.lr]]){const M=mul(R,trs(ox,.93,0,0,sit?-1.45:sw*.65));draw(leg,M);draw(pm.shin,mul(M,trs(0,-.43,0,0,sit?1.45:Math.max(0,-k)*1.1)))}}
/* ---------- vehicles ---------- */
function wheels(g,xs,zs,r,w){for(const x of xs)for(const z of zs){const s=Math.sign(x)||1;g.tube([x-w/2,r,z],[x+w/2,r,z],r,r,0x141414,14);g.tube([x+s*w*.5,r,z],[x+s*w*.56,r,z],r*.6,r*.6,0xb9bec4,12,'paint');g.tube([x+s*w*.56,r,z],[x+s*w*.62,r,z],r*.18,r*.18,0x555555,8)}}
function lights(g,w,y,zf,zb){for(const s of[-1,1]){g.box(s*w,y,zf,.34,.16,.08,0xfff3cc,'lamp');g.box(s*w,y,zb,.34,.16,.08,0x8a0f0f,'paint')}g.box(0,y-.28,zf+.02,.55,.16,.04,0xeeeeee);g.box(0,y-.28,zb-.02,.55,.16,.04,0x1c7a46)}
const carM=(col,open)=>part(g=>{g.ext([[2.2,.38],[2.28,.62],[2.12,.82],[1.05,.98],[-1.55,1.02],[-2.2,.92],[-2.25,.4]],1.84,col,'paint',.95);
 if(!open){g.ext([[1.08,.97],[.35,1.45],[-.85,1.48],[-1.62,1.02]],1.66,0x233240,'glass',.82);g.ext([[.38,1.43],[.2,1.52],[-.8,1.54],[-.95,1.46]],1.4,col,'paint',.95);for(const s of[-.71,.71])g.tube([s,1,-.2],[s*.94,1.48,-.2],.04,.04,col,5,'paint')}
 else{g.ext([[1.1,.98],[.62,1.38],[.56,1.36],[.98,.98]],1.6,0x35495a,'glass',.92);g.box(0,1.03,-.35,1.55,.06,1.9,0x2a1c14);for(const x of[-.42,.42]){g.box(x,1.2,-.35,.55,.55,.18,0x7a4a2c);g.box(x,1.2,-1.15,.55,.5,.18,0x7a4a2c)}}
 for(const s of[-.93,.93]){g.box(s,.45,0,.06,.16,2,0x1a1a1a);g.box(s*1.07,1.08,.85,.22,.13,.1,col,'paint')}
 wheels(g,[-.86,.86],[1.45,-1.45],.37,.26);lights(g,.6,.7,2.24,-2.24)});
const busM=(col,sign)=>part(g=>{g.ext([[4.7,.55],[4.8,1.55],[4.55,3.05],[-4.6,3.1],[-4.75,.55]],2.55,0xe9e6de,'paint',.96);g.box(0,1.05,0,2.6,.75,9.3,col,'paint');
 for(let z=-3.9;z<=3.5;z+=1.2)g.box(0,2.2,z,2.58,.85,1,0x1e2b36,'glass');
 g.ext([[4.83,1.6],[4.62,2.75],[4.56,2.75],[4.75,1.6]],2.3,0x243542,'glass');g.box(0,2.98,4.62,1.9,.42,.1,0xffffff,'sign',{uv:signUV(sign)});
 for(const s of[-1.3,1.3])g.box(s,1.05,0,.04,.42,3.6,0xffffff,'sign',{uv:signUV(sign)});
 for(let i=0;i<22;i++)g.box(pick([-1.28,1.28]),rnd(1.5,.75),rnd(4,-4),.02,rnd(.08,.02),rnd(.7,.15),0x8a8780);
 g.box(0,3.2,0,1.9,.14,7,0x777777);wheels(g,[-1.15,1.15],[3.1,-2.9],.52,.34);lights(g,.85,.95,4.79,-4.76)});
const cngM=()=>part(g=>{g.ext([[1.3,.38],[1.38,.8],[.95,1.05],[-1.2,1.05],[-1.25,.38]],1.35,0x1f7a4c);g.ext([[1,1.03],[.72,1.82],[.3,1.98],[-1.1,1.96],[-1.25,1.05]],1.34,0x17633d,'paint',.9);
 for(const s of[-.66,.66]){g.box(s,1.38,-.35,.04,.55,.9,0x0d1a14);for(let z=-.75;z<.1;z+=.14)g.box(s*1.02,1.38,z,.02,.55,.025,0x9aa5a0)}g.ext([[1.01,1.12],[.76,1.78],[.72,1.78],[.97,1.12]],1.1,0x2c3e4a,'glass');
 g.box(0,.72,1.37,.3,.2,.06,0xfff3cc,'lamp');g.box(0,.5,1.38,.6,.15,.04,0xeeeeee);wheels(g,[0],[1.05],.29,.16);wheels(g,[-.62,.62],[-.85],.3,.18)});
const bikeM=(col)=>part(g=>{wheels(g,[0],[.72,-.72],.34,.11);g.tube([0,.34,.72],[0,1.02,.45],.045,.045,0xaaaaaa,6,'paint');g.tube([-.32,1.08,.42],[.32,1.08,.42],.03,.03,0x222222,6);g.ball(0,.8,.18,.17,.17,.34,col,10,'paint');g.box(0,.78,-.3,.26,.14,.66,0x151515);g.ball(0,.5,0,.16,.18,.25,0x444444,8,'paint');g.tube([.14,.38,-.1],[.14,.45,-.95],.05,.06,0x999999,8,'paint');g.tube([0,.34,-.72],[0,.75,-.35],.04,.04,0x333333,5);g.ball(0,.95,.55,.1,.1,.08,0xfff3cc,8,'lamp');g.ball(0,.74,-.72,.09,.07,.2,col,8,'paint')});
const rickM=(col)=>part(g=>{wheels(g,[0],[1],.34,.07);wheels(g,[-.55,.55],[-.55],.36,.07);g.tube([0,.34,1],[0,1.15,.75],.035,.035,0x2e7d32,6);g.tube([0,.7,.8],[0,.6,-.55],.04,.04,0x2e7d32,6);g.tube([-.3,1.18,.73],[.3,1.18,.73],.025,.025,0x222222,5);g.box(0,.85,-.55,1,.14,.55,0xb02a2a);g.box(0,1.2,-.85,1,.65,.1,col);g.ext([[-.95,1.45],[-.9,1.95],[-.5,2.12],[-.15,2.02],[-.55,1.95],[-.78,1.7]],1.06,col,'flat');for(const s of[-.54,.54])g.box(s,.95,-.55,.05,.3,.55,0xf4c430)});
const heliM=part(g=>{g.ball(0,1.55,.3,1.05,1,1.9,0xf2f2ee,14,'paint');g.ball(0,1.7,1.32,.86,.76,.98,0x26404f,12,'glass');g.box(0,1.25,0,2.14,.2,2.4,0xc0392b,'paint');g.tube([0,1.7,-1],[0,1.95,-5],.42,.13,0xf2f2ee,10,'paint');g.ext([[-4.5,1.9],[-5.1,3.1],[-5.4,3.1],[-5.2,1.9]],.12,0xc0392b);g.tube([0,2.5,.1],[0,3.05,.1],.14,.1,0x333333,8);
 for(const s of[-.95,.95]){g.tube([s,.1,-1.3],[s,.1,1.8],.07,.07,0x555555,6);for(const z of[-.6,1])g.tube([s,.1,z],[s*.7,1,z],.05,.05,0x555555,5)}});
const rotorM=part(g=>{for(let i=0;i<4;i++){const a=i*TAU/4;g.tube([0,0,0],[Math.cos(a)*4.6,0,Math.sin(a)*4.6],.09,.05,0x222222,5)}});
const boatM=part(g=>{g.ext([[4.6,.55],[3.2,-.25],[-3.8,-.25],[-4.1,.6]],3,0x2e8b57);g.ext([[4.9,.75],[4.6,.5],[-4.1,.55],[-4.2,.8]],3.2,0xf4f4f0);
 for(const s of[-1.4,1.4]){for(let z=-3.4;z<=2.4;z+=1.15)g.box(s,1.6,z,.08,1.7,.08,0xe8e8e8);g.box(s,1.15,-.5,.06,.7,5.9,0xf4f4f0)}g.box(0,2.55,-.5,3.2,.18,6.5,0xf4f4f0,'paint',{bottom:1});g.ext([[2.75,.75],[2.45,2.45],[2.35,2.45],[2.6,.75]],2.8,0x35566b,'glass');
 for(const s of[-1.62,1.62])g.box(s,.6,0,.04,.5,3.4,0xffffff,'sign',{uv:signUV(14)});for(let z=-2.8;z<1.5;z+=1.1)for(const x of[-.7,.7]){g.box(x,.95,z,.7,.12,.5,0x1f4e9e);g.box(x,1.3,z-.25,.7,.6,.1,0x1f4e9e)}});
const trainCar=nose=>part(g=>{if(nose)g.ext([[8.6,0],[9.5,1],[8.4,3.1],[-8.4,3.1],[-8.4,0]],3,0xe4e7e6,'paint',.94);else g.ext([[8.4,0],[8.4,3.1],[-8.4,3.1],[-8.4,0]],3,0xe4e7e6,'paint',.94);
 for(let z=-6.3;z<=6.4;z+=4.2){g.box(0,1.45,z,3.04,2.3,1.3,0xb8262b,'paint');g.box(0,1.9,z,3.06,.9,.8,0x1c2a33,'glass')}for(let z=-4.2;z<=4.3;z+=4.2)g.box(0,1.95,z,3.02,1,2.3,0x1c2a33,'glass');
 g.box(0,.55,0,3.06,.22,16.6,0x14794b,'paint');g.box(0,3.25,0,2,.3,9,0x9aa0a4);for(const z of[-5,5])g.box(0,-.2,z,2.2,.45,3,0x2a2a2a);for(const s of[-1.54,1.54])g.box(s,2.75,0,.03,.4,3.2,0xffffff,'sign',{uv:signUV(12)});if(nose){g.ext([[9.36,1.25],[8.6,2.65],[8.52,2.65],[9.28,1.25]],2.4,0x14222c,'glass');for(const s of[-.9,.9])g.box(s,.75,9.3,.35,.18,.2,0xfff3cc,'lamp')}});
const train={z:-250,v:0,dir:1,wait:0,nose:trainCar(true),mid:trainCar(false),len:5};

const KIND={car:{m:()=>carM(pick([0xd5d8da,0x8b1d1d,0x1c2c4a,0x2b2b2b,0xf0f0ea,0x6b7b85])),r:1.5,len:4.6,max:30,acc:11,turn:1.7,name:['গাড়ি','Car']},
 open:{m:()=>carM(0xc62828,true),r:1.5,len:4.6,max:34,acc:13,turn:1.8,name:['কনভার্টিবল','Convertible']},
 bus:{m:()=>rnd()<.5?busM(0xc0392b,10):busM(0x1f5fa8,11),r:2.2,len:9.8,max:19,acc:5,turn:1,name:['লোকাল বাস','Local bus']},
 cng:{m:cngM,r:1.1,len:2.8,max:18,acc:7,turn:2.2,name:['সিএনজি','CNG']},
 bike:{m:()=>bikeM(pick([0xc0392b,0x1a1a1a,0x1f618d])),r:.6,len:2,max:33,acc:15,turn:2.3,name:['মোটরসাইকেল','Motorbike']},
 rick:{m:()=>rickM(pick([0x1565c0,0x00897b,0xad1457])),r:1,len:2.3,max:6,acc:3,turn:2,name:['রিকশা','Rickshaw']},
 heli:{m:()=>heliM,r:2.4,len:6,max:28,acc:9,turn:1.6,name:['হেলিকপ্টার','Helicopter']},
 plane:{m:()=>planeM,r:3,len:14,max:70,acc:11,turn:.7,name:['বিমান','Plane']},
 canoe:{m:()=>canoeM,r:1,len:4.6,max:6,acc:3,turn:1.2,name:['নৌকা','Boat']},
 boat:{m:()=>boatM,r:2.6,len:9,max:14,acc:5,turn:.9,name:['ওয়াটার ট্যাক্সি','Water taxi']}};
const canoeM=part(g=>{g.ext([[2.6,.55],[1.6,0],[-1.6,0],[-2.6,.55]],1.2,0x4a2f1d,'paint');g.box(0,.52,0,.85,.06,3.2,0x2a190e);for(const z of[-1,0,1])g.box(0,.6,z,1.1,.08,.25,0x8a6a45);g.tube([.5,.9,-1.6],[1.4,-.1,-1.9],.04,.04,0x7a5a3a,6)});
const planeM=part(g=>{g.tube([0,2.2,-5.5],[0,2.2,4.5],1.15,1.15,0xf4f4f2,14,'paint');g.ball(0,2.2,4.5,1.15,1.15,2.4,0xf4f4f2,14,'paint');g.tube([0,2.2,-5.5],[0,2.7,-8.5],1.15,.25,0xf4f4f2,14,'paint');g.ball(0,2.55,5.7,.75,.4,.8,0x1c2a3a,8,'glass');
 g.box(0,1.9,.2,15,.18,2.2,0xdfe3e8,'paint',{bottom:1});g.box(0,2.7,-7.6,6,.14,1.2,0xdfe3e8,'paint',{bottom:1});g.ext([[-6.6,3],[-8.2,5.6],[-9,5.6],[-8.6,2.8]],.2,0x0e7c66);for(const s of[-1,1]){g.tube([s*3.6,1.35,-.4],[s*3.6,1.35,1.8],.55,.55,0x0e7c66,12,'paint');g.tube([s*1.2,.45,0],[s*1.2,1.6,0],.08,.08,0x666666,6)}g.box(0,2,0,2.36,.22,9,0x0e7c66,'paint');
 for(let z=-4;z<=3.6;z+=.9)g.box(0,2.55,z,2.34,.32,.34,0x22303c,'glass');wheels(g,[-1.2,1.2],[0],.45,.3);wheels(g,[0],[4.4],.35,.2)});
const cockpitM=part(g=>{g.box(0,1,.95,1.7,.24,.5,0x23262b);g.box(0,.86,1.1,1.75,.2,.3,0x15171a);g.box(.12,1.13,.74,.22,.12,.04,0x1d5f7a);
 for(let i=0;i<14;i++){const a=i/14*TAU,b=(i+1)/14*TAU;g.tube([-.4+Math.cos(a)*.21,1.07+Math.sin(a)*.21,.66],[-.4+Math.cos(b)*.21,1.07+Math.sin(b)*.21,.66],.028,.028,0x111111,6)}g.box(-.4,1.07,.66,.4,.04,.04,0x333333);
 for(const s of[-.84,.84]){g.tube([s,1.05,1.2],[s*.92,1.74,.42],.045,.045,0x1b1d20,6);g.box(s,.82,0,.1,.4,2.2,0x2a2d32);g.box(s*.93,1.76,-.3,.1,.08,1.5,0x1b1d20)}
 g.box(0,1.8,-.4,1.7,.06,1.4,0xcfc8bc,'flat',{bottom:1});for(const x of[-.42,.42]){g.box(x,.7,-.95,.6,.8,.16,0x4b3a30);g.box(x,.45,-.6,.6,.14,.6,0x4b3a30)}g.box(0,.32,0,1.75,.06,2.4,0x18191c)});
const mk=(type,x,z,h=0,extra={})=>Object.assign({type,x,y:0,z,h,v:0,m:KIND[type].m(),rot:0},extra);
const parked=[mk('open',15,-14),mk('car',34,2,-Math.PI/2),mk('cng',15,26),mk('bike',15,-24),mk('bus',-14.9,36,Math.PI),mk('heli',43,71,0),mk('boat',68,9,0,{y:-.45})];
parked.push(mk('plane',-175,285,-Math.PI/2),mk('canoe',-292.5,-330,0,{y:-.1}),mk('car',-108,40),mk('cng',-108,-20),mk('car',-132,186,Math.PI),mk('bike',-132,-242));
const traffic=[];
const LANES=[{x:6.4,d:1},{x:12,d:1},{x:-6.4,d:-1},{x:-12,d:-1}];
LANES.forEach((l,li)=>{for(let i=0;i<11;i++){const t=(li%2)?pick(['bus','bus','car','cng','rick','rick','bike']):pick(['car','car','car','cng','bike','bus']);const z=-400+i*73+rnd(30)+li*11;if(Math.abs(z)<45)continue;
 const o=mk(t,l.x,z,l.d>0?0:Math.PI,{lane:li,d:l.d,cruise:Math.min(KIND[t].max,rnd(13,9))});if(t==='rick')o.cruise=rnd(5,3.5);traffic.push(o)}});

/* ---------- NPCs ---------- */
const npcs=[];
const looks=[];for(let i=0;i<10;i++){const fem=i%3===1;looks.push(person({skin:pick([0xb57a55,0xa66d48,0xc58e68,0x8f5b3c]),shirt:pick([0x3b6ea5,0xb23a48,0xe8e4da,0x2f7d5b,0x6a4c93,0xd9902f,0x333a44,0x7fb3c8]),pant:pick([0x222428,0x3b4252,0x54493c,0x1f2f4a]),hair:pick([0x15100d,0x0d0a09,0x2a1d14]),fem,scarf:pick([0xf2c14e,0xdddddd,0x2a9d8f]),beard:!fem&&rnd()<.35}))}
for(let i=0;i<70;i++){const side=rnd()<.5?-1:1;npcs.push({x:side*rnd(20,17.6),z:i<36?rnd(70,-70):rnd(390,-390),dir:rnd()<.5?1:-1,sp:rnd(1.6,.8),ph:rnd(9),l:pick(looks)})}
const police={l:person({skin:0xa66d48,shirt:0x9cc3e6,pant:0x1b2a4a,hair:0x1b2a4a})};

/* ========== v2: walkable floors, enterable buildings, landmarks ========== */

function floorAt(x,z,y){let g=Math.abs(x)>16&&Math.abs(x)<22&&Math.abs(z)<420?.16:(Math.abs(x)<3?.24:0);
 for(const p of PLAT)if(x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1){let h=p.y;if(p.ax){const t=clamp(p.ax==='x'?(x-p.x0)/(p.x1-p.x0):(z-p.z0)/(p.z1-p.z0),0,1);h=p.y+(p.y1-p.y)*t}if(h<=y+.6&&h>g)g=h}return g}

/* stairs: smooth ramp for physics, steps for looks, solid underneath */
function stairs(x0,x1,z0,z1,y0,y1,ax,col=0x9d978c){PLAT.push({x0,x1,z0,z1,y:y0,y1,ax});const L=ax==='x'?x1-x0:z1-z0,n=Math.max(4,Math.round(Math.abs(y1-y0)/.24));
 for(let i=0;i<n;i++){const t=(i+.5)/n,y=lerp(y0,y1,t)-.14;if(ax==='x')W.box(x0+L*t,y,(z0+z1)/2,L/n+.03,.28,z1-z0,col,'flat',{bottom:1});else W.box((x0+x1)/2,y,z0+L*t,x1-x0,.28,L/n+.03,col,'flat',{bottom:1})}
 const base=Math.min(y0,y1);for(let q=0;q<L-.1;q+=1.5){const a=q/L,b=Math.min(1,(q+1.5)/L),h=Math.min(lerp(y0,y1,a),lerp(y0,y1,b));if(h-base<1)continue;
  if(ax==='x')solids.push({x0:x0+q,x1:x0+Math.min(L,q+1.5),z0,z1,h:h-.2,y0:base});else solids.push({x0,x1,z0:z0+q,z1:z0+Math.min(L,q+1.5),h:h-.2,y0:base})}}
const sign=(x,y,z,w,h,i,axis='x')=>W.box(x,y,z,axis==='x'?.1:w,h,axis==='x'?w:.1,0xffffff,'sign',{uv:signUV(i)});
const block=(x,y,z,w,h,d,c,k='flat')=>{W.box(x,y+h/2,z,w,h,d,c,k,{bottom:1});solid(x,z,w,d,y+h,y)};
/* overbridge and station are now really walkable */
{const bz=-90;W.box(0,5.45,bz,41,.3,4,0x8f8a80,'flat',{bottom:1});plat(-20.5,20.5,bz-2,bz+2,5.6);
 for(const x of[-17,17])for(const z of[bz-1.6,bz+1.6])W.tube([x,0,z],[x,5.4,z],.14,.14,0x2f6f56,8);
 W.box(0,6.6,bz-2,41,.12,.12,0x2f6f56);W.box(0,6.6,bz+2,35,.12,.12,0x2f6f56);for(let x=-20;x<=20;x+=1.6){W.box(x,6.1,bz-2,.07,1,.07,0x2f6f56);if(Math.abs(x)<17.4)W.box(x,6.1,bz+2,.07,1,.07,0x2f6f56)}
 sign(0,5,bz-2.1,10,1,0,'z');solid(0,bz-2.15,41,.2,6.8,5.6);solid(0,bz+2.15,34.6,.2,6.8,5.6);
 for(const s of[-1,1]){solid(s*20.7,bz,.2,4.4,6.8,5.6);stairs(s>0?17.5:-20.5,s>0?20.5:-17.5,bz+2,bz+14,5.6,.16,'z')}}
stairs(18,21,STATION-14,STATION-.8,.16,9.5,'z',0x999488);
plat(6,21,STATION-1.5,STATION+1.5,9.5);plat(3.7,6.7,STATION-28,STATION+28,9.75);plat(-6.7,-3.7,STATION-28,STATION+28,9.75);
solid(3.5,STATION,.2,56,11,9.5);for(const q of[-15,15])solid(6.8,STATION+q,.2,27,11,9.5);solid(5,STATION-28.2,3.4,.2,11,9.5);solid(5,STATION+28.2,3.4,.2,11,9.5);
solid(12.4,STATION-1.65,11,.2,10.6,9.5);solid(14,STATION+1.65,14.4,.2,10.6,9.5);solid(21.2,STATION,.2,3.4,10.6,9.5);
for(let q=-28;q<=28;q+=7){let a=null;for(let i=0;i<=10;i++){const t=i/10*Math.PI,b=[Math.cos(t)*7,13.6+Math.sin(t)*2.6,STATION+q];if(a)W.tube(a,b,.1,.1,0xf2f2f2,5,'flat',false);a=b}}

/* western avenue */
W.ground('road',-127,-260,-113,300,.014,0xffffff);W.ground('road',-280,-6,-90,6,.016,0xffffff);
for(let z=-256;z<296;z+=6)W.ground('flat',-120.1,z,-119.9,z+3,.03,0xf2c230);
for(let z=-250;z<300;z+=24){if(Math.abs(z)<12)continue;for(const x of[-129,-111]){W.tube([x,0,z],[x,5,z],.09,.07,0x222222,6);W.ball(x,5.2,z,.32,.32,.32,0xfff6d8,8,'lamp');solid(x,z,.25,.25,5)}}

/* ---- enterable towers ---- */
const FH=4;
function counter(x,y,z,face,signI,label,fn,cols){block(x,y,z,1,1.05,4,0x7a5230);sign(x-face*.9,y+2.7,z,3.6,.8,signI);
 for(let i=0;i<14;i++){const c=pick(cols);W.box(x,y+1.2+((i%2)*.05),z-1.7+i*.26,.3,.28,.2,c)}
 for(let h=0;h<3;h++){W.box(x-face*1.25,y+.6+h*.7,z,.4,.08,4,0x8b8378);for(let i=0;i<10;i++)W.box(x-face*1.25,y+.82+h*.7,z-1.7+i*.38,.28,rnd(.45,.25),.26,pick(cols))}
 people.push({x:x-face*.65,y,z:z+.8,h:face>0?Math.PI/2:-Math.PI/2,l:looks[spots.length%10]});
 spots.push({x:x+face*1.3,y,z,r:1.9,label,fn})}
function chair(x,y,z,h){W.box(x,y+.45,z,.55,.08,.55,0x8a5a33,'flat',{bottom:1});W.box(x-Math.sin(h)*.27,y+.75,z-Math.cos(h)*.27,Math.abs(Math.cos(h))>.5?.55:.07,.55,Math.abs(Math.cos(h))>.5?.07:.55,0x8a5a33);for(const a of[-.22,.22])for(const b of[-.22,.22])W.box(x+a,y+.22,z+b,.06,.44,.06,0x333333);seats.push({x,y,z,h});
 spots.push({x,y,z,r:1,label:['বসুন','Sit'],fn:()=>sit(x,y,z,h)})}
function table(x,y,z){W.tube([x,y,z],[x,y+.78,z],.08,.08,0x333333,8);W.tube([x,y+.78,z],[x,y+.84,z],.6,.6,0xd9c9a8,16);solid(x,z,.8,.8,y+.9,y);chair(x-1.05,y,z,Math.PI/2);chair(x+1.05,y,z,-Math.PI/2)}
function bed(x,y,z){block(x,y,z,2.3,.45,3.1,0x6b4429);W.box(x,y+.55,z,2.1,.22,2.9,0xf1ede4);W.box(x,y+.68,z+.45,2.14,.1,1.9,0x7d2b3a);W.box(x,y+.74,z-1,1.4,.18,.55,0xffffff);W.box(x,y+.9,z-1.6,2.3,1,.16,0x6b4429);
 spots.push({x,y,z:z+2,r:1.4,label:['ঘুমান','Sleep'],fn:()=>{clock=(clock+480)%1440;say(T('৮ ঘণ্টা ঘুমালেন','You slept 8 hours'))}})}
function washroom(x,y,z,s){/* s: side of door */block(x,y,z-1.8,3.4,2.6,.15,0xbfd6dd);block(x-1.7,y,z,.15,2.6,3.6,0xbfd6dd);block(x+1.7,y,z,.15,2.6,3.6,0xbfd6dd);block(x-1.15,y,z+1.8,1.1,2.6,.15,0xbfd6dd);
 sign(x+.55,y+2.9,z+1.8,2.2,.55,28,'z');W.tube([x-.8,y,z-1.1],[x-.8,y+.45,z-1.1],.28,.34,0xffffff,12);W.box(x-.8,y+.8,z-1.55,.7,.6,.25,0xffffff);W.box(x+1,y+.85,z-1.45,.8,.14,.5,0xffffff);W.box(x+1,y+1.55,z-1.68,.7,.8,.04,0x9fc4d4,'glass');
 solid(x-.8,z-1.2,.7,.9,y+1,y);spots.push({x:x+.3,y,z,r:1.1,label:['হাত ধুন','Wash'],fn:()=>say(T('ফ্রেশ হলেন','Freshened up'))})}
/* face=+1: door on +x side */
function tower(t){const{x,z,w,d,n,face,col,signI,name,floors}=t,H=n*FH+.2,x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,fx=face>0?x1:x0,bx=face>0?x0:x1;
 ROOMS.push([x0+.25,-.2,z0+.25,x1-.25,H-.15,z1-.25]);
 /* shell */
 W.box(bx+face*.15,H/2,z,.3,H,d,col);solid(bx+face*.15,z,.3,d,H);
 for(const q of[z0+.15,z1-.15]){W.box(x,H/2,q,w,H,.3,col);solid(x,q,w,.3,H)}
 const door=4.4;for(const q of[-1,1]){const len=(d-door)/2,cz=z+q*(door/2+len/2);solid(fx-face*.15,cz,.3,len,H);W.box(fx-face*.15,.6,cz,.3,1.2,len,col);W.box(fx-face*.15,3.55,cz,.3,.9,len,col);for(let u=-len/2;u<=len/2+.01;u+=len/3)W.box(fx-face*.15,2.15,cz+u,.3,1.9,.18,col);W.box(fx-face*.2,2.15,cz,.05,1.9,len,0x6f93a8,'glass')}
 if(n>1){solid(fx-face*.15,z,.3,door,H,FH-.2);for(let k=1;k<n;k++){W.box(fx-face*.15,k*FH+.5,z,.3,1,d,col);W.box(fx-face*.2,k*FH+2.1,z,.08,2.2,d-.6,0x4f7f9a,'glass');for(let q=z0+2;q<z1;q+=3)W.box(fx-face*.1,k*FH+2.1,q,.25,2.2,.2,col);W.box(fx-face*.15,k*FH+3.6,z,.3,.8,d,col)}}
 else W.box(fx-face*.15,(H+3.1)/2,z,.3,H-3.1,door,col);
 sign(fx+face*.1,3.55,z,Math.min(10,d*.6),.9,signI);W.box(x,H+.15,z,w+.5,.3,d+.5,0x8b857c,'flat',{bottom:1});
 W.ground('tile',x0+.3,z0+.3,x1-.3,z1-.3,.03,0xffffff,2);
 /* floors, stairwells (alternating sides), lift */
 const sx0=x-5.5,sx1=x+5.5;
 for(let k=1;k<n;k++){const y=k*FH,south=(k-1)%2===0; /* hole above the flight arriving here */
  const hz0=south?z0+.3:z1-2.9,hz1=south?z0+2.9:z1-.3;
  const slab=(a,b,c,e)=>{W.box((a+b)/2,y-.11,(c+e)/2,b-a,.22,e-c,0xd8d2c8,'flat',{bottom:1,top:'tile',tc:0xffffff});plat(a,b,c,e,y)};
  slab(x0+.3,x1-.3,south?hz1:z0+.3,south?z1-.3:hz0);slab(x0+.3,sx0,hz0,hz1);slab(sx1,x1-.3,hz0,hz1);
  const rz=south?hz1:hz0;solid(x,rz,sx1-sx0-1.6,.15,y+1.1,y);W.box(x,y+1,rz,sx1-sx0-1.6,.08,.08,0x444444);for(let q=sx0+.8;q<sx1-.7;q+=.8)W.box(q,y+.5,rz,.05,1,.05,0x555555)}
 for(let k=0;k<n-1;k++){const south=k%2===0,a=south?z0+.3:z1-2.9,b=south?z0+2.9:z1-.3,dir=k%2===0;
  stairs(sx0,sx1,a,b,dir?k*FH+(k?0:.03):(k+1)*FH,dir?(k+1)*FH:k*FH,'x');const rz=south?b:a;
  for(let q=0;q<10;q++){const xx=sx0+1.1*q+.55,t=(xx-sx0)/11,yy=k*FH+FH*(dir?t:1-t);W.box(xx,yy+.95,rz,1.15,.09,.09,0x333333);W.box(xx,yy+.45,rz,.06,.95,.06,0x555555);if(q>0&&q<9)solid(xx,rz,1.1,.12,yy+1,Math.max(k*FH,yy-1.2))}}
 for(let k=0;k<n;k++){const y=k*FH;W.box(x,y+FH-.28,z,.25,.06,d*.5,0xfff4d6,'lamp');floors[k]&&floors[k](x,y,z,{x0,x1,z0,z1,face,w,d})}
 if(n>1){const lx=bx+face*1.6,lz=z;for(let k=0;k<n;k++){const y=k*FH;W.box(lx-face*1.2,y+1.5,lz,.1,3,2.6,0xb9bec4,'paint');for(const q of[-1.35,1.35])block(lx-face*.4,y,lz+q,1.8,3,.12,0x8d949b);sign(lx-face*1.1,y+3.25,lz,2,.45,31);W.box(lx+face*.45,y+1.3,lz+1.48,.08,.4,.2,0xff9800,'lamp')}
  lifts.push({x:lx,z:lz,n});for(let k=0;k<n;k++)spots.push({x:lx,y:k*FH,z:lz,r:1.5,label:['লিফট','Lift'],fn:()=>liftMenu(n)})}}
/* floor themes */
const food=(x,y,z,B)=>{const bx=B.face>0?B.x0+4.6:B.x1-4.6;counter(bx,y,z-B.d*.22,B.face,24,['খাবার','Food'],()=>shop(FOOD),[0xe6a817,0xd84315,0xf5e6c4,0x8d6e63,0x7cb342]);counter(bx,y,z+B.d*.22,B.face,5,['চা-নাস্তা','Snacks'],()=>shop(SNACK),[0xffffff,0xc62828,0xd7a86e]);for(const a of[-4,3.5])for(const b of[-.2,.2])table(x+a*B.face,y,z+b*B.d)};
const clothes=(x,y,z,B)=>{const bx=B.face>0?B.x0+4.6:B.x1-4.6;counter(bx,y,z-B.d*.2,B.face,25,['পোশাক','Clothes'],()=>shop(WEAR),[0x1565c0,0xad1457,0x2e7d32,0xf9a825,0x6a1b9a]);for(const b of[-2.6,2.6]){W.box(x+2,y+1.7,z+b,6,.07,.07,0x888888);for(let i=0;i<16;i++)W.box(x-.8+i*.36,y+1.15,z+b,.12,1,.6,pick([0x1565c0,0xad1457,0x2e7d32,0xf9a825,0x37474f,0xeeeeee]));solid(x+2,z+b,6,.6,y+1.8,y)}
 people.push({x:x+4,y,z,h:-1.6,l:looks[1]})};
const mobile=(x,y,z,B)=>{const bx=B.face>0?B.x0+4.6:B.x1-4.6;counter(bx,y,z-B.d*.2,B.face,26,['মোবাইল','Phones'],()=>shop(TECH),[0x111111,0x37474f,0x90a4ae,0x1a237e]);counter(bx,y,z+B.d*.2,B.face,6,['ইলেকট্রনিক্স','Gadgets'],()=>shop(TECH),[0x263238,0xb0bec5]);for(const a of[0,4])for(const b of[-2.5,2.5]){block(x+a,y,z+b,2.4,.9,1,0x2c3e50);for(let i=0;i<6;i++)W.box(x+a-1+i*.4,y+.93,z+b,.18,.04,.34,0x4fc3f7,'lamp')}};
const grocery=(x,y,z,B)=>{const bx=B.face>0?B.x0+4.6:B.x1-4.6;counter(bx,y,z,B.face,27,['মুদি','Grocery'],()=>shop(GROC),[0x8bc34a,0xff7043,0xffee58,0xd7ccc8]);for(const b of[-3,3]){block(x+2,y,z+b,7,1.7,.7,0x8b8378);for(let i=0;i<34;i++)W.box(x-1.3+i*.2,y+pick([.5,1,1.85]),z+b+pick([-.4,.4]),.16,.3,.14,pick([0xe53935,0x43a047,0xfdd835,0x1e88e5,0xffffff]))}};
const flat=(x,y,z,B)=>{bed(x-B.face*3,y,z-2.6);washroom(x+B.face*3.5,y,z-2,1);table(x+B.face*2,y,z+3);block(x-B.face*3,y,z+3.4,3,.5,1,0x3f5a7a);W.box(x-B.face*3,y+.85,z+3.8,3,.7,.25,0x3f5a7a);block(x-B.face*6,y,z+2,.8,2.2,1.8,0x5d4037);W.box(x-B.face*3,y+1.6,z+d0(B)-.45,2,1.1,.08,0x111111,'glass')};
const d0=B=>B.d/2;
const bankF=(x,y,z,B)=>{const bx=B.face>0?B.x0+4.6:B.x1-4.6;for(const q of[-3.5,3.5])counter(bx,y,z+q,B.face,17,['ব্যাংক','Bank'],bankMenu,[0x2e7d32,0xeeeeee]);for(let i=0;i<4;i++)chair(x+B.face*2,y,z-2.4+i*1.4,-B.face*Math.PI/2)};
const offices=(x,y,z,B)=>{for(const a of[-3,2])for(const b of[-3,3]){block(x+a,y,z+b,2,.8,1.1,0x8d6e63);W.box(x+a,y+1.05,z+b,.6,.4,.06,0x1b2a3a,'glass');chair(x+a,y,z+b+1.1,Math.PI)}};
const showroom=(x,y,z,B)=>{[[0xc62828,-5,-5,0],[0x1565c0,-5,4,1],[0xeeeeee,2,-5,2],[0x222222,2,4,3]].forEach(([c,a,b,i])=>{const cx=x+a*B.face,cz=z+b;W.tube([cx,y,cz],[cx,y+.12,cz],2.7,2.7,0x555a60,24);showCars.push({x:cx,y:y+.12,z:cz,h:.9*(i-1.5),m:carM(c,i===3)});solid(cx,cz,3.4,3.4,y+1.5,y);
  spots.push({x:cx+2.6*B.face,y,z:cz,r:1.6,label:['কিনুন ৳'+[900,700,600,1500][i],'Buy ৳'+[900,700,600,1500][i]],fn:()=>buyCar(c,i===3,[900,700,600,1500][i])})})};
const hotel=(x,y,z,B)=>{for(let i=0;i<90;i++){const a=rnd(TAU),q=rnd(2.6),h=rnd(1.1,.2);W.box(x+Math.cos(a)*q,y+FH-h/2-.2,z+Math.sin(a)*q,.015,h,.015,0x888888);W.ball(x+Math.cos(a)*q,y+FH-h-.25,z+Math.sin(a)*q,.07,.11,.07,0xfff3d0,5,'lamp')}
 block(x,y,z,.9,3.7,.9,0xe8d9b8);const bx=B.face>0?B.x0+4.2:B.x1-4.2;counter(bx,y,z-4,B.face,20,['রিসেপশন','Reception'],()=>say(T('স্বাগতম! উপরে রুম আছে, লিফট নিন','Welcome! Rooms are upstairs')),[0xf5f0e6]);for(const[a,b]of[[4,4],[4,-4],[-2,4.5]])table(x+a*B.face,y,z+b)};
const showCars=[];
function superM(col){return part(g=>{g.ext([[2.35,.3],[2.3,.52],[1.1,.78],[-1.9,.95],[-2.3,.8],[-2.3,.32]],2,col,'paint',.93);g.ext([[1.05,.77],[.05,1.17],[-.8,1.15],[-1.65,.92]],1.55,0x131d28,'glass',.78);g.ext([[.1,1.14],[-.05,1.2],[-.8,1.18],[-.9,1.13]],1.25,col,'paint');g.box(0,1.08,-2.15,1.9,.07,.4,col,'paint');for(const s of[-.8,.8])g.box(s,.98,-2.15,.08,.2,.2,0x222222);for(const s of[-1.02,1.02]){g.box(s,.62,-.7,.05,.25,.8,0x111111);g.box(s,.33,0,.06,.1,2.4,0x111111)}wheels(g,[-.92,.92],[1.5,-1.5],.38,.32);lights(g,.68,.55,2.33,-2.32)})}
for(const[n,c,cost,a,b,top]of[['ইতালিয়ান সুপারকার',0xf2c200,5000,6,-6.5,62],['জার্মান লাক্সারি সেডান',0x0d1b33,3500,6,6.5,45]]){const cx=-150+a,cz=-35+b,m=cost>4000?superM(c):carM(c);W.tube([cx,0,cz],[cx,.12,cz],2.7,2.7,0x8a1f1f,24);showCars.push({x:cx,y:.12,z:cz,h:.8,m});solid(cx,cz,3,3,1.5);
 spots.push({x:cx+3,y:0,z:cz,r:1.8,label:[n+' ৳'+cost,'Buy ৳'+cost],fn:()=>{if(!pay(cost))return;const o=mk('car',-124,-35,0,{top});o.m=m;parked.push(o);say(T('গাড়ি রাস্তায় রাখা আছে','Your car is outside'))}})}
tower({x:-150,z:40,w:28,d:24,n:6,face:1,col:0xd9dde2,signI:16,floors:[food,clothes,mobile,grocery,food,offices]});
tower({x:-150,z:80,w:24,d:18,n:2,face:1,col:0xdcd3c0,signI:17,floors:[bankF,offices]});
tower({x:-150,z:-35,w:26,d:24,n:1,face:1,col:0x9aa7b4,signI:18,floors:[showroom]});
tower({x:-150,z:-70,w:22,d:18,n:5,face:1,col:0xb5533f,signI:19,floors:[offices,flat,flat,flat,flat]});
tower({x:-150,z:-108,w:26,d:22,n:3,face:1,col:0xefe6d2,signI:20,floors:[hotel,flat,flat]});
sign(-135.8,13,40,8,1.6,29);

/* ---- star mosque ---- */
function star(x,y,z,r){for(let i=0;i<5;i++){const a=i/5*TAU,b=(i+.5)/5*TAU,c=(i-.5)/5*TAU,n=[1,0,0],P0=(q,l)=>[x,y+Math.cos(q)*l,z+Math.sin(q)*l];W.tri('flat',[P0(a,r),P0(b,r*.42),[x,y,z]],[n,n,n],[[0,0],[0,0],[0,0]],hex(0x2339a0));W.tri('flat',[P0(a,r),P0(c,r*.42),[x,y,z]],[n,n,n],[[0,0],[0,0],[0,0]],hex(0x2339a0))}}
function dome(x,y,z,r,stars){W.tube([x,y,z],[x,y+r*.4,z],r*.92,r*.92,0xf6f6f2,18);W.ball(x,y+r*.5,z,r,r*.92,r,0xfbfbf8,20);W.tube([x,y+r*1.35,z],[x,y+r*1.9,z],.14,.02,0xd9b23a,6);
 if(stars)for(let j=1;j<4;j++)for(let i=0;i<14;i++){const a=(i+j*.5)/14*TAU,el=j*.33,q=1.012;star(x+Math.cos(a)*Math.cos(el)*r*q,y+r*.5+Math.sin(el)*r*.92*q,z+Math.sin(a)*Math.cos(el)*r*q,r*.085)}}
function arch(x,y,z,w,h,c){W.box(x,y+(h-w/2)/2,z,.12,h-w/2,w,c);W.tube([x-.06,y+h-w/2,z],[x+.06,y+h-w/2,z],w/2,w/2,c,20)}
{const x=-158,z=130;block(x,0,z,9,5.6,26,0xf3f1ea);for(let i=-4;i<=4;i++){arch(x+4.52,.3,z+i*2.7,2.1,3.9,0x9a5b3a);arch(x+4.6,.3,z+i*2.7,1.65,3.6,0x2b1a14)}
 for(let q=-12.5;q<=12.6;q+=1.25){star(x+4.53,4.85,z+q,.42);W.tube([x+4.3,5.6,z+q],[x+4.3,6.3,z+q],.3,.02,0xf3f1ea,6)}
 for(const[q,r]of[[-9,1.9],[-4.5,2.9],[0,2.1],[4.5,2.9],[9,1.9]])dome(x,5.6,z+q,r,true);
 for(const a of[-4.4,4.4])for(const b of[-13,13]){W.tube([x+a,0,z+b],[x+a,7.8,z+b],.55,.55,0xf3f1ea,12);dome(x+a,7.8,z+b,.7)}
 W.ground('tile',-153,115,-129,145,.04,0xb9b9b9,2);sign(-140,1.5,139,3,.7,30);W.tube([-140,0,139],[-140,1.2,139],.06,.06,0x333333,6);
 for(let i=0;i<10;i++){const a=i/10*TAU,b=(i+1)/10*TAU,r=i%2?2:4.5,q=i%2?4.5:2;W.tube([-141+Math.cos(a)*r,.2,130+Math.sin(a)*r],[-141+Math.cos(b)*q,.2,130+Math.sin(b)*q],.25,.25,0xf6f6f2,6)}
 W.ground('water',-143,128,-139,132,.1,0x4fc3e8,4)}
/* ---- white mansion with columns, dome and fountain ---- */
{const x=-175,z=-175;block(x,0,z,11,10,28,0xeeece6);for(let i=-4;i<=4;i++){if(!i)continue;for(const y of[.6,5.4]){arch(x+5.52,y,z+i*3,2,3.7,0xd8d4ca);arch(x+5.6,y,z+i*3,1.6,3.4,0x17352b)}}
 for(let i=-3;i<=3;i++){const a=i/3*1.2,cx=x+5.5+Math.cos(a)*5,cz=z+Math.sin(a)*7;for(const y of[0,5]){W.tube([cx,y,cz],[cx,y+4.6,cz],.42,.36,0xf7f6f2,12);W.tube([cx,y+4.6,cz],[cx,y+5,cz],.4,.65,0xf7f6f2,10)}solid(cx,cz,.8,.8,10)
  const a2=(i+1)/3*1.2;if(i<3)for(const y of[5,10]){const nx=x+5.5+Math.cos(a2)*5,nz=z+Math.sin(a2)*7;W.tube([cx,y,cz],[nx,y,nz],.22,.22,0xf2f0ea,8);W.tube([cx,y+1,cz],[nx,y+1,nz],.12,.12,0xf2f0ea,6);for(let t=.1;t<1;t+=.2)W.tube([lerp(cx,nx,t),y,lerp(cz,nz,t)],[lerp(cx,nx,t),y+1,lerp(cz,nz,t)],.09,.09,0xf2f0ea,6)}}
 for(let q=-14;q<=14;q+=.9){W.tube([x+5.4,10,z+q],[x+5.4,10.9,z+q],.1,.1,0xf4f2ec,6)}W.box(x+5.4,11,z,.3,.2,28.4,0xf4f2ec);dome(x,10,z,4.2);
 W.ground('tile',-169,-192,-140,-158,.04,0xb9b9b9,2);for(const[r,y]of[[2.8,.5],[1.3,1.6],[.6,2.5]]){W.tube([-154,y-.3,-175],[-154,y,-175],r*.7,r,0xe4e2dc,20);W.tube([-154,0,-175],[-154,y,-175],.25,.2,0xe4e2dc,10)}
 W.ground('water',-156,-177,-152,-173,.52,0x6fb6d8,4);solid(-154,-175,5,5,1);
 for(let i=0;i<8;i++){const a=i/8*TAU;let p=[-154,2.6,-175];for(let j=1;j<=5;j++){const t=j/5,q=[-154+Math.cos(a)*2.2*t,2.6+Math.sin(t*3)*.8-t*1.8,-175+Math.sin(a)*2.2*t];W.tube(p,q,.04,.04,0xeaf8ff,4,'fall',false);p=q}}}
/* ---- national memorial: seven tapering planes, long reflecting pool ---- */
{const x=-365,z=0;for(let i=0;i<7;i++){const s=i/6,h=13+s*22,span=15-s*11,off=(i-3)*1.5,c=i%2?0xd9d9d6:0xf4f4f1;
  for(const q of[-1,1]){let prev=null;for(let j=0;j<=8;j++){const t=j/8,p=[x+off,h*t,z+q*span*Math.pow(1-t,2.1)];if(prev){const n=[1,0,0],A=[x+off,prev[1],z],B=[x+off,p[1],z];W.tri('flat',[prev,p,B],[n,n,n],[[0,0],[0,0],[0,0]],hex(c));W.tri('flat',[prev,B,A],[n,n,n],[[0,0],[0,0],[0,0]],hex(c));W.tube(prev,p,.28,.28,c,5,'flat',false)}prev=p}}}
 solid(x,z,12,28,14);W.ground('water',-345,-8,-290,8,.12,0x3f6e9a,8);for(const q of[-8.5,8.5])W.box(-317.5,.2,q,56,.4,1,0xf0eee8);for(const q of[-345.5,-289.5])W.box(q,.2,0,1,.4,18,0xf0eee8);WATER.push([-345,-290,-8,8]);
 for(const q of[-13,13]){W.ground('walk',-350,q-3,-282,q+3,.03,0xffffff,3);for(let a=-343;a<-290;a+=4){W.ball(a,.55,q*.83,.6,.55,.6,0x2f5e2a,8)}for(let a=-345;a<-285;a+=11)tree(a,q*1.8,a%3===0)}}
/* ---- shrine gate and courtyard with pigeons ---- */
{const x=-165,z=-235;for(const q of[-7,7]){block(x,0,z+q,4,9,7,0xf2f5fa);for(const y of[1,5])arch(x+2.05,y,z+q,2.6,3,0x2a62b8);dome(x,9,z+q,1.7)}
 W.box(x,8,z,4,2.4,7,0xf2f5fa,'flat',{bottom:1});arch(x+2.03,6.2,z,6.6,3.3,0x2a62b8);arch(x+2.11,6.2,z,5,2.6,0xf2f5fa);arch(x+2.19,6.2,z,3.4,1.9,0x1b3f7a);for(const q of[-10.5,-3.5,3.5,10.5]){W.tube([x+2,0,z+q],[x+2,11,z+q],.4,.35,0x2a62b8,10);dome(x+2,11,z+q,.55)}
 W.ground('tile',-163,-248,-131,-222,.04,0xb4a890,2);for(let i=0;i<60;i++)pigeons.push({x:-150+rnd(8,-8),z:-235+rnd(9,-9),y:0,a:rnd(TAU),s:rnd(1.3,.7)})}

/* ---- airport ---- */
W.ground('road',-500,268,-150,302,.02,0x9a9a9a,16);for(let x=-490;x<-160;x+=14)W.ground('flat',x,284.6,x+7,285.4,.035,0xffffff);W.ground('flat',-300,215,-200,266,.015,0x8c8f93);
tower({x:-160,z:205,w:40,d:44,n:1,face:1,col:0xd8e2e8,signI:21,floors:[(x,y,z,B)=>{for(const q of[-12,12])for(const a of[-9,9]){block(x+a,0,z+q,1,4,1,0xf4f4f4);for(let i=0;i<8;i++){const t=i/8*TAU;W.tube([x+a,2.9,z+q],[x+a+Math.cos(t)*2.6,3.9,z+q+Math.sin(t)*2.6],.1,.5,pick([0xc0872a,0x1f6f8b,0x9c3b2e,0xeeeeee]),4)}}
  sign(x+5,3.3,z,6,.9,22);for(const q of[-9,-4.5,4.5,9]){sign(x-2,2.9,z+q,3,.6,23);for(const e of[-1,1])block(x-2,0,z+q+e*1.3,.25,2.4,.25,0x151515);W.box(x-2,2.45,z+q,.25,.15,2.8,0x151515);block(x-1,0,z+q+2.1,.6,1.1,.5,0xf4f4f4);W.box(x-1,1.15,z+q+2.1,.4,.05,.35,0x2ecc71,'lamp')}
  counter(B.x0+4,0,z-10,1,21,['টিকিট ৳৩০০','Ticket ৳300'],ticket,[0x0e7c66,0xffffff]);for(let i=0;i<6;i++){chair(x+8,0,z-12+i*1.2,-Math.PI/2);chair(x+8,0,z+6+i*1.2,-Math.PI/2)}}]});
sign(-139.8,6,205,14,2,21);
/* walk-in airliner: stair truck, door, cabin with seats and a screen */
{const cx=-245,cz=232,y=3.2;W.ground('flat',cx-18,cz-6,cx+18,cz+10,.025,0x777b80);
 ROOMS.push([cx-13,y-.1,cz-2.7,cx+13,y+2.95,cz+2.7]);W.box(cx,y-.15,cz,26,.3,5.8,0x3a2b22,'flat',{bottom:1});plat(cx-13,cx+13,cz-2.8,cz+2.8,y);
 W.box(cx,y+3.05,cz,26,.25,5.4,0xf1efe9,'flat',{bottom:1});W.tube([cx-13,y+2.6,cz],[cx+13,y+2.6,cz],1.9,1.9,0xf4f4f2,16,'paint',false);
 for(const q of[-2.85,2.85]){for(const[a,b]of q<0?[[-13,13]]:[[-13,8],[10,13]]){W.box(cx+(a+b)/2,y+.6,cz+q,b-a,1.2,.2,0xf2f0ea);W.box(cx+(a+b)/2,y+2.55,cz+q,b-a,1,.2,0xf2f0ea);for(let u=a;u<=b;u+=1.5)W.box(cx+u,y+1.6,cz+q,.6,.9,.2,0xf2f0ea);solid(cx+(a+b)/2,cz+q,b-a,.25,y+3,y)}}
 for(const e of[-13,13]){block(cx+e,y,cz,.2,3,5.8,0x6b4429)}sign(cx+12.85,y+1.9,cz,2.4,1.1,21);sign(cx-12.85,y+1.9,cz,2.4,1.1,21);W.box(cx,y+.02,cz,25.6,.03,.9,0x5a2e22);
 for(let i=0;i<9;i++)for(const q of[-1.9,-1,1,1.9]){const a=cx-10.5+i*2;if(i>7&&q>0)continue;block(a,y,cz+q,.7,.5,.75,0x8a7560);W.box(a-.4,y+.95,cz+q,.18,1,.75,0xc9b595);W.box(a-.36,y+1.33,cz+q,.14,.24,.5,0xf2ece0);for(const e of[-.42,.42])W.box(a,y+.65,cz+q+e,.65,.08,.07,0x4a3426);if(q===1&&i<8)spots.push({x:a,y,z:cz,r:.9,label:['বসুন','Sit'],fn:()=>sit(a,y,cz+1,Math.PI/2)})}
 stairs(cx+8,cx+10,cz+2.9,cz+11,y,0,'z',0xb0b6bc);
 for(const s of[-1,1]){W.box(cx-1,y-.6,cz+s*8,4,.2,11,0xdfe3e8,'paint',{bottom:1});W.tube([cx-2,y-1.4,cz+s*6],[cx+1,y-1.4,cz+s*6],.8,.8,0x0e7c66,14,'paint');solid(cx-.5,cz+s*6,3,1.6,y-.6)}
 W.ball(cx+13,y+1.3,cz,3,2,2.8,0xf4f4f2,16,'paint');W.ext([[0,0]],0,0);for(const e of[-11,-9])for(const q of[-2,2])W.tube([cx+e,0,cz+q],[cx+e,y-.3,cz+q],.18,.18,0x666666,8);W.box(cx-12,y+5.5,cz,2.6,3.6,.25,0x0e7c66,'paint')}

/* ---- Sylhet side: river with truss bridge, hills, waterfall, tea garden ---- */
W.ground('water',-340,-425,-290,-200,.03,0x2fa6a0,8);WATER.push([-340,-290,-425,-263],[-340,-290,-257,-200]);
{const z=-260;stairs(-288,-272,z-3,z+3,4,0,'x',0x8b857c);stairs(-358,-342,z-3,z+3,0,4,'x',0x8b857c);W.box(-315,3.8,z,54,.4,6,0x55565a,'flat',{bottom:1});plat(-342,-288,z-3,z+3,4);
 for(const q of[-3,3]){solid(-315,z+q,54,.3,5.3,4);for(let x=-342;x<-289;x+=6){W.tube([x,4,z+q],[x+3,8,z+q],.18,.18,0x8b3a2b,6);W.tube([x+3,8,z+q],[x+6,4,z+q],.18,.18,0x8b3a2b,6);if(x<-294)W.tube([x+3,8,z+q],[x+9,8,z+q],.2,.2,0x8b3a2b,6)}W.tube([-342,4.9,z+q],[-288,4.9,z+q],.14,.14,0x8b3a2b,6)}
 for(const x of[-330,-300])for(const q of[-2,2])W.tube([x,-1,z+q],[x,3.7,z+q],.45,.45,0x7a4a35,10)}
function hill(x,z,r,h){for(let j=0;j<6;j++){const t=j/6;W.tube([x,h*t,z],[x,h*(t+1/6),z],r*(1-t*.82),r*(1-(t+1/6)*.82),j%2?0x2f6a32:0x35743a,18,'flat',false);for(let i=0;i<14*(1-t)+3;i++){const a=rnd(TAU),q=r*(1-t*.82)*.96;W.ball(x+Math.cos(a)*q,h*t+rnd(2),z+Math.sin(a)*q,rnd(3.4,2),rnd(2.6,1.6),rnd(3.4,2),pick([0x285a2b,0x3b7f37,0x22502a,0x4a8c3c]),6)}}solid(x,z,r*1.3,r*1.3,h)}
for(const[x,z,r,h]of[[-500,-340,34,34],[-485,-270,28,22],[-470,-410,30,28],[-400,-420,26,18],[-520,-200,36,26],[-530,-100,34,20],[-520,100,40,24],[-540,360,45,26]])hill(x,z,r,h);
{const x=-440,z=-335;for(let i=0;i<90;i++){const q=rnd(16,-16),y=rnd(17);W.ball(x+rnd(1,-3.5)-Math.abs(q)*.05,y,z+q,rnd(3,1.6),rnd(2.4,1.4),rnd(3,1.6),pick([0x6b655c,0x7d766a,0x58534b]),7)}solid(x-2,z,8,34,20);
 for(let i=0;i<30;i++){const q=rnd(3.2,-3.2);let p=[x+1.2,17,z+q];for(let j=1;j<=8;j++){const t=j/8,n=[x+1.2+t*5,17-17*t*t,z+q*(1+t*.3)];W.tube(p,n,rnd(.22,.12),rnd(.3,.15),0xbfe6ee,5,'fall',false);p=n}}
 W.ground('water',-436,-352,-398,-318,.05,0x3fb6a8,6);WATER.push([-436,-398,-352,-318]);for(let i=0;i<60;i++){const a=rnd(TAU);const bx=-417+Math.cos(a)*rnd(24,19),bz=-335+Math.sin(a)*rnd(21,17);const q=rnd(1.5,.5);W.ball(bx,q*.3,bz,q,q*.7,q,pick([0xcfccc2,0xa9a498,0x8b867c]),7);solid(bx,bz,q,q,q*.8)}
 for(let i=0;i<26;i++)W.ball(x+6+rnd(2),rnd(1.2),z+rnd(4,-4),rnd(1,.4),.5,rnd(1,.4),0xf4fbff,6)}
for(let x=-268;x<-190;x+=3.4)for(let z=-405;z<-295;z+=2.1)W.ball(x+rnd(.3,-.3),.35,z+Math.sin(x*.12)*3,1.5,.55,.75,pick([0x4f8f2f,0x5c9e35,0x457f2a]),6);
for(let i=0;i<14;i++)tree(rnd(-190,-268),rnd(-295,-405),false);
for(let i=0;i<70;i++){const x=rnd(-345,-480),z=rnd(-205,-420);if(Math.abs(z+260)<12||Math.hypot(x+420,z+335)<34)continue;tree(x,z,false)}
for(let i=0;i<40;i++){const x=rnd(-292,-460),z=rnd(190,25);tree(x,z,rnd()<.25)}
function palm(x,z){W.tube([x,0,z],[x+.5,6,z],.25,.14,0x8a7358,8);for(let i=0;i<10;i++)card(x+.5+rnd(1.6,-1.6),6.1+rnd(.8,-.5),z+rnd(1.6,-1.6),1.1,0x4a8c37);for(let i=0;i<8;i++){const a=i/8*TAU;W.tube([x+.5,6,z],[x+.5+Math.cos(a)*1.6,6.5,z+Math.sin(a)*1.6],.05,.4,0x3b7a2e,4,'flat',false);W.tube([x+.5+Math.cos(a)*1.6,6.5,z+Math.sin(a)*1.6],[x+.5+Math.cos(a)*3.2,5.4,z+Math.sin(a)*3.2],.4,.02,0x3b7a2e,4,'flat',false)}solid(x,z,.4,.4,6)}
for(const[x,z]of[[-136,112],[-136,148],[-136,-158],[-136,-193],[-132,-220],[-132,-250],[-134,58],[-134,22]])palm(x,z);

/* ========== v3: dense lanes, every door opens, Padma bridge, rail loop, airport ========== */
function road3(x0,x1,z0,z1,y=.018){W.ground('road',x0,z0,x1,z1,y,0xffffff)}
/* Old-Dhaka style lanes: every house has a door */
{let id=5000;for(let x=-268;x<=-198;x+=10.4)for(let z=-186;z<180;z+=9.4){if(Math.abs(z+3.5)<13)continue;const floors=2+Math.floor(rnd(5)),h=floors*3.1,w=7.6+rnd(.5),d=7.2+rnd(.6),st=pick([0,1,3,4,6,6,2]);
  W.box(x,h/2,z,w,h,d,0xffffff,'f'+st,{s:[3.4,3.1],tc:0x8b857c});solid(x,z,w,d,h);roofKit(x,z,w,d,h);
  const fx=x+w/2;W.box(fx+.03,1.15,z,.08,2.3,1.3,pick([0x3b2a1e,0x1d4d3a,0x27405e,0x5a1f1f]));W.box(fx+.3,2.45,z,.6,.1,1.8,0x9a9388,'flat',{bottom:1});
  for(let y=4;y<h;y+=3.1)if(rnd()<.6){W.box(fx+.35,y-1,z,.7,.1,3,0xc9c2b4,'flat',{bottom:1});W.box(fx+.68,y-.55,z,.04,.06,3,0x333333);if(rnd()<.5)W.box(fx+.66,y-.7,z+rnd(1,-1),.05,.55,.7,pick([0xc0392b,0x2471a3,0xf1c40f,0x239b56,0xeeeeee]))}
  addHome(fx+.8,z,h,x,z,w,d,floors,id++)}
 W.ground('walk',-273,-190,-193,184,.022,0xbbbbbb,3);
 for(let z=-180;z<180;z+=23)for(let x=-262.8;x<-200;x+=10.4){if(Math.abs(z)<14)continue;W.tube([x+2,5.6+rnd(1),z],[x-9,5+rnd(1.6),z+rnd(9,-9)],.018,.018,0x111111,3,'flat',false)}}
function roofKit(x,z,w,d,h){for(const[a,b,c,e]of[[0,d/2-.1,w,.2],[0,-d/2+.1,w,.2],[w/2-.1,0,.2,d],[-w/2+.1,0,.2,d]]){W.box(x+a,h+.45,z+b,c,.9,e,0xcfc6b4);solid(x+a,z+b,c,e,h+1,h)}
 W.tube([x-w*.22,h,z-d*.2],[x-w*.22,h+1.3,z-d*.2],.7,.7,pick([0x222a33,0x1f4f8f,0xd8d8d0]),10);plat(x-w/2,x+w/2,z-d/2,z+d/2,h)}
function addHome(px,pz,roof,cx,cz,w,d,floors,id){const D={x:px,z:pz,roof,cx,cz,w,d,floors:Math.max(1,floors),id};spots.push({x:px,y:0,z:pz,r:4.8,door:D,label:['বাড়িতে ঢুকুন','Enter home'],fn:()=>enterHome(D,0)})}

/* ---- south: Padma river and two-level bridge ---- */
W.ground('water',-600,-800,230,-540,.02,0x6e8a6a,10);WATER.push([-600,-127,-800,-540],[-113,230,-800,-540],[-127,-113,-800,-540]);
road3(-127,-113,-440,-260,.016);
function ramp(z0,z1,y0,y1){PLAT.push({x0:-127,x1:-113,z0,z1,y:y0,y1,ax:'z'});const c=hex(0xffffff),n=[0,1,0];W.quad('road',[-127,y1+.02,z1],[-113,y1+.02,z1],[-113,y0+.02,z0],[-127,y0+.02,z0],n,[0,0,2,(z1-z0)/6],c);
 for(let z=z0;z<z1-.1;z+=4){const t=(z+2-z0)/(z1-z0),h=lerp(y0,y1,t);for(const x of[-127.2,-112.8]){W.box(x,h+.3,z+2,.4,1.6,4.05,0xc9c4b8);solid(x,z+2,.4,4,h+1.2,h-.5)}if(h>2&&(Math.round(z)%16===0))for(const x of[-126,-114])W.box(x,h/2-.3,z+2,1,h-.4,1,0x9d978c)}}
ramp(-540,-440,11,0);ramp(-900,-800,0,11);
W.box(-120,10.75,-670,15,.5,260,0x8f8a80,'flat',{bottom:1,top:'road',tc:0xffffff});plat(-127,-113,-800,-540,11);
for(let z=-798;z<-540;z+=6)W.ground('flat',-120.15,z,-119.85,z+3,11.02,0xf2c230);
for(const x of[-127.2,-112.8]){W.box(x,11.5,-670,.4,1.1,260,0xd8d4ca);solid(x,-670,.4,260,12.2,11)}
for(let z=-800;z<=-540;z+=20){for(const x of[-126.6,-113.4]){if(z<-540){W.tube([x,4.2,z],[x,10.5,z+10],.28,.28,0x9aa0a0,6);W.tube([x,10.5,z+10],[x,4.2,z+20],.28,.28,0x9aa0a0,6);W.tube([x,4.2,z],[x,4.2,z+20],.3,.3,0x9aa0a0,6)}}}
for(let z=-798;z<=-542;z+=42){W.box(-120,1,z,18,1.6,7,0xc4beb2);for(const x of[-126.5,-113.5])W.tube([x,-1,z],[x,4,z],1.5,1.3,0xbfb9ac,14);W.box(-120,3.4,z,16,.8,2.4,0xc4beb2,'flat',{bottom:1})}
sign(-120,13.5,-538,14,2.6,33,'z');for(const x of[-127,-113])W.box(x,7,-538,.6,14,.6,0x8b8378);
for(let i=0;i<14;i++){const x=rnd(-200,-560),z=rnd(-560,-780);W.box(x,.35,z,2,.7,7,0x4a2f1d)}
for(let i=0;i<90;i++){const x=rnd(200,-580),z=i%2?rnd(-815,-955):rnd(-440,-525);if(x>-140&&x<-92)continue;if(x>195)continue;tree(x,z,rnd()<.2)}

/* ---- one-way rail loop: Kamalapur → Padma → Bhanga → Tongi → Kamalapur ---- */
const RAIL=[[-100,0,380],[-100,0,160],[-100,0,-200],[-100,0,-440],[-100,4,-520],[-108,4,-560],[-120,4,-600],[-120,4,-800],[-112,3,-840],[-96,0,-890],[-60,0,-925],[60,0,-932],[160,0,-920],[212,0,-870],[218,0,-800],[218,4,-760],[218,4,-560],[218,0,-500],[218,0,0],[218,0,390],[200,0,432],[120,0,448],[-20,0,448],[-80,0,432]];
const RLEN=[0];for(let i=0;i<RAIL.length;i++){const a=RAIL[i],b=RAIL[(i+1)%RAIL.length];RLEN.push(RLEN[i]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))}
const RL=RLEN[RAIL.length];
function railAt(s){s=((s%RL)+RL)%RL;let i=0;while(RLEN[i+1]<s)i++;const a=RAIL[i],b=RAIL[(i+1)%RAIL.length],L=RLEN[i+1]-RLEN[i],t=(s-RLEN[i])/L;return{x:lerp(a[0],b[0],t),y:lerp(a[1],b[1],t),z:lerp(a[2],b[2],t),h:Math.atan2(b[0]-a[0],b[2]-a[2]),p:-Math.atan2(b[1]-a[1],Math.hypot(b[0]-a[0],b[2]-a[2]))}}
for(let s=0;s<RL;s+=2.2){const q=railAt(s),q2=railAt(s+2.3),c=Math.cos(q.h),sn=Math.sin(q.h);W.tube([q.x-c*1.2,q.y+.08,q.z+sn*1.2],[q.x+c*1.2,q.y+.08,q.z-sn*1.2],.09,.09,0x5a4a3c,4,'flat',false);
 for(const a of[-.75,.75])W.tube([q.x+c*a,q.y+.2,q.z-sn*a],[q2.x+Math.cos(q2.h)*a,q2.y+.2,q2.z-Math.sin(q2.h)*a],.06,.06,0x9aa0a6,4,'paint',false);
 if(q.y>1&&Math.round(s/2.2)%9===0&&!(q.x<-105&&q.z<-538&&q.z>-800))W.box(q.x,q.y/2-.2,q.z,1.4,q.y,1.4,0x9d978c)}
function sOf(x,z){let best=0,bd=1e9;for(let s=0;s<RL;s+=1){const q=railAt(s),d=Math.hypot(q.x-x,q.z-z);if(d<bd){bd=d;best=s}}return best}
const STOPS=[{n:['কমলাপুর','Kamalapur'],x:-100,z:80,i:34,side:1,sign:34},{n:['ভাঙ্গা','Bhanga'],x:20,z:-930,i:35,side:0,sign:35},{n:['টঙ্গী','Tongi'],x:218,z:150,i:36,side:1,sign:36}];
for(const t of STOPS){t.s=sOf(t.x,t.z);const along=t.z===-930;/* platform beside the track */
 const px=along?t.x:t.x+4.6,pz=along?t.z+4.6:t.z,w=along?100:5,d=along?5:100;t.px=px;t.pz=pz;
 W.box(px,.45,pz,w,.9,d,0xb5aea0,'flat',{top:'tile',tc:0xffffff});plat(px-w/2,px+w/2,pz-d/2,pz+d/2,.9);
 if(along){stairs(px-52.5,px-50,pz-2.5,pz+2.5,0,.9,'x')}else{stairs(px-2.5,px+2.5,pz-52.5,pz-50,0,.9,'z')}
 for(let k=-44;k<=44;k+=11){const ax=along?px+k:px+1.6,az=along?pz+1.6:pz+k;W.tube([ax,.9,az],[ax,5,az],.14,.14,0x2f6f56,8);W.tube([ax,5,az],[along?ax:ax-4,5.8,along?az-4:az],.1,.1,0x2f6f56,6)}
 W.box(px-(along?0:.6),5.9,pz-(along?.6:0),along?w:6.5,.2,along?6.5:d,0x2f6f56,'flat',{bottom:1});
 sign(px+(along?0:1.8),3.6,pz+(along?1.8:0),7,1.6,t.sign,along?'z':'x');for(let k=-30;k<=30;k+=12)people.push({x:along?px+k:px+rnd(1,-.5),y:.9,z:along?pz+rnd(1,-1):pz+k,h:rnd(TAU),l:looks[Math.floor(rnd(10))]})}

/* ---- Shahjalal airport front: patterned canopy, elevated road, apron ---- */
for(let z=184;z<=226;z+=14){W.tube([-132,0,z],[-132,7.5,z],.7,.6,0xf4f4f2,14);for(let i=0;i<12;i++){const a=i/12*TAU;W.tube([-132,6.6,z],[-132+Math.cos(a)*4,10,z+Math.sin(a)*6],.08,.28,0xf4f4f2,5)}solid(-132,z,1.3,1.3,9)}
W.ground('tile',-140,180,-128,230,.04,0xffffff,3);
W.quad('pattern',[-139.8,10,178],[-126,10,178],[-126,10,232],[-139.8,10,232],[0,-1,0],[0,0,3,12],hex(0xffffff));
W.box(-132.9,10.3,205,13.8,.3,54,0xf4f4f2);W.box(-126,12.6,205,.2,4,40,0x0f2742,'sign',{uv:signUV(37)});
/* ---- Chattogram airfield ---- */
W.ground('grass',-600,480,230,760,-.05,0xbbbbbb);road3(-520,-150,605,635);for(let x=-500;x<-165;x+=14)W.ground('flat',x,619.6,x+7,620.4,.035,0xffffff);
tower({x:-160,z:660,w:24,d:20,n:2,face:1,col:0xdfe6ea,signI:38,floors:[(x,y,z,B)=>{counter(B.x0+4,0,z,1,21,['টিকিট','Ticket'],ticketCTG,[0x0e7c66,0xffffff]);for(let i=0;i<6;i++)chair(x+5,0,z-7+i*1.2,-Math.PI/2)},(x,y,z,B)=>{for(const b of[-4,3])table(x,y,z+b)}]});
W.ground('water',90,480,230,760,.02,0x2f8fa0,10);WATER.push([90,230,480,760]);
for(const[x,z,r,h]of[[-540,560,40,26],[-470,725,34,22],[-340,740,38,28],[-220,745,30,18],[-40,720,44,24]])hill(x,z,r,h);
for(let i=0;i<50;i++){const x=rnd(-130,-480),z=rnd(540,590);tree(x,z,false)}

/* গুলির দোকান: খোলা কাচের দোকান, হেঁটে ঢোকা যায় */
{const x=-139,z=15,b=(a,y,c,w,h,d,col,k)=>W.box(x+a,y,z+c,w,h,d,col,k||'flat',{bottom:1}),s=(a,c,w,d,h)=>solid(x+a,z+c,w,d,h);
 b(-4,2,0,.3,4,11,0x4a4f43);s(-4,0,.3,11,4);for(const q of[-5.5,5.5]){b(0,.5,q,8,1,.25,0x4a4f43);s(0,q,8,.25,4);for(const a of[-4,0,4])b(a,2.5,q,.18,3,.18,0xdddddd);b(0,4,q,8,.15,.2,0xdddddd)}
 b(0,4.25,0,8.6,.3,11.6,0x2b2f28);for(const y of[1,1.9,2.8]){b(-3.5,y,0,.8,.08,10,0x8a5a33);for(let i=-4.6;i<=4.6;i+=.42)for(const q of[-3.7,-3.4]){b(q,y+.2,i,.14,.3,.14,0xd4a017);b(q,y+.4,i,.1,.12,.1,0xb87333)}}
 for(const q of[-3,3]){b(.5,.55,q,1,1.1,2.6,0x6b4429);s(.5,q,1,2.6,1.1);for(let i=-1;i<=1;i+=.3)b(.5,1.25,q+i,.12,.26,.12,0xd4a017)}
 sign(x+4.3,4.6,z,9,1,32)}
/* সেনা ঘাঁটি, গাড়ির মাঠ, বন */
{const fence=(x,z,w,d)=>{W.box(x,1.3,z,w,2.6,d,0x59623f);solid(x,z,w,d,2.6)},cx=-340,cz=-100;fence(cx-38,cz,.6,76);fence(cx,cz-38,76,.6);fence(cx,cz+38,76,.6);fence(cx+38,cz-23,.6,30);fence(cx+38,cz+23,.6,30);
 for(const q of[-8,8]){W.box(cx+38,3,cz+q,1.4,6,1.4,0x3d442c);W.box(cx+38,6.4,cz+q,2.6,1,2.6,0x59623f)}
 W.box(-440,.04,-100,64,.08,56,0x55575c);
 for(let i=0;i<130;i++){const x=-430+(Math.random()-.5)*84,z=-300+(Math.random()-.5)*84,h=2+Math.random()*2;W.box(x,h/2,z,.5,h,.5,0x6b4a2e);for(let j=0;j<3;j++)W.box(x,h+j*.9,z,3.4-j,1,3.4-j,[0x2f6b34,0x3d7d3c,0x255a2c][j]);solid(x,z,.5,.5,h)}
 W.box(-380,.06,-300,10,.12,10,0x8a6a4a);W.box(-380,1,-300,4,2,6,0xa3202e);W.box(-380,2.4,-300,5,.3,7,0xf2c230)}
const world=W.build(true);
const GRID=new Map();for(const q of solids)for(let i=Math.floor(q.x0/20);i<=Math.floor(q.x1/20);i++)for(let j=Math.floor(q.z0/20);j<=Math.floor(q.z1/20);j++){const k=i*4096+j;(GRID.get(k)||GRID.set(k,[]).get(k)).push(q)}
/* ---------- state ---------- */
let CH=0,LANG=0;const T=(a,b)=>LANG?b:a;
const P={x:19,y:0,z:-20,h:0,vy:0,ph:0,amp:0,veh:null,ride:false};
let playerHP=200;let money=0,clock=9*60,rainOn=false,rain=0,flash=0,job=null,camY=0,camP=.22,camT=0,time=0,started=false;
const PTS=[[19,-60,'নিউ ঢাকা ফার্মেসি','Pharmacy'],[-19,60,'ভাই ভাই বিরিয়ানি','Biryani house'],[19,180,'উত্তরা','Uttara'],[-19,-200,'পুরান ঢাকা','Old Dhaka'],[57,12,'হাতিরঝিল ঘাট','Hatirjheel jetty'],[-19,-20,'রহিম স্টোর','Rahim store']];
function newJob(){const a=Math.floor(Math.random()*PTS.length);let b;do{b=Math.floor(Math.random()*PTS.length)}while(b===a);job={a,b,got:false}}
newJob();
try{const s=JSON.parse(localStorage.getItem('dhaka1')||'null');if(s){money=+s.money||0;CH=s.ch|0;LANG=s.lang|0}}catch(e){}
const save=()=>{try{localStorage.setItem('dhaka1',JSON.stringify({money,ch:CH,lang:LANG}))}catch(e){}};
let msgT;function say(s){const m=$('msg');m.textContent=s;m.style.opacity=1;clearTimeout(msgT);msgT=setTimeout(()=>m.style.opacity=0,2800)}

/* ---------- input ---------- */
const keys={},joy={x:0,y:0,id:null},held={};
addEventListener('keydown',e=>{keys[e.code]=1;if(!e.repeat){if(e.code==='KeyE')action();if(e.code==='Space')jump()}if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0;for(const k in held)held[k]=0});
function hold(id,n){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();held[n]=1;try{b.setPointerCapture(e.pointerId)}catch(_){}});for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>held[n]=0)}
hold('bU','up');hold('bD','down');hold('bU','gas');hold('bD','rev');hold('bSL','sl');hold('bSR','sr');
$('sprint').addEventListener('pointerdown',e=>{e.preventDefault();held.sprintMode=!held.sprintMode;$('sprint').classList.toggle('active',!!held.sprintMode);$('sprint').textContent=held.sprintMode?'🏃 দৌড় ON':'🏃 দৌড়';});
$('bE').addEventListener('pointerdown',e=>{e.preventDefault();action()});$('bJ').addEventListener('pointerdown',e=>{e.preventDefault();jump();held.jb=1});for(const ev of['pointerup','pointercancel','pointerleave'])$('bJ').addEventListener(ev,()=>held.jb=0);
const J=$('joy');function jm(e){const r=J.getBoundingClientRect();let x=(e.clientX-r.left-60)/45,y=(e.clientY-r.top-60)/45;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=y;$('knob').style.transform=`translate(${x*35}px,${y*35}px)`}
J.addEventListener('pointerdown',e=>{joy.id=e.pointerId;J.setPointerCapture(e.pointerId);jm(e)});J.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)jm(e)});
for(const ev of['pointerup','pointercancel','lostpointercapture'])J.addEventListener(ev,()=>{joy.id=null;joy.x=joy.y=0;$('knob').style.transform=''});
let drag=null;cv.addEventListener('pointerdown',e=>{if(e.target!==cv)return;if(!drag){drag={id:e.pointerId,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)}});
cv.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id){camY-=(e.clientX-drag.x)*.006;camP=clamp(camP+(e.clientY-drag.y)*.004,-.05,1.2);drag.x=e.clientX;drag.y=e.clientY;camT=time}});
for(const ev of['pointerup','pointercancel'])cv.addEventListener(ev,()=>drag=null);
const inLake=(x,z,y=0)=>y<1&&(x>LAKE.x0&&x<LAKE.x1&&z>LAKE.z0&&z<LAKE.z1&&!(x<71.3&&Math.abs(z)<3.2)||WATER.some(w=>x>w[0]&&x<w[1]&&z>w[2]&&z<w[3]));
function hit(x,z,r,y=0,ht=1.7){const test=q=>y<q.h-.35&&y+ht>q.y0&&x>q.x0-r&&x<q.x1+r&&z>q.z0-r&&z<q.z1+r;if(x>1500){for(const q of intSolids)if(test(q))return q;return null}
 for(let i=Math.floor((x-r)/20);i<=Math.floor((x+r)/20);i++)for(let j=Math.floor((z-r)/20);j<=Math.floor((z+r)/20);j++){const l=GRID.get(i*4096+j);if(l)for(const q of l)if(test(q))return q}return null}
function nearest(){let b=null,bd=1e9;for(const v of[...parked,...traffic]){const d=Math.hypot(v.x-P.x,v.z-P.z)-KIND[v.type].r;if(d<(v.type==='boat'||v.type==='canoe'?5.5:2.2)&&d<bd){bd=d;b=v}}return b}
const atPlatform=()=>P.y>9&&Math.abs(P.x)<7&&Math.abs(P.z-STATION)<28;
const trainStopped=()=>train.wait>0;
function action(){if(!started)return;
 if(P.fly)return say(T('বিমান নামা পর্যন্ত অপেক্ষা করুন','Wait for landing'));
 if(P.train){const t=P.train;if(t.wait<=0)return say(T('স্টেশনে থামলে নামুন','Wait for the station'));const q=STOPS[t.at];P.train=null;goTo(q.px,q.pz);P.y=.9;return}
 {const t=!P.veh&&!P.ride&&stoppedHere();if(t){P.train=t;P.trainOff=0;camY=railAt(t.s).h;camP=.05;return say(T('ট্রেনে উঠেছেন','Boarded'))}}
 if(P.sit){P.sit=false;return}
 if(P.pass){if(Math.abs(P.pass.v)>.5){P.pass.stop=true;return say(T('থামাচ্ছি…','Stopping…'))}}
 if(!P.veh&&!P.ride){const s=spotNear();if(s)return s.fn()}
 if(P.ride){if(!trainStopped())return say(T('স্টেশনে থামলে নামতে পারবেন','Wait for the station'));P.ride=false;P.x=5.2;P.z=STATION;P.y=9.75;return}
 const v=P.veh;
 if(v){if(v.type==='heli'&&v.y>1.5)return say(T('আগে নিচে নামুন (▼)','Land first (▼)'));
  if(Math.abs(v.v)>7)return say(T('আগে গতি কমান','Slow down first'));
  let ex,ez;const s=KIND[v.type].r+.8;
  if(v.type==='canoe'){ex=-288;ez=clamp(v.z,-400,-280);if(Math.abs(v.x+292)>14)return say(T('পূর্ব পাড়ে ভিড়ান','Return to the east bank'))}
  else if(v.type==='plane'&&v.y>1.5)return say(T('আগে নামুন (▼)','Land first (▼)'));
  else if(v.type==='boat'){if(Math.hypot(v.x-68,v.z)>16)return say(T('ঘাটে ভিড়িয়ে নামুন','Return to the jetty to get off'));ex=67;ez=0}
  else{for(const a of[1,-1,0]){ex=v.x+(a?Math.cos(v.h)*s*a:-Math.sin(v.h)*(KIND[v.type].len/2+1));ez=v.z+(a?-Math.sin(v.h)*s*a:-Math.cos(v.h)*(KIND[v.type].len/2+1));if(!hit(ex,ez,.35)&&!inLake(ex,ez))break}}
  P.x=ex;P.z=ez;P.y=floorAt(ex,ez,0);P.h=v.h;v.v=0;P.veh=null;P.pass=null;P.cock=false;return}
 if(atPlatform()){if(!trainStopped())return say(T('ট্রেন আসছে, অপেক্ষা করুন','Train is on the way'));P.ride=true;return say(T('মেট্রোতে উঠেছেন','You boarded the metro'))}
 const n=nearest();if(!n)return say(T('কাছে কোনো যান নেই','Nothing to board nearby'));
 const i=traffic.indexOf(n);if(i>=0){traffic.splice(i,1);parked.push(n);carjack(n)}P.veh=n;camY=n.h;P.cock=!['boat','canoe','bike','rick','plane','heli'].includes(n.type);camP=.08;say(T(KIND[n.type].name[0],KIND[n.type].name[1]))}
function jump(){if(started&&!P.veh&&!P.ride&&P.y<=.17)P.vy=6}

/* ========== v2 gameplay ========== */
const inv={food:null,shirt:null,phone:false};let wanted=0,calm=0;const cops=[];
try{const q=JSON.parse(localStorage.getItem('dhaka2')||'null');if(q){inv.shirt=q.shirt;inv.phone=q.phone;inv.bank=q.bank}}catch(e){}
inv.bank=inv.bank||0;
const keep=()=>{save();try{localStorage.setItem('dhaka2',JSON.stringify(inv))}catch(e){}};
const me=()=>({ninja:CHN});
const insideB=(x,z,y)=>ROOMS.some(b=>x>b[0]&&x<b[3]&&z>b[2]&&z<b[5]&&y>b[1]-.3&&y<b[4]);
function spotNear(){
 let b=null,bd=1e9;
 if(P.roofD&&P.y>P.roofD.roof-.5&&!P.inside&&Math.hypot(P.x-P.roofD.cx,P.z-P.roofD.cz)<Math.max(P.roofD.w,P.roofD.d))
  return{label:['নিচে নামুন','Go down'],fn:()=>{const D=P.roofD;P.roofD=null;enterHome(D,Math.max(0,D.floors-1))}};
 const list=room?intSpots:spots;
 for(const s of list){
  if(Math.abs(P.y-s.y)>1.25)continue;
  const d=Math.hypot(P.x-s.x,P.z-s.z);
  /* Entrances have a wider approach zone so mobile players can activate them reliably. */
  const limit=s.door?5.2:(s.r||1.3);
  if(d<limit&&d<bd){bd=d;b=s}
 }
 return b
}
function menu(title,items){$('popT').textContent=title;const L=$('list');L.innerHTML='';for(const[label,fn]of items){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{$('pop').style.display='none';fn()};L.appendChild(b)}$('pop').style.display='flex';for(const k in keys)keys[k]=0;joy.x=joy.y=0}
$('popX').onclick=()=>$('pop').style.display='none';
$('wheelClose').onclick=()=>{$('gearWheel').style.display='none'};
$('wheelBag').onclick=()=>{$('gearWheel').style.display='none';bag()};
$('wheelPhoto').onclick=()=>{$('gearWheel').style.display='none';P.cock=!P.cock;camT=0;say(T('ক্যামেরা ভিউ পরিবর্তন','Camera view changed'))};
$('wheelMap').onclick=()=>{$('gearWheel').style.display='none';openMap()};
$('wheelHome').onclick=()=>{$('gearWheel').style.display='none';goTo(-136,-70);say(T('বাড়িতে যাচ্ছেন','Returning home'))};
$('wheelWave').onclick=()=>{$('gearWheel').style.display='none';say(T('👋 অভিবাদন','👋 Greeting'))};
$('wheelSettings').onclick=()=>{$('gearWheel').style.display='none';$('qualityPop').style.display='flex'};

function pay(c){if(money<c){say(T('টাকা নেই। ডেলিভারি করুন বা ব্যাংক থেকে তুলুন','Not enough money'));return false}money-=c;keep();return true}
const FOOD=[['কাচ্চি বিরিয়ানি','Kacchi',180],['ভাত-মাছ','Rice & fish',120],['খিচুড়ি','Khichuri',90]],SNACK=[['চা','Tea',10],['সিঙ্গারা','Singara',15],['ফুচকা','Fuchka',40]],
WEAR=[['লাল পাঞ্জাবি','Red panjabi',350,0xa3202e],['সাদা শার্ট','White shirt',300,0xeeeae0],['সবুজ টি-শার্ট','Green tee',200,0x1f7a4c],['কালো জ্যাকেট','Black jacket',500,0x191b1f]],TECH=[['স্মার্টফোন','Smartphone',600],['হেডফোন','Headphones',150]],GROC=[['পানি','Water',20],['বিস্কুট','Biscuits',30],['আপেল','Apples',80]];
function shop(list){menu(T('কী কিনবেন? (আপনার কাছে ৳'+money+')','Buy (you have ৳'+money+')'),list.map(it=>[T(it[0],it[1])+' ৳'+it[2],()=>{if(!pay(it[2]))return;if(list===WEAR){inv.shirt=it[3];keep();say(T('পোশাক পরেছেন','Wearing it now'))}else if(list===TECH){inv.phone=true;keep();say(T('কেনা হয়েছে','Bought'))}else{inv.food=it;say(T('কিনেছেন। চেয়ারে বসে খান','Bought. Sit down to eat'))}}]))}
function sit(x,y,z,h){P.sit=true;P.x=x;P.y=y;P.z=z;P.h=h;P.vy=0;P.amp=0;if(inv.food){say(T('খাচ্ছেন: '+inv.food[0],'Eating '+inv.food[1]));inv.food=null}}
function bankMenu(){menu(T(`হাতে ৳${money} · ব্যাংকে ৳${inv.bank}`,`Cash ৳${money} · Bank ৳${inv.bank}`),[[T('সব জমা দিন','Deposit all'),()=>{inv.bank+=money;money=0;keep()}],[T('৳৫০০ তুলুন','Withdraw ৳500'),()=>{const a=Math.min(500,inv.bank);inv.bank-=a;money+=a;keep()}],[T('৳৫০০০ লোন নিন','Take ৳5000 loan'),()=>{if(inv.loan)return say(T('আগের লোন শোধ করুন','Repay first'));inv.loan=5500;money+=5000;keep();say(T('লোন পেলেন। ফেরত দিতে হবে ৳৫৫০০','Loan given. Repay ৳5500'))}],[T('লোন শোধ (বাকি ৳'+(inv.loan||0)+')','Repay loan (৳'+(inv.loan||0)+')'),()=>{const a=Math.min(money,inv.loan||0);money-=a;inv.loan-=a;keep();say(T('শোধ হলো ৳'+a,'Repaid ৳'+a))}],[T('ডেমো বোনাস ৳২০০০','Demo bonus ৳2000'),()=>{money+=2000;keep()}]])}
function buyCar(c,open,cost){if(!pay(cost))return;const o=mk(open?'open':'car',-124,-35,0);o.m=carM(c,open);parked.push(o);say(T('গাড়ি শোরুমের সামনের রাস্তায়','Your car is on the road outside'))}
function ticket(){if(!pay(300))return;menu(T('কোথায় উড়বেন?','Fly where?'),[[T('সিলেট','Sylhet'),()=>{goTo(-150,-205);say(T('সিলেটে পৌঁছেছেন','Arrived in Sylhet'))}],[T('মিরপুর রোড','Mirpur Road'),()=>{goTo(19,-30);say(T('ঢাকায় ফিরেছেন','Back in Dhaka'))}]])}
/* lift: ride to any floor */
function liftMenu(n){menu(T('কত তলায় যাবেন?','Which floor?'),Array.from({length:n},(_,k)=>[k?T(k+' তলা','Floor '+k):T('নিচতলা','Ground'),()=>rideLift(k)]))}
function rideLift(k){P.y=k*4+(k?0:.03);P.vy=0;P.sit=false;say(T(k?k+' তলায় পৌঁছেছেন':'নিচতলায় পৌঁছেছেন','Floor '+k))}
function goTo(x,z){if(room&&x<1500){leaveMesh();room=null;P.inside=false}P.veh=null;P.pass=null;P.ride=false;P.cock=false;P.sit=false;P.x=x;P.z=z;P.vy=0;P.y=floorAt(x,z,0)}
/* fighting: no blood, people get knocked down and get up again */
function carjack(n){if(n.lane==null)return;npcs.push({x:n.x+(n.x>0?3:-3),z:n.z,dir:1,sp:1.4,ph:0,l:looks[3],free:true});const d=npcs[npcs.length-1];d.x=clamp(n.x>0?18:-18,-20,20);wanted=Math.max(wanted,1);calm=0;say(T('গাড়ি ছিনতাই! পুলিশ আসছে','Carjacking! Police alerted'))}
/* passenger ride: the driver takes you there */
const DEST=[['মেট্রো স্টেশন','Metro station',11,90],['ঢাকা সিটি মল','City mall',-124,40],['ব্যাংক','Bank',-124,80],['তারা মসজিদ','Star mosque',-124,130],['বিমানবন্দর','Airport',-124,205],['সিলেট মাজার গেট','Sylhet gate',-124,-235],['স্মৃতিসৌধ','Memorial',-276,3],['হাতিরঝিল','Hatirjheel',52,-3],['পুরান ঢাকা','Old Dhaka',-11,-200]];
const road=(x,z)=>x<-106&&x>-134?'W':Math.abs(x)<=17?'M':'C';
function route(x,z,tx,tz){const pts=[],a=road(x,z),b=road(tx,tz);if(a==='M')x=clamp(x,-13,13);
 const join=(r,x,z)=>r==='M'?[x>0?11:-11,z]:r==='W'?[-120,z]:[x,x<0||x>16?0:z];
 pts.push(join(a,x,z));if(a!==b){const J={M:[0,0],W:[-120,0]};if(J[a])pts.push([a==='M'?pts[0][0]:-120,0]);if(a==='M'&&b==='W')pts.push([-120,0]);if(a==='W'&&b==='M')pts.push([tx>0?11:-11,0]);if(a==='C'&&b==='W')pts.push([-120,0]);if(a==='C'&&b==='M')pts.push([tx>0?11:-11,0]);if(J[b]&&b==='M')pts.push([tx,0]);if(a!=='C'&&b==='C')pts.push([a==='W'?-120:0,0])}
 else if(a==='C'){pts.push([x,0]);pts.push([tx,0])}pts.push([tx,tz]);return pts}
function hail(){if(P.pass){P.pass.stop=true;return}const n=nearest();if(!n||['heli','boat','plane','canoe'].includes(n.type))return;
 menu(T('ড্রাইভার কোথায় নিয়ে যাবে?','Where should the driver take you?'),DEST.map(d=>[T(d[0],d[1]),()=>{const fare=20+Math.round(Math.hypot(n.x-d[2],n.z-d[3])/10);if(!pay(fare))return;const i=traffic.indexOf(n);if(i>=0){traffic.splice(i,1);parked.push(n)}P.veh=n;P.cock=true;camP=.08;P.pass={pts:route(n.x,n.z,d[2],d[3]),i:0,v:0,name:d};camY=n.h;say(T('ভাড়া ৳'+fare+'। যাত্রা শুরু','Fare ৳'+fare))}]))}
function autodrive(dt,v){const q=P.pass,t=q.pts[q.i],dx=t[0]-v.x,dz=t[1]-v.z,d=Math.hypot(dx,dz),last=q.i===q.pts.length-1;
 const want=q.stop?0:Math.min(KIND[v.type].max*.75,last?Math.max(2,d*.6):16);q.v+=clamp(want-q.v,-18*dt,6*dt);
 if(d>.01){const th=Math.atan2(dx,dz);let e=th-v.h;e=Math.atan2(Math.sin(e),Math.cos(e));v.h+=clamp(e,-6*dt,6*dt);const st=Math.min(d,q.v*dt);v.x+=dx/d*st;v.z+=dz/d*st}
 v.v=q.v;P.x=v.x;P.z=v.z;P.y=v.y;P.h=v.h;
 if(d<1.2||q.stop&&q.v<.2){if(d<1.2&&!last){q.i++;return}v.v=0;q.v=0;const stopped=q.stop;P.pass=null;P.cock=false;P.veh=null;const s=v.x<-100?-1:1;P.x=v.x+Math.cos(v.h)*2.4;P.z=v.z-Math.sin(v.h)*2.4;if(hit(P.x,P.z,.35)){P.x=v.x-Math.cos(v.h)*2.4;P.z=v.z+Math.sin(v.h)*2.4}P.y=floorAt(P.x,P.z,0);say(stopped?T('নেমে গেছেন','Dropped off'):T('গন্তব্যে পৌঁছেছেন','You have arrived'))}}
function flyPlane(dt,v,ix,iy,up,down){const air=v.y>.3,thr=clamp(iy+(held.gas&&!air?1:0),-1,1);v.v=clamp(v.v+(thr*14-(air?0:v.v*.15))*dt,air?22:0,70);
 if(v.v>24&&up)v.y+=14*dt;if(down)v.y-=12*dt;v.y=clamp(v.y,0,160);v.h-=ix*(air?.7:.9)*dt*(v.v>2?1:0);
 const nx=v.x+Math.sin(v.h)*v.v*dt,nz=v.z+Math.cos(v.h)*v.v*dt;if(hit(nx,nz,2.5,v.y)||nx<-520||nx>190||nz<-950||nz>750){if(v.y>.3){v.h+=Math.PI*.9*dt;v.y+=10*dt}else v.v=0}else{v.x=nx;v.z=nz}
 P.x=v.x;P.z=v.z;P.y=v.y;P.h=v.h}
/* birds, police, effects */
const birds=Array.from({length:36},(_,i)=>({c:[[0,0],[-150,40],[-400,-320],[90,0],[-350,0]][i%5],r:rnd(45,12),a:rnd(TAU),y:rnd(30,16),s:rnd(.5,.25)}));
const wingM=part(g=>{g.tri('flat',[[0,0,.18],[.75,.02,-.08],[0,0,-.16]],[[0,1,0],[0,1,0],[0,1,0]],[[0,0],[0,0],[0,0]],hex(0x33363d));g.ball(0,0,0,.07,.07,.24,0x44474e,6)});
const gunM=part(g=>{g.box(0,0,.12,.06,.09,.34,0x15161a);g.box(0,-.1,0,.05,.16,.08,0x15161a)}),tracerM=part(g=>g.ball(0,0,0,.14,.14,.14,0xffd27a,6,'lamp'));
const flapper=(x,y,z,h,f)=>{const M=trs(x,y,z,h);draw(wingM,mul(M,trs(0,0,0,0,0,f)));draw(wingM,mul(M,trs(0,0,0,0,0,Math.PI-f)))};
function extras(cx,cz,range){if(room){draw(roomMesh,ID);for(const p of intPeople)drawPerson(p.l,p.x,p.y,p.z,p.h,0,0,false,false,'talk');if(P.gun&&false);return}extras3(cx,cz,range);const nr=(x,z,q=90)=>Math.abs(x-cx)<q&&Math.abs(z-cz)<q;
 for(const p of people)if(nr(p.x,p.z,45)&&Math.abs(p.y-P.y)<9)drawPerson(p.l,p.x,p.y,p.z,p.h,0,0);
 for(const c of showCars)if(nr(c.x,c.z))draw(c.m,trs(c.x,c.y,c.z,c.h));
 for(const c of cops)if(nr(c.x,c.z))drawPerson(police.l,c.x,c.y,c.z,c.h,c.ph,c.down>0?0:1,false,c.down>0);
 if(range>80){for(const b of birds){const x=b.c[0]+Math.cos(b.a)*b.r,z=b.c[1]+Math.sin(b.a)*b.r;if(nr(x,z,220))flapper(x,b.y,z,-b.a,Math.sin(time*9+b.a*7)*.6)}
  for(const q of pigeons)if(nr(q.x,q.z,60))flapper(q.x,.14+q.y,q.z,q.a,q.y>.1?Math.sin(time*22+q.a*9)*.8:-1.1)}
 if(P.gun&&!P.veh&&!P.ride&&!P.sit){const hx=P.x-Math.cos(P.h)*.27+Math.sin(P.h)*.12,hz=P.z+Math.sin(P.h)*.27+Math.cos(P.h)*.12;draw(gunM,trs(hx,P.y+.82,hz,P.h,0,0,inv.gun?1.7:1))}
 if(P.shot&&P.shot.t>0){const s=P.shot;for(let i=1;i<6;i++)draw(tracerM,trs(lerp(P.x,s.x,i/6),lerp(P.y+1.3,s.y,i/6),lerp(P.z,s.z,i/6),0,0,0,.35));draw(tracerM,trs(s.x,s.y,s.z))}}
function life(dt){
 if(P.shot)P.shot.t-=dt;
 for(const b of birds)b.a+=b.s*dt;
 for(const q of pigeons){const near=Math.hypot(q.x-P.x,q.z-P.z)<9&&P.y<3;q.y=clamp(q.y+(near?5:-2.2)*dt,0,7*q.s);if(q.y>.1){q.x+=Math.sin(q.a)*3*dt;q.z+=Math.cos(q.a)*3*dt;if(Math.hypot(q.x+150,q.z+235)>13)q.a=Math.atan2(-150-q.x,-235-q.z)}}
 if(!wanted){cops.length=0;return}
 while(cops.length<Math.min(4,wanted+1)){let x,z,i=0;do{x=P.x+(Math.random()<.5?-1:1)*(18+Math.random()*10);z=P.z+(Math.random()*40-20)}while(hit(x,z,.5)&&++i<20);cops.push({x,z,y:floorAt(x,z,P.y),h:0,ph:0,hp:2,down:0})}
 let far=true;for(const c of cops){if(c.down>0){c.down-=dt;continue}const dx=P.x-c.x,dz=P.z-c.z,d=Math.hypot(dx,dz)||1;if(d<45)far=false;c.h=Math.atan2(dx,dz);const sp=Math.min(3.6+wanted*.3,d)*dt;c.ph+=dt*9;
  const nx=c.x+dx/d*sp,nz=c.z+dz/d*sp;if(!hit(nx,c.z,.3,c.y))c.x=nx;if(!hit(c.x,nz,.3,c.y))c.z=nz;c.y=floorAt(c.x,c.z,c.y);
  if(d<1.1&&Math.abs(c.y-P.y)<1.5&&(!P.veh||Math.abs(P.veh.v)<2)){const fine=Math.min(money,100*wanted);money-=fine;wanted=0;keep();goTo(17.5,11);say(T('গ্রেফতার! জরিমানা ৳'+fine,'Busted! Fine ৳'+fine));return}}
 calm=far?calm+dt:0;if(calm>8){wanted=0;say(T('পুলিশ থেকে পালিয়েছেন','You escaped'))}}
function areaName(){if(room)return room.kind==='home'?T('বাড়ি · '+(room.k?room.k+' তলা':'নিচতলা'),'Home'):T('দোকান','Shop');if(P.train)return T('আন্তঃনগর ট্রেন','Intercity train');if(P.fly)return T('আকাশে','In flight');if(P.z<-430)return P.z>-800&&P.z<-540?T('পদ্মা সেতু','Padma Bridge'):T('পদ্মার পাড়','Padma bank');if(P.z>480)return T('চট্টগ্রাম','Chattogram');if(P.x>-106)return null;if(P.x<-190&&Math.abs(P.z)<190&&P.x>-280)return T('পুরান মহল্লা','Old lanes');const z=P.z,x=P.x;return z<-195?T('সিলেট','Sylhet'):z>180?T('বিমানবন্দর','Airport'):x<-270?T('সাভার স্মৃতিসৌধ','Memorial'):T('পশ্চিম অ্যাভিনিউ','West Avenue')}
/* full map with fast travel */
const PLACES=[['মিরপুর রোড',19,-20],['উত্তরা',19,200],['পুরান ঢাকা',-19,-200],['মেট্রো স্টেশন',19,83],["ওভারব্রিজ",19,-73],['হাতিরঝিল',57,8],['হেলিপ্যাড',36,64],['সিটি মল',-133,40],['ব্যাংক',-133,80],['গাড়ির শোরুম',-133,-35],['বাসা',-136,-70],['হোটেল',-133,-108],['তারা মসজিদ',-132,130],['সাদা প্রাসাদ',-140,-175],['স্মৃতিসৌধ',-282,11],['বিমানবন্দর',-134,205],['বিমানের ভিতরে',-236,246],['রানওয়ে',-175,276],['সিলেট গেট',-134,-235],['ট্রাস ব্রিজ',-268,-260],['ঝর্ণা',-390,-312],['চা বাগান',-182,-330],['অস্ত্রের দোকান',-133,15],['পুরান মহল্লা',-262,30],['কমলাপুর',-95,70],['পদ্মা সেতু',-120,-420],['ভাঙ্গা',40,-920],['টঙ্গী',222,150],['চট্টগ্রাম',-140,660]];
const MX=z=>(z+965)*900/1735,MZ=x=>(240-x)*560/850;
function openMap(){const g=$('big').getContext('2d');g.setTransform(4,0,0,4,0,0);fill(g,'#3f6b3a',0,0,900,560);const rc=(x0,x1,z0,z1,c)=>fill(g,c,MX(z0),MZ(x1),MX(z1)-MX(z0),MZ(x0)-MZ(x1));
 rc(-290,62,-430,430,'#77736c');rc(62,150,-160,160,'#2f87a8');for(const w of WATER)rc(w[0],w[1],w[2],w[3],'#2f87a8');rc(-16,16,-420,420,'#444');for(const z of CROSS)rc(-90,58,z-6,z+6,'#444');rc(-127,-113,-900,300,'#444');rc(-280,-90,-6,6,'#444');rc(-500,-150,268,302,'#333');rc(-520,-150,605,635,'#333');
 g.strokeStyle='#ffef9a';g.lineWidth=3;g.setLineDash([8,4]);g.beginPath();RAIL.concat([RAIL[0]]).forEach((p,i)=>g[i?'lineTo':'moveTo'](MX(p[2]),MZ(p[0])));g.stroke();g.setLineDash([]);
 g.font='bold 8px sans-serif';g.lineJoin='round';g.textAlign='center';const used=[];PLACES.forEach(([n,x,z])=>{const px=MX(z),py=MZ(x),w=g.measureText(n).width+4;let X=px,Y=py-9;for(const[ox,oy]of[[0,-9],[0,17],[0,-23],[0,31],[w/2+8,4],[-w/2-8,4],[0,-37],[0,45],[0,-51],[0,59]]){X=clamp(px+ox,w/2,900-w/2);Y=clamp(py+oy,12,556);if(!used.some(u=>Math.abs(u[0]-X)<(u[2]+w)/2&&Math.abs(u[1]-Y)<13))break}used.push([X,Y,w]);g.fillStyle='#ffd400';g.beginPath();g.arc(px,py,4,0,TAU);g.fill();g.strokeStyle='#000';g.lineWidth=3;g.strokeText(n,X,Y);g.fillStyle='#fff';g.fillText(n,X,Y)});
g.fillStyle='#f33';g.beginPath();g.arc(MX(P.z),MZ(P.x),9,0,TAU);g.fill();if(wanted&&crimeAt){g.strokeStyle='#f00';g.lineWidth=3;g.beginPath();g.ellipse(MX(crimeAt.z),MZ(crimeAt.x),150*900/1735,150*560/850,0,0,7);g.stroke()}$('mapT').textContent=T('জায়গায় চাপলে সেখানে চলে যাবেন','Tap a place to travel');$('mapPop').style.display='flex'}
$('big').addEventListener('click',e=>{const r=$('big').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*900,y=(e.clientY-r.top)/r.height*560;let b=null,bd=45;for(const p of PLACES){const d=Math.hypot(MX(p[2])-x,MZ(p[1])-y);if(d<bd){bd=d;b=p}}if(b){$('mapPop').style.display='none';if(!started)return;if(room)leaveRoom();P.fly=null;P.train=null;goTo(b[1],b[2]);say(b[0])}});
$('bM').onclick=openMap;
let busy=false;
$('goHome').onclick=()=>{$('mapPop').style.display='none';if(P.fly)return say(T('বিমান নামার পর যান','Wait until you land'));P.train=null;P.ride=false;P.sit=false;goTo(-136,-70)};
$('gig').onclick=()=>{$('mapPop').style.display='none';menu(T('কোন কাজ করবেন?','Pick a job'),[['ডাটা এন্ট্রি','Data entry',15,200],['ডিজাইন','Design',30,500],['অনলাইন টিউশন','Online tutoring',45,900]].map(([b,e,sec,pay])=>[T(b+' · ৳'+pay,e+' · ৳'+pay),()=>{if(busy)return say(T('একটা কাজ চলছে','Already working'));busy=true;say(T(sec+' সেকেন্ড পর টাকা পাবেন','Paid in '+sec+' s'));setTimeout(()=>{busy=false;money+=pay;keep();say(T('আয় হলো ৳'+pay,'Earned ৳'+pay))},sec*1000)}]))};
function announce(t){say(t);try{const u=new SpeechSynthesisUtterance(t);u.lang='bn-BD';speechSynthesis.speak(u)}catch(e){}}
let jetPhase='';
setInterval(()=>{if(!started||Math.hypot(P.x+175,P.z-250)>200)return;const c=(time%70)/70,p=c<.3?'land':c>.62?'off':'';if(p&&p!==jetPhase)announce(p==='land'?'মনোযোগ দিন, একটি বিমান এখন অবতরণ করছে':'মনোযোগ দিন, একটি বিমান এখন উড্ডয়ন করছে');jetPhase=p},1000);$('mapX').onclick=()=>$('mapPop').style.display='none';
const tap=(id,fn)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();fn()});
tap('bF',()=>say(T('👋 অভিবাদন','👋 Greeting')));tap('bG',()=>{$('gearWheel').style.display='flex'});tap('bP',hail);tap('bV',()=>{P.cock=!P.cock;camT=0});
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='KeyF')say(T('👋 অভিবাদন','👋 Greeting'));if(e.code==='KeyG')$('gearWheel').style.display='flex';if(e.code==='KeyV')P.cock=!P.cock;if(e.code==='KeyT')hail();if(e.code==='KeyM')openMap()});

/* ========== v3 gameplay ========== */
inv.guns=inv.guns||[0];inv.gun=inv.gun||0;
const WPN=[['পিস্তল','Pistol',0,2,40,.35],['AK-47','AK-47',900,2,60,.12],['Kar98','Kar98',700,4,90,1.1],['AWM','AWM',1800,8,150,1.6],['M82B','M82B',2500,10,170,1.8],['SCAR','SCAR',1100,2,75,.1]];
/* ---- shops open and close ---- */
const openNow=S=>clock>=480&&clock<S.close;
const SHOPTYPE=[0,1,2,3,4,5,6,7];
function enterShop(S){if(S.close&&!openNow(S))return say(T('দোকান বন্ধ। সকাল ৮টায় খুলবে','Closed until 8 am'));enterRoom({kind:'shop',type:S.type,id:S.id,out:[S.x,S.z]},0)}
function enterHome(D,k){enterRoom({kind:'home',D,id:D.id,out:[D.x,D.z]},k)}
/* ---- on-demand interiors, far away from the city ---- */
const IX=2000,intSolids=[],intSpots=[],intPeople=[];let room=null,roomMesh=[];
ROOMS.push([IX-9,-1,-8,IX+9,3.4,8]);
function enterRoom(R,k){leaveMesh();room=R;room.k=k;const g=new Geo(),x=IX,z=0;let sd=R.id*97+k*13+11;const r=(a,b=0)=>{sd=(sd*16807)%2147483647;return b+sd/2147483647*(a-b)},pk=a=>a[Math.floor(r(a.length))%a.length];
 const sol=(a,b,w,d,h)=>intSolids.push({x0:a-w/2,x1:a+w/2,z0:b-d/2,z1:b+d/2,h,y0:0}),bx=(a,y,b,w,h,d,c,m,s=true)=>{g.box(a,y+h/2,b,w,h,d,c,m||'flat',{bottom:1});if(s&&y<1)sol(a,b,w,d,y+h)},sp=(a,b,label,fn,rr=1.3)=>intSpots.push({x:a,y:0,z:b,r:rr,label,fn});
 const wall=pk([0xe9e0cd,0xd8e4dc,0xf0d9c8,0xdde3ee,0xf3ecd9]);
 g.ground('tile',x-7,-6,x+7,6,.02,R.kind==='home'?pk([0xd9b48a,0xe8e4dc,0xc7b299]):0xe8e8e8,2);g.box(x,3.35,z,14.4,.2,12.4,0xf4f1ea,'flat',{bottom:1});
 for(const[a,b,w,d]of[[0,-6.1,14.4,.2],[0,6.1,14.4,.2],[-7.1,0,.2,12.4],[7.1,0,.2,12.4]]){g.box(x+a,1.65,b,w,3.3,d,wall);sol(x+a,b,w,d,3.3)}
 for(const q of[-3,3])g.box(x+q,3.18,0,.3,.06,6,0xfff4d6,'lamp');
 /* windows showing the sky */
 for(const q of[-3.8,3.8]){g.box(x+q,1.8,-5.96,2,1.4,.06,clock>1110||clock<330?0x1a2440:0x9fd0ee,'lamp');g.box(x+q,1.8,-5.9,.08,1.4,.04,0x555555);g.box(x+q,1.8,-5.9,2,.08,.04,0x555555)}
 g.box(x+6.96,1.15,3,.08,2.3,1.6,0x5a3b25);sp(x+6,3,['বাইরে যান','Go outside'],leaveRoom);
 if(R.kind==='home'){
  /* living */bx(x+3,0,-4.7,3.2,.5,1,pk([0x3f5a7a,0x7a3f3f,0x4d6b47]));g.box(x+3,.85,-5.2,3.2,.7,.25,0x39495f);bx(x+3,0,-3,1.4,.45,.8,0x6b4429);bx(x+6.6,0,-1.5,.5,.6,2,0x333333);g.box(x+6.85,1.5,-1.5,.08,1,1.7,0x0b1016,'glass');
  /* bedroom */g.box(x-1,1.65,-3.2,.15,3.3,5.6,wall);sol(x-1,-3.2,.15,5.6,3.3);bx(x-4.8,0,-3.9,2.2,.45,3,0x6b4429);g.box(x-4.8,.56,-3.9,2.05,.22,2.85,0xf1ede4);g.box(x-4.8,.7,-3.4,2.1,.1,1.8,pk([0x7d2b3a,0x1f5f8b,0x2e7d32]));g.box(x-4.8,.76,-5,1.3,.18,.5,0xffffff);bx(x-2,0,-5.4,1.4,2.2,.6,0x5d4037);
  sp(x-3,-3.6,['ঘুমান','Sleep'],()=>{clock=(clock+480)%1440;say(T('৮ ঘণ্টা ঘুমালেন','You slept'))});
  /* kitchen */bx(x-5.3,0,5.4,3.2,.9,.9,0x8a6a4a);g.box(x-6,.95,5.4,.7,.1,.6,0x222222);for(const q of[-.18,.18])g.tube([x-6+q,1,5.4],[x-6+q,1.04,5.4],.12,.12,0x777777,10);g.tube([x-5,.9,5.4],[x-5,1.15,5.4],.2,.22,0xc0c4c8,10,'paint');bx(x-6.6,0,3.9,.8,1.9,.8,0xe6e9ee);
  bx(x-2.2,0,3,1.6,.78,1,0x9c6b43);for(const q of[-1.2,1.2]){g.box(x-2.2+q,.45,3,.5,.08,.5,0x8a5a33);g.box(x-2.2+q*1.22,.75,3,.07,.55,.5,0x8a5a33);for(const a of[-.2,.2])for(const b of[-.2,.2])g.box(x-2.2+q+a,.22,3+b,.05,.44,.05,0x333333)}
  sp(x-4.6,4.3,['খাবার খান','Eat'],()=>say(T('ঘরের খাবার খেলেন','You ate a home meal')));
  /* washroom */g.box(x+.8,1.65,4,.15,3.3,4,0xbfd6dd);sol(x+.8,4,.15,4,3.3);g.box(x+4,1.65,2,.15*1,3.3,.15,0xbfd6dd);g.box(x+1.6,1.65,2,1.6,3.3,.15,0xbfd6dd);sol(x+1.6,2,1.6,.15,3.3);g.box(x+4.4,1.65,4,.15,3.3,4,0xbfd6dd);sol(x+4.4,4,.15,4,3.3);
  g.tube([x+3.6,0,5.4],[x+3.6,.45,5.4],.28,.34,0xffffff,12);g.box(x+3.6,.8,5.9,.7,.6,.22,0xffffff);bx(x+1.6,.75,5.6,.8,.14,.5,0xffffff,0,false);g.box(x+1.6,1.6,5.96,.7,.8,.04,0x9fc4d4,'glass');sol(x+3.6,5.5,.7,.9,1);
  sp(x+2.5,4.6,['হাত-মুখ ধুন','Wash'],()=>say(T('ফ্রেশ হলেন','Freshened up')),1);
  g.box(x+6.9,1.6,-4.5,.2,2.8,2.2,0xb9bec4,'paint');g.box(x+6.75,1.5,-4.5,.04,2.6,.05,0x444444);
  sp(x+5.8,-4.5,['লিফট / ছাদ','Lift / roof'],()=>floorMenu(R.D),1.5)}
 else{const t=R.type,gun=t===8,cols=[[0x8bc34a,0xff7043,0xffee58,0xd7ccc8],[0xe6a817,0xd84315,0xf5e6c4],[0xffffff,0x43a047,0xe53935,0x1e88e5],[0x111111,0x90a4ae,0x1a237e],[0x1565c0,0xad1457,0x2e7d32,0xf9a825],[0xd7a86e,0xc62828,0xffffff],[0x263238,0xb0bec5,0x0277bd],[0xf4c430,0xe8b4b8,0xfaf0e6]][t]||[0x222222];
  bx(x-4,0,0,1.1,1.05,5,0x7a5230);intPeople.push({x:x-5.3,y:0,z:.6,h:Math.PI/2,l:looks[R.id%10]});
  for(let h=0;h<4;h++){g.box(x-6.8,.5+h*.65,0,.45,.07,8,0x8b8378);for(let i=0;i<22;i++){if(gun){if(i%4===0&&h>0)gunShape(g,x-6.65,.72+h*.6,-3.6+i*.34,h+i)}else g.box(x-6.75,.72+h*.65,-3.8+i*.36,.3,r(.45,.22),.26,pk(cols))}}
  for(const q of[-3.6,3.6]){if(t===1||t===5){for(const a of[0,3.4]){g.tube([x+a,0,q],[x+a,.8,q],.08,.08,0x333333,8);g.tube([x+a,.8,q],[x+a,.86,q],.65,.65,0xd9c9a8,16);sol(x+a,q,.8,.8,.9);g.box(x+a+1,.45,q,.5,.08,.5,0x8a5a33);g.box(x+a+1.27,.75,q,.07,.55,.5,0x8a5a33);intSpots.push({x:x+a+1,y:0,z:q,r:.9,label:['বসুন','Sit'],fn:()=>sit(x+a+1,0,q,-Math.PI/2)})}}
    else if(t===4){g.box(x+1.5,1.7,q,6,.07,.07,0x888888);for(let i=0;i<16;i++)g.box(x-1.3+i*.36,1.15,q,.12,1,.6,pk(cols));sol(x+1.5,q,6,.6,1.8)}
    else{bx(x+1.5,0,q,6,gun?.9:1.5,.8,gun?0x2c3426:0x8b8378);for(let i=0;i<26;i++){if(gun){if(i%5===0)gunShape(g,x-1+i*.23,.98,q,i,1)}else g.box(x-1.2+i*.22,(i%2?1.55:.5),q+(i%2?0:.44),.17,.3,.15,pk(cols))}}}
  if(t!==1&&t!==5)intPeople.push({x:x+2,y:0,z:1,h:-1.9,l:looks[(R.id+3)%10]});
  sp(x-2.7,0,gun?['অস্ত্র কিনুন','Buy weapons']:['কিনুন','Buy'],gun?gunMenu:()=>shop([GROC,FOOD,[['ওষুধ','Medicine',60],['মাস্ক','Mask',10]],TECH,WEAR,SNACK,TECH,[['রসগোল্লা','Rosogolla',30],['দই','Doi',90],['জিলাপি','Jilapi',40]]][t]),1.8)}
 roomMesh=g.build();P.inside=true;P.x=IX+5.2;P.z=R.kind==='home'?.8:3;P.y=0;P.vy=0;P.h=-Math.PI/2;camY=-Math.PI/2;P.sit=false}
function leaveMesh(){for(const m of roomMesh)gl.deleteVertexArray(m.vao);roomMesh=[];intSolids.length=intSpots.length=intPeople.length=0}
function leaveRoom(){const o=room.out;leaveMesh();room=null;P.inside=false;goTo(o[0],o[1])}
function floorMenu(D){const list=[];for(let k=0;k<D.floors;k++)list.push([k?T(k+' তলা','Floor '+k):T('নিচতলা','Ground'),()=>{enterHome(D,k);say(T(k?k+' তলা':'নিচতলা','Floor '+k))}]);
 list.push([T('ছাদ','Roof'),()=>toRoof(D)]);menu(T('কোথায় যাবেন?','Where to?'),list)}
function toRoof(D){leaveMesh();room=null;P.inside=false;goTo(D.cx,D.cz);P.y=D.roof;P.roofD=D;say(T('ছাদে উঠেছেন','On the roof'))}
/* ---- weapons ---- */
function gunShape(g,x,y,z,i,flat){const L=.5+(i%3)*.18;if(flat){g.box(x,y,z,L,.07,.09,0x15161a);g.box(x+L/2+.15,y,z,.3,.035,.035,0x2a2c30);g.box(x-L/2-.1,y,z,.22,.09,.12,i%2?0x6b4429:0x222222)}else{g.box(x,y,z,.09,.11,L,0x15161a);g.box(x,y,z+L/2+.15,.04,.04,.3,0x2a2c30);g.box(x,y-.04,z-L/2-.1,.1,.15,.22,i%2?0x6b4429:0x222222);g.box(x,y-.14,z,.06,.18,.09,0x222222)}}
function gunMenu(){menu(T('অস্ত্র (৳'+money+')','Weapons (৳'+money+')'),[['৩০ গুলি কিনুন ৳২০০',()=>{if(!pay(200))return;inv.ammo+=30;keep();gunMenu()}],['৩০ গুলি বিক্রি ৳১০০',()=>{if(inv.ammo>=30){inv.ammo-=30;money+=100;keep()}gunMenu()}]].concat(WPN.map((w,i)=>[T(w[0],w[1])+(inv.guns.includes(i)?' ✓':' ৳'+w[2]),()=>{if(!inv.guns.includes(i)){if(!pay(w[2]))return;inv.guns.push(i)}inv.gun=i;keep();say(T(w[0]+' হাতে নিলেন',w[1]+' equipped'))}])))}
function bag(){menu(T('আপনার ব্যাগ','Your backpack'),[['📱 মোবাইল ফোন','Phone'],['💧 পানির বোতল','Water bottle'],['🥪 খাবার','Food'],['📷 ক্যামেরা','Camera'],['🧰 মেরামতের কিট','Repair kit'],['🧭 কম্পাস','Compass']].map(a=>[T(a[0],a[1]),()=>say(T(a[0]+' ব্যাগে আছে',a[1]+' is in your bag'))]))}
let cool=0;
/* ---- intercity train ---- */
const trains=[0,.5].map(f=>({s:f*RL,v:0,wait:0,last:-1}));
function trainLife(dt){for(const t of trains){if(t.wait>0){t.wait-=dt;continue}let d=1e9,k=-1;STOPS.forEach((q,i)=>{const a=((q.s-t.s)%RL+RL)%RL;if(a<d&&i!==t.last){d=a;k=i}});
 t.v+=clamp(Math.max(4,Math.min(24,d*.45))-t.v,-10*dt,3*dt);if(d<=t.v*dt+.3){t.s=STOPS[k].s;t.v=0;t.wait=14;t.last=k;t.at=k}else t.s+=t.v*dt}}
const stoppedHere=()=>{for(const t of trains)if(t.wait>0){const q=STOPS[t.at];if(Math.abs(P.x-q.px)<60&&Math.abs(P.z-q.pz)<60&&P.y>.5&&P.y<2.2)return t}return null};
/* interior of a carriage: open windows so the world is visible */
const carriageM=part(g=>{g.box(0,.55,0,2.9,.1,16,0x8d9298);g.box(0,3.05,0,2.9,.12,16,0xeeece6,'flat',{bottom:1});for(const x of[-.6,.6])g.box(x,2.98,0,.14,.04,15,0xffffff,'lamp');
 for(const s of[-1.45,1.45]){g.box(s,1.05,0,.1,.95,16,0xe4e7e6);g.box(s,2.8,0,.1,.55,16,0xe4e7e6);for(let z=-8;z<=8;z+=2.66)g.box(s,2,z,.12,1.05,.42,0xd5d9da);
  for(let z=-6.7;z<=6.8;z+=2.66){g.box(s*.82,1.02,z,.5,.14,1.9,0x6cbf2f);g.box(s*.95,1.45,z,.1,.6,1.9,0x6cbf2f)}g.box(s*.96,2.8,0,.03,.34,12,0xffffff,'sign',{uv:signUV(29)})}
 for(const x of[-.55,.55]){g.tube([x,2.55,-7.8],[x,2.55,7.8],.025,.025,0xc9ced3,6,'paint');for(let z=-7;z<=7;z+=.9){g.tube([x,2.55,z],[x,2.3,z],.012,.012,0x999999,4);g.box(x,2.25,z,.12,.1,.03,0xdddddd)}}
 for(let z=-5.4;z<=5.4;z+=2.7)g.tube([0,.6,z],[0,3,z],.03,.03,0xc9ced3,6,'paint');for(const e of[-8,8]){g.box(e>0?-.95:-.95,1.8,e,1,2.5,.12,0xd5d9da);g.box(.95,1.8,e,1,2.5,.12,0xd5d9da)}});
/* ---- flights ---- */
const FPATH=[[-180,0,285],[-260,0,285],[-370,14,285],[-460,60,320],[-490,85,450],[-460,70,560],[-420,30,620],[-340,6,620],[-270,0,620],[-200,0,620]];
function catmull(P_,t){const n=P_.length-1,i=Math.min(n-1,Math.floor(t*n)),u=t*n-i,p=[P_[Math.max(0,i-1)],P_[i],P_[i+1],P_[Math.min(n,i+2)]];return[0,1,2].map(k=>.5*(2*p[1][k]+(p[2][k]-p[0][k])*u+(2*p[0][k]-5*p[1][k]+4*p[2][k]-p[3][k])*u*u+(3*p[1][k]-p[0][k]-3*p[2][k]+p[3][k])*u*u*u))}
function flyState(f){const t=clamp(f.t/45,0,1),e=t*t*(3-2*t),path=f.back?FPATH.slice().reverse():FPATH,a=catmull(path,e),b=catmull(path,Math.min(1,e+.004)),a0=catmull(path,Math.max(0,e-.004));return{x:a[0],y:Math.max(0,a[1]),z:a[2],h:Math.atan2(b[0]-a0[0],b[2]-a0[2]),p:-Math.atan2(b[1]-a0[1],Math.hypot(b[0]-a0[0],b[2]-a0[2])||1)}}
function takeFlight(back){P.fly={t:0,back};setTimeout(()=>announce('যাত্রীবৃন্দ, আমাদের বিমান এখন উড্ডয়ন করছে'),300);P.sit=false;camY=1.57;say(T(back?'ঢাকার ফ্লাইট':'চট্টগ্রামের ফ্লাইট',back?'Flight to Dhaka':'Flight to Chattogram'))}
function ticket(){menu(T('টিকিট (৳৩০০)','Tickets (৳300)'),[[T('চট্টগ্রাম','Chattogram'),()=>{if(pay(300))takeFlight(false)}],[T('সিলেট','Sylhet'),()=>{if(pay(300)){goTo(-150,-205);say(T('সিলেটে পৌঁছেছেন','Arrived in Sylhet'))}}]])}
function ticketCTG(){menu(T('টিকিট (৳৩০০)','Tickets (৳300)'),[[T('ঢাকা','Dhaka'),()=>{if(pay(300))takeFlight(true)}]])}
const jetCabin=part(g=>{g.box(0,0,0,4.6,.1,17,0x1d2a4a);g.box(0,2.45,0,3.6,.1,17,0xf1efe9,'flat',{bottom:1});for(const s of[-1,1]){g.box(s*2.25,.5,0,.1,.95,17,0xf2f0ea);g.box(s*2.05,2.05,0,.3,.55,17,0xeae8e2);for(let z=-8;z<=8;z+=1.6)g.box(s*2.26,1.35,z,.1,.8,.75,0xf2f0ea);g.box(s*1.55,2.2,0,.8,.12,16,0xe2e0da,'flat',{bottom:1})}
 for(let z=-7;z<=6;z+=1.25)for(const x of[-1.75,-1.15,1.15,1.75]){g.box(x,.45,z,.55,.14,.55,0x1f3a7a);g.box(x,.95,z-.28,.55,.9,.14,0x1f3a7a);g.box(x,1.38,z-.19,.36,.24,.06,0xf2b824)}g.box(0,1.3,8.4,4.4,2.5,.1,0x6b4429);g.box(0,1.3,-8.4,4.4,2.5,.1,0x6b4429);g.box(0,1.6,8.32,1.2,.7,.04,0x0f2742,'sign',{uv:signUV(37)})});
const airlinerM=part(g=>{g.tube([0,4,-12],[0,4,11],2,2,0xf6f6f4,18,'paint');g.ball(0,4,11,2,2,4,0xf6f6f4,18,'paint');g.tube([0,4,-12],[0,5,-19],2,.35,0xf6f6f4,18,'paint');g.ball(0,4.7,13.6,1.2,.6,1.2,0x172433,10,'glass');g.box(0,3.3,.5,32,.3,4,0xdfe3e8,'paint',{bottom:1});g.box(0,4.8,-16,12,.22,2.4,0xdfe3e8,'paint',{bottom:1});g.ext([[-14,5.6],[-17.5,11.5],[-19,11.5],[-18.4,5]],.35,0x0b7a4b);g.tube([-.19,8.6,-17.2],[.19,8.6,-17.2],1,1,0xd8232a,16);
 for(const s of[-1,1]){for(const q of[6,11])g.tube([s*q,2.4,-.6],[s*q,2.4,2.8],.95,.85,0x0b7a4b,14,'paint');g.box(s*2.01,3.5,-1,.04,.5,21,0x0b7a4b,'paint');for(let z=-10;z<=9;z+=1.1)g.box(s*1.99,4.5,z,.05,.45,.4,0x1c2a3a,'glass');g.box(s*2.03,5.15,3,.03,.9,10,0xffffff,'sign',{uv:signUV(39)})}
 wheels(g,[-2.6,2.6],[-.5,.6],.75,.5);wheels(g,[0],[10],.55,.3);for(const s of[-2.6,2.6])g.tube([s,.8,0],[s,3.2,0],.16,.16,0x777777,8);g.tube([0,.6,10],[0,2.2,10],.12,.12,0x777777,8)});
function aiJet(){const c=(time%70)/70;/* land, roll out, wait, take off */
 if(c<.3){const t=c/.3;return{x:lerp(-700,-430,t),y:lerp(90,0,t),z:285,h:Math.PI/2,p:.04}}if(c<.5){const t=(c-.3)/.2;return{x:lerp(-430,-220,1-(1-t)**2),y:0,z:285,h:Math.PI/2,p:0}}
 if(c<.62)return{x:-220,y:0,z:285,h:Math.PI/2-(c-.5)/.12*Math.PI,p:0};const t=(c-.62)/.38,x=lerp(-220,-760,t*t);return{x,y:x<-380?(-380-x)*.32:0,z:285,h:-Math.PI/2,p:x<-380?-.28:0}}
/* ---- crash, fire service ---- */
let crash=null;let CX=-120,CZ=-150;
const crashSites=[
 {x:-120,z:-150,used:false,name:['পুরান ঢাকার সড়ক','Old Dhaka road']},
 {x:-250,z:240,used:false,name:['উত্তরার বিমানপথ','Uttara flight path']},
 {x:120,z:-250,used:false,name:['শহরের বাইরের রানওয়ে এলাকা','Outer runway area']}
];
function startCrash(site=crashSites.find(q=>!q.used)){
 if(crash||!site||site.used)return;
 site.used=true;CX=site.x;CZ=site.z;crash={t:0,fire:1};
 P.gun=false;say(T('জরুরি বিমান দুর্ঘটনা! ফায়ার সার্ভিস ও উদ্ধারকারী দল আসছে','Emergency aircraft incident! Fire and rescue teams are responding'));
}
const debrisM=part(g=>{let s=9;const r=(a,b)=>{s=(s*16807)%2147483647;return b+s/2147483647*(a-b)};for(let i=0;i<110;i++){const x=r(9,-9),z=r(13,-13);g.ext([[0,0],[r(1.4,.4),r(.5,0)],[r(.6,-.2),r(1,.2)]],r(1.2,.2),[0xeeeeec,0x9aa0a6,0x33363a,0x7a1f1f][i%4],'paint');const q=g.m.paint;for(let j=q.length-264;j<q.length;j+=11)if(j>=0){q[j]+=x;q[j+1]+=.05;q[j+2]+=z}}
 g.tube([-2,1.3,-7],[1,1.6,3],1.5,1.5,0xe8e8e4,14,'paint');g.ball(1,1.6,3,1.5,1.4,1.2,0x2b2b2b,10);g.ext([[-6,1],[-9,5.5],[-10.5,5.5],[-9.5,.5]],.3,0x1c1f2a);g.tube([3,.6,7],[5,.5,9],1,1,0x555a60,12,'paint');g.box(-5,.6,4,9,.16,2,0xdfe3e8,'paint',{bottom:1})});
const flameM=part(g=>{g.tube([0,-.5,0],[0,1.3,0],.42,.02,0xff5a00,7,'lamp');g.tube([.22,-.4,.15],[.34,.8,.22],.24,.02,0xff9000,6,'lamp');g.tube([-.2,-.3,-.1],[-.28,1,-.16],.2,.02,0xffc400,6,'lamp')}),smokeM=part(g=>g.ball(0,0,0,.75,.65,.75,0x55565c,9)),dropM=part(g=>g.ball(0,0,0,.14,.14,.14,0x9fd8ff,5,'lamp'));
const truckM=part(g=>{g.box(0,1.75,-.9,2.5,2.1,4.6,0xc4151c,'paint');g.ext([[1.5,.8],[3.9,.8],[3.9,1.9],[3.4,2.95],[1.5,2.95]],2.45,0xc4151c,'paint');g.ext([[3.93,1.9],[3.45,2.85],[3.4,2.85],[3.88,1.9]],2.2,0x1d2b36,'glass');for(const s of[-1.27,1.27]){g.box(s,2.45,-.9,.04,.6,4.4,0xffffff,'sign',{uv:signUV(40)});g.box(s,2.3,2.4,.04,.7,1.1,0x1d2b36,'glass');g.box(s,1.3,-.9,.04,.1,4.6,0xf4c430);for(let z=-2.4;z<=.6;z+=1)g.box(s,1.65,z,.04,.55,.75,0xb9bec4,'paint')}
 g.box(0,3.1,2.4,1.6,.2,.4,0x2a6cff,'lamp');g.tube([-.6,2.95,-3],[-.6,2.95,1],.07,.07,0xcccccc,6);g.tube([.6,2.95,-3],[.6,2.95,1],.07,.07,0xcccccc,6);wheels(g,[-1.15,1.15],[2.7,-2.1],.55,.4);lights(g,.8,1.15,3.92,-3.22)});
let fireman,onlook;
function crashDraw(){const c=crash,t=c.t;fireman=fireman||person({skin:0xa66d48,shirt:0xe8641b,pant:0xe8641b,hair:0xf0f0f0});
 if(t<7){const u=t/7,y=lerp(55,1,u),z=lerp(CZ+190,CZ,u);draw(airlinerM,trs(CX,y,z,Math.PI,.26,Math.sin(t*3)*.12));for(let i=1;i<14;i++)draw(smokeM,trs(CX+Math.sin(i+t*5),y+4+i*.7,z+i*4,0,0,0,.6+i*.16));return}
 draw(debrisM,trs(CX,0,CZ));
 for(let i=0;i<34;i++){const a=i*2.4,q=(i%9)*.9+1,f=c.fire*(.7+.5*Math.sin(time*13+i*3));if(f>.12)draw(flameM,trs(CX+Math.cos(a)*q,.6+f*.7,CZ+Math.sin(a)*q*1.4,time+i,0,0,f*.95))}
 for(let i=0;i<22;i++){const u=(time*.22+i/22)%1;if(c.fire<.1&&i>7)break;draw(smokeM,trs(CX+Math.sin(i*5)*3+u*7,2+u*24,CZ+Math.cos(i*7)*4,i,0,0,(.6+u*2.4)*(.4+c.fire*.6)))}
 if(t<8.2)for(let i=0;i<14;i++){const a=i/14*TAU;draw(flameM,trs(CX+Math.cos(a)*(t-7)*9,2.5,CZ+Math.sin(a)*(t-7)*9,0,0,0,4))}
 if(t>9){const u=clamp((t-9)/8,0,1);for(const[s,o]of[[-3.6,0],[3.6,4]])draw(truckM,trs(CX+s,0,lerp(CZ+120,CZ+19+o,1-(1-u)**2),Math.PI))}
 if(t>17){const u=clamp((t-17)/4,0,1);for(let i=0;i<6;i++){const a=(i-2.5)*.42,fx=CX+Math.sin(a)*12,fz=CZ+Math.cos(a)*13,x=lerp(CX+(i%2?3:-3),fx,u),z=lerp(CZ+19,fz,u);drawPerson(fireman,x,0,z,Math.atan2(CX-x,CZ-z),time*9,u<1?.9:0,false,false,u>=1?'aim':null);
   if(u>=1&&c.fire>.02)for(let k=0;k<9;k++){const v=(k/9+time*1.6+i*.17)%1;draw(dropM,trs(lerp(x,CX,v*.85),1.1+Math.sin(v*Math.PI)*2.6,lerp(z,CZ,v*.85)))}}}
 for(let i=0;i<16;i++){const x=CX+(i%2?8.6:-8.6)+Math.sin(i*9),z=CZ+4+(i-8)*2.1;drawPerson(looks[i%10],x,0,z,Math.atan2(CX-x,CZ-z),time*2+i,0,false,false,i%3?'talk':null)}}
function crashLife(dt){if(!crash)return;const c=crash;c.t+=dt;if(c.t>=7&&c.t-dt<7){snd.boom();const d=Math.hypot(P.x-CX,P.z-CZ);if(d<8&&!P.veh&&!room)say(T('নিরাপদ দূরত্বে সরে যান','Move to a safe distance'))}
 if(c.t>22)c.fire=Math.max(0,c.fire-dt/24);if(c.t>9&&c.t<19)snd.siren();if(c.t>68){crash=null;say(T('আগুন নিভেছে, রাস্তা পরিষ্কার','Fire out, road cleared'))}}
/* ---- people doing things ---- */
const groups=[];
for(let i=0;i<46;i++){const lane=i%3,x=lane===0?pick([-20.4,-17.4,17.4,20.4]):lane===1?pick([-262.8,-252.4,-242,-231.6,-221.2,-210.8]):pick([-130,-110]),z=lane===2?rnd(170,-240):rnd(175,-175);if(Math.abs(z)<12||lane===0&&Math.abs(z-100)<22)continue;
 groups.push({x,z,type:i%11===5?'fight':'talk',a:looks[i%10],b:looks[(i+4)%10]})}
for(let i=0;i<46;i++){const x=pick([-262.8,-252.4,-242,-231.6,-221.2,-210.8,-200.4]),up=rnd()<.5;npcs.push({x,z:up?rnd(178,14):rnd(-14,-182),lo:up?14:-182,hi:up?178:-14,dir:rnd()<.5?1:-1,sp:rnd(1.5,.8),ph:rnd(9),l:looks[i%10]})}
const boarding=Array.from({length:7},(_,i)=>({u:i/7,l:looks[(i*3)%10]}));
const BPATH=[[-184,0,222],[-205,0,240],[-236,0,244],[-236,0,243],[-236,3.2,235],[-240,3.2,232]];
function drawGroups(cx,cz){for(const g of groups){if(Math.abs(g.x-cx)>45||Math.abs(g.z-cz)>45)continue;const f=g.type==='fight',s=f?Math.max(0,Math.sin(time*5+g.z))*.25:0,y=floorAt(g.x,g.z,1);
  drawPerson(g.a,g.x,y,g.z-.6+s,0,time*(f?8:1),f?.35:0,false,false,f?'punch':Math.sin(time*.8+g.z)>0?'talk':null);drawPerson(g.b,g.x,y,g.z+.6+s,Math.PI,time*(f?8:1)+2,f?.35:0,false,false,f?'punch':Math.sin(time*.8+g.z)<=0?'talk':null)}
 for(const q of boarding){const t=q.u*(BPATH.length-1),i=Math.floor(t),a=BPATH[i],b=BPATH[i+1],u=t-i,x=lerp(a[0],b[0],u),z=lerp(a[2],b[2],u);if(Math.abs(x-cx)<80&&Math.abs(z-cz)<80)drawPerson(q.l,x,lerp(a[1],b[1],u),z,Math.atan2(b[0]-a[0],b[2]-a[2]),time*6+q.u*40,.7)}}
/* ---- shopkeepers go home at night ---- */
const goers=[];
function shopLife(dt){for(const S of SHOPS){const o=openNow(S);if(S.was&&!o&&Math.hypot(S.x-P.x,S.z-P.z)<90)for(let i=0;i<2;i++)goers.push({x:S.x+S.face*i*.6,z:S.z,dir:i?1:-1,t:30,l:looks[(S.id+i)%10],ph:i});S.was=o}
 for(let i=goers.length-1;i>=0;i--){const g=goers[i];g.t-=dt;g.z+=g.dir*1.3*dt;g.ph+=dt*4.5;if(g.t<0)goers.splice(i,1)}}
const shutterM=part(g=>{for(let y=0;y<2.7;y+=.18)g.box(0,y+.09,0,.1,.16,3.15,y/.18&1?0x8b9299:0x9aa1a8,'paint');g.box(.07,.2,0,.06,.12,.3,0x333333)});
function extras3(cx,cz,range){
 for(const S of SHOPS){if(openNow(S)||Math.abs(S.cz-cz)>110||Math.abs(S.x-cx)>110)continue;for(const q of S.fronts)draw(shutterM,trs(S.fx+S.face*.1,0,S.cz+q))}
 for(const g of goers)drawPerson(g.l,g.x,Math.max(.16,floorAt(g.x,g.z,1)),g.z,g.dir>0?0:Math.PI,g.ph,.7);
 drawGroups(cx,cz);
 trains.forEach(t=>{for(let i=0;i<5;i++){if(P.train===t&&i===2)continue;const q=railAt(t.s-(i-2)*17.6);if(Math.abs(q.x-cx)<range&&Math.abs(q.z-cz)<range)draw(i===0?train.nose:i===4?train.nose:train.mid,trs(q.x,q.y+.55,q.z,i===4?q.h+Math.PI:q.h,i===4?-q.p:q.p))}});
 if(P.train){const q=railAt(P.train.s);draw(carriageM,trs(q.x,q.y+.55,q.z,q.h,q.p))}
 if(P.ride)draw(carriageM,trs(0,9.85,train.z,0));
 if(P.fly){const q=flyState(P.fly);draw(jetCabin,trs(q.x,q.y+2.6,q.z,q.h,q.p))}
 if(Math.abs(cz-285)<330&&cx<20){const q=aiJet();draw(airlinerM,trs(q.x,q.y,q.z,q.h,q.p))}
 if(cx<-100&&Math.abs(cz-240)<250){for(const[x,z,h]of[[-320,236,0],[-362,236,0],[-404,236,0]])draw(airlinerM,trs(x,0,z,h))}
 if(crash&&Math.abs(cz-CZ)<300&&Math.abs(cx-CX)<250)crashDraw()}
/* ---- synthesised sound ---- */
const snd=(()=>{let ac=null,out,noise,beds={},on=true,last={};
 const src=(type,f,q,g)=>{const s=ac.createBufferSource();s.buffer=noise;s.loop=true;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const gn=ac.createGain();gn.gain.value=g;s.connect(fl).connect(gn).connect(out);s.start();return{g:gn,f:fl}};
 const tone=(f,d,v,type='sine',when=0,f2)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+when;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.linearRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)};
 const burst=(f,d,v)=>{const s=ac.createBufferSource();s.buffer=noise;const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.value=f;const g=ac.createGain(),t=ac.currentTime;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d)};
 const every=(k,ms)=>{const n=performance.now();if(n-(last[k]||0)<ms)return false;last[k]=n;return true};
 return{
  start(){if(ac)return ac.resume();try{ac=new AudioContext();out=ac.createGain();out.gain.value=1;out.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   beds.city=src('lowpass',260,.5,.12);beds.rain=src('highpass',1800,.5,0);beds.crowd=src('bandpass',520,3,0);beds.train=src('lowpass',140,1,0);beds.engine=src('bandpass',90,4,0)}catch(e){ac=null}},
  toggle(){on=!on;if(out)out.gain.value=on?1:0;return on},
  shot(i){if(ac&&on){burst(i>1&&i<5?900:2500,i>1&&i<5?.5:.14,.8);tone(140,.12,.3,'square',0,50)}},
  boom(){if(ac&&on){burst(400,2.2,1.4);tone(60,1.5,.8,'sine',0,25)}},
  siren(){if(ac&&every('s',1100)){tone(600,.55,.14,'sawtooth',0,900);tone(900,.55,.14,'sawtooth',.55,600)}},
  tick(){if(!ac||!on)return;const night=clock>1350||clock<300,inside=!!room;let talk=0,fight=false;for(const g of groups)if(Math.hypot(g.x-P.x,g.z-P.z)<14){talk++;if(g.type==='fight')fight=true}
   const set=(b,v)=>b.g.gain.setTargetAtTime(v,ac.currentTime,.3);set(beds.city,inside?.05:night?.09:.32);set(beds.rain,rain*(inside?.03:.14));
   set(beds.crowd,Math.min(.22,(talk*.05+(room&&intPeople.length?.04:0))*(.5+Math.random())));beds.crowd.f.frequency.setTargetAtTime(350+Math.random()*600,ac.currentTime,.08);
   let td=Math.abs(P.z-train.z)+Math.abs(P.x)*2;for(const t of trains){const q=railAt(t.s);if(t.v>1)td=Math.min(td,Math.hypot(q.x-P.x,q.z-P.z))}set(beds.train,P.train||P.ride?.35:Math.max(0,.3-td/400));
   const v=P.veh?Math.abs(P.veh.v):0;set(beds.engine,P.veh?.12+v*.004:P.fly?.5:0);beds.engine.f.frequency.setTargetAtTime(P.fly?220:70+v*5,ac.currentTime,.1);
   /* Ambient one-shot chimes removed: no random "টং টং" tones.
      Keep low city, crowd, rain, train and vehicle ambience only. */
   if(fight&&every('f',800))burst(600,.09,.12);}}})();
function life3(dt){
 /* Three authored incident zones; each can occur only once. Never bind this to a fire/action button. */
 if(started&&!crash&&!room&&!P.veh&&!P.train&&!P.fly){
   const site=crashSites.find(q=>!q.used&&Math.hypot(P.x-q.x,P.z-q.z)<18);
   if(site)startCrash(site);
 }
 cool-=dt;trainLife(dt);shopLife(dt);crashLife(dt);for(const q of boarding)q.u=(q.u+dt/55)%1;
 if(P.fly){P.fly.t+=dt;const q=flyState(P.fly);P.x=q.x;P.z=q.z;P.y=q.y+2.6;if(P.fly.t>46){const back=P.fly.back;P.fly=null;goTo(back?-134:-144,back?196:660);say(T(back?'ঢাকায় অবতরণ করেছেন':'চট্টগ্রামে অবতরণ করেছেন',back?'Landed in Dhaka':'Landed in Chattogram'))}}
 if(P.train){const q=railAt(P.train.s);P.x=q.x;P.z=q.z;P.y=q.y+.55}
 snd.tick()}
addEventListener('keydown',e=>{if(e.code==='KeyB'&&!e.repeat)bag()});
tap('bW',bag);$('bS').onclick=()=>say(snd.toggle()?T('শব্দ চালু','Sound on'):T('শব্দ বন্ধ','Sound off'));
for(const ev of['pointerup','pointercancel','pointerleave'])$('bG').addEventListener(ev,()=>held.fire=0);

/* ---------- update ---------- */
function update(dt){
 life(dt);life3(dt);
 time+=dt;clock=(clock+dt)%1440;/* 1 real second = 1 game minute, a full day is 24 minutes */
 rain=clamp(rain+(rainOn?dt:-dt)*.4,0,1);flash=Math.max(0,flash-dt*3);if(rain>.8&&Math.random()<dt*.08)flash=.7;
 const ix=clamp(joy.x+(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),-1,1),iy=clamp(-joy.y+(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),-1,1);
 const up=held.up||keys.Space,down=held.down||keys.KeyQ,v=P.veh;
 if(P.fly){}
 else if(P.train){P.trainOff=clamp((P.trainOff||0)+iy*3.2*dt,-6.5,6.5);P.ph+=dt*Math.abs(iy)*4.5;P.amp=lerp(P.amp,Math.abs(iy)>.1?1:0,Math.min(1,dt*10))}
 else if(P.ride){P.x=0;P.z=train.z;P.y=9.6}
 else if(v&&P.pass)autodrive(dt,v);
 else if(v&&v.type==='plane')flyPlane(dt,v,ix,iy,up,down);
 else if(v){const k=KIND[v.type];
  if(v.type==='heli'){const lift=(up||held.jb?1:0)-(down?1:0);v.y=clamp(v.y+lift*9*dt,0,90);const air=v.y>.4;
   v.v+=((air?iy*k.max:0)-v.v)*Math.min(1,dt*1.2);if(air)v.h-=ix*k.turn*dt;
   const nx=v.x+Math.sin(v.h)*v.v*dt,nz=v.z+Math.cos(v.h)*v.v*dt;
   const s=hit(nx,nz,2,v.y)||hit((v.x+nx)/2,(v.z+nz)/2,2,v.y);if(!s){v.x=clamp(nx,-540,200);v.z=clamp(nz,-950,750)}else v.v=0;
   if(Math.abs(v.x)<6&&v.y>7.5&&v.y<15){v.y=v.y<10?7.5:15}
   v.rot+=dt*(air||lift>0?28:6)}
  else{const brake=held.jb||keys.Space;const thr=clamp(iy+(held.gas?1:0)-(held.rev?1:0),-1,1),st=clamp(ix+(held.sr?1:0)-(held.sl?1:0),-1,1);
   v.v+=thr*k.acc*(thr*v.v<0?2.2:1)*dt;v.v*=1-dt*(brake?3:thr?.12:.7);const top=v.top||k.max;v.v=clamp(v.v,-top*.3,top);
   const nh=v.h-st*k.turn*dt*clamp(v.v/7,-1,1);
   const nx=v.x+Math.sin(nh)*v.v*dt,nz=v.z+Math.cos(nh)*v.v*dt,r=Math.min(k.r,1.3),half=k.len/2-r*.6;
   const pts=[0,1,-1].map(a=>[nx+Math.sin(nh)*half*a,nz+Math.cos(nh)*half*a]);
   let bad;if(v.type==='boat')bad=pts.some(([x,z])=>!(x>LAKE.x0+1.5&&x<LAKE.x1-1.5&&z>LAKE.z0+2&&z<LAKE.z1-2)||(x<72&&Math.abs(z)<4));
   else if(v.type==='canoe')bad=pts.some(([x,z])=>!WATER.some(w=>x>w[0]+1&&x<w[1]-1&&z>w[2]+1&&z<w[3]-1));
   else bad=pts.concat([[(v.x+nx)/2,(v.z+nz)/2]]).some(([x,z])=>hit(x,z,r*.8,v.y)||inLake(x,z,v.y)||z<-950||z>750)||[...traffic,...parked].some(o=>o!==v&&o.type!=='boat'&&Math.abs(o.y-v.y)<2&&Math.hypot(o.x-nx,o.z-nz)<(k.r+KIND[o.type].r)*.75&&Math.hypot(o.x-nx,o.z-nz)<Math.hypot(o.x-v.x,o.z-v.z));
   if(bad)v.v*=-.25;else{v.x=nx;v.z=nz;v.h=nh}
   if(!['boat','canoe'].includes(v.type)){v.y=floorAt(v.x,v.z,v.y);const L=KIND[v.type].len*.4,f=floorAt(v.x+Math.sin(v.h)*L,v.z+Math.cos(v.h)*L,v.y),bk=floorAt(v.x-Math.sin(v.h)*L,v.z-Math.cos(v.h)*L,v.y);v.pitch=-Math.atan2(f-bk,L*2)}
   if(v.type==='boat')v.y=-.45+Math.sin(time*2)*.04;if(v.type==='canoe')v.y=-.1+Math.sin(time*2)*.04}
  P.x=v.x;P.z=v.z;P.y=v.y;P.h=v.h}
 else{const l=Math.min(1,Math.hypot(ix,iy));let sp=0;
  if(l>.1&&!P.sit){const a=camY-Math.atan2(ix,iy);P.h=a;sp=(held.sprintMode||keys.ShiftLeft||keys.ShiftRight)?6.2:2.4;
   const nx=P.x+Math.sin(a)*sp*dt,nz=P.z+Math.cos(a)*sp*dt;
   if(!hit(nx,P.z,.35,P.y)&&true)P.x=room?nx:clamp(nx,-540,150);if(!hit(P.x,nz,.35,P.y)&&true)P.z=clamp(nz,-950,750)}
  P.ph+=dt*sp*1.8;P.amp=lerp(P.amp,sp?Math.min(1,sp/4):0,Math.min(1,dt*10));
  const gy=floorAt(P.x,P.z,P.y),grounded=P.vy<=0&&P.y-gy<.6;if(grounded){P.y=gy;P.vy=0}else{P.vy-=18*dt;P.y+=P.vy*dt;const g2=floorAt(P.x,P.z,Math.max(P.y,gy));if(P.y<g2){P.y=g2;P.vy=0}}}
 /* metro */
 if(train.wait>0)train.wait-=dt;else{const before=(STATION-train.z)*train.dir;const target=before>0?Math.max(4,Math.min(22,before*.5)):22;train.v+=clamp(target-train.v,-9*dt,4*dt);
  const nz=train.z+train.dir*train.v*dt;if(before>0&&(STATION-nz)*train.dir<=0){train.z=STATION;train.v=0;train.wait=9}else train.z=nz;
  if(Math.abs(train.z)>360&&Math.sign(train.z)===train.dir){train.dir*=-1;train.v=0}}
 /* traffic keeps left, queues, stops at the signal and for the player */
 const jam=(clock>480&&clock<600)||(clock>1020&&clock<1170),red=(time%30)>20;
 for(const o of traffic){const k=KIND[o.type];let want=o.cruise*(jam?.3+.2*Math.sin(time*.7+o.lane):1),gap=1e9;
  const check=(x,z,half,lim=2.6)=>{if(Math.abs(x-o.x)<lim){const d=(z-o.z)*o.d;if(d>0)gap=Math.min(gap,d-half-k.len/2)}};
  for(const q of traffic)if(q!==o&&q.lane===o.lane){check(q.x,q.z,KIND[q.type].len/2)}
  for(const q of parked)if(q.y<1&&q.type!=='boat')check(q.x,q.z,KIND[q.type].len/2,2.1);
  if(!P.veh&&!P.ride)check(P.x,P.z,1);
  if(red){const d=(-o.d*10-o.z)*o.d-k.len/2;if(d>-.5)gap=Math.min(gap,d+2)}
  want=Math.min(want,Math.max(0,(gap-2)*.9));o.v+=clamp(want-o.v,-14*dt,k.acc*.5*dt);
  o.z+=o.d*Math.max(0,o.v)*dt;if(o.z>405)o.z=-405;if(o.z<-405)o.z=405}
 for(const n of npcs){if(n.down>0){n.down-=dt;continue}n.z+=n.dir*n.sp*dt;n.ph+=dt*n.sp*3.4;if(n.z>(n.hi??400))n.dir=-1;if(n.z<(n.lo??-400))n.dir=1;if(Math.random()<dt*.02)n.dir*=-1}
 /* delivery job */
 const t=PTS[job.got?job.b:job.a];if(!P.ride&&P.y<2&&Math.hypot(P.x-t[0],P.z-t[1])<4.5){if(!job.got){job.got=true;say(T('পার্সেল পেয়েছেন','Parcel picked up'))}else{const pay=Math.round(80+Math.hypot(PTS[job.a][0]-t[0],PTS[job.a][1]-t[1])*1.5);money+=pay;save();say(T(`ডেলিভারি সম্পন্ন! +৳${pay}`,`Delivered! +৳${pay}`));newJob()}}
 /* camera swings behind a moving vehicle */
 if(v&&time-camT>1.5&&Math.abs(P.pass?P.pass.v:v.v)>1){let d=v.h-camY;d=Math.atan2(Math.sin(d),Math.cos(d));camY+=d*Math.min(1,dt*2.5)}
}

/* ---------- render ---------- */
const sfb=gl.createFramebuffer(),stex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,stex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,512,512,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
gl.bindFramebuffer(gl.FRAMEBUFFER,sfb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,stex,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
const rainM=part(g=>{for(let i=0;i<900;i++){const x=rnd(30,-30),y=rnd(24),z=rnd(30,-30);g.box(x,y,z,.012,.55,.012,0x9fb4c8,'lamp')}});
const markM=part(g=>{g.tube([0,0,0],[0,9,0],.35,.05,0xffd400,8,'lamp');g.ball(0,9.5,0,.7,.7,.7,0xffd400,8,'lamp')});
let pass=main,ID=trs(0,0,0);
function draw(meshes,M,cull){gl.uniformMatrix4fv(pass.u.M,false,M);for(const m of meshes){if(cull&&(Math.abs(m.cx-cull[0])>cull[2]||Math.abs(m.cz-cull[1])>cull[2]))continue;gl.bindTexture(gl.TEXTURE_2D,m.tex);gl.uniform1f(pass.u.kind,m.kind);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n)}}
function scene(cx,cz,range){if(room){extras(cx,cz,range);if(!P.cock)drawPerson(person(me()),P.x,P.y,P.z,P.h,P.ph,P.amp,P.sit);return}draw(world,ID,[cx,cz,range<80?110:420]);
 const near=o=>Math.abs(o.z-cz)<range&&Math.abs(o.x-cx)<range;
 for(const o of traffic.concat(parked)){if(!near(o))continue;const M=trs(o.x,o.y,o.z,o.h,o.pitch||0);if(o===P.veh&&P.cock){draw(cockpitM,mul(M,trs(0,({bus:1,heli:.5,boat:.6}[o.type]||0),0)));continue}draw(o.m,M);
  if(o.type==='heli')draw(rotorM,mul(M,trs(0,3.08,.1,o.rot)));
  if(o===P.veh){if(o.type==='bike')drawPerson(person(me()),o.x,o.y+.35,o.z,o.h,0,0,true);else if(o.type==='open')drawPerson(person(me()),o.x+Math.cos(o.h)*-.42,o.y+.28,o.z-Math.sin(o.h)*-.42,o.h,0,0,true)}
  else if(o.lane!=null&&(o.type==='bike'||o.type==='rick')&&range>40){drawPerson(looks[o.lane*2],o.x+(o.type==='rick'?Math.sin(o.h)*.25:0),o.y+(o.type==='rick'?.5:.35),o.z+(o.type==='rick'?o.d*.25:0),o.h,0,0,true)}}
 const dirty=train;for(let i=0;i<dirty.len;i++){if(P.ride&&i===2)continue;const end=i===0?1:i===dirty.len-1?-1:0,z=dirty.z+(i-(dirty.len-1)/2)*-17.2;draw(end?dirty.nose:dirty.mid,trs(0,9.85,z,end<0?Math.PI:0))}
 const pr=Math.min(range,75);for(const n of npcs)if(Math.abs(n.z-cz)<pr&&Math.abs(n.x-cx)<pr)drawPerson(n.l,n.x,Math.max(.16,floorAt(n.x,n.z,1)),n.z,n.dir>0?0:Math.PI,n.ph,.65,false,n.down>0);
 drawPerson(police.l,17,.16,7,-Math.PI/2,0,0);
 if(!P.veh&&!P.ride&&!P.train&&!P.fly&&!(P.cock&&P.veh))drawPerson(person(me()),P.x,P.y,P.z,P.h,P.ph,P.amp,P.sit);extras(cx,cz,range)}
function mix3(a,b,t){return a.map((v,i)=>lerp(v,b[i],t))}
function render(){
 const dpr=Math.min(devicePixelRatio||1,qualityScale,1.15),w=(cv.clientWidth*dpr)|0,h=(cv.clientHeight*dpr)|0;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 const a=(clock/1440)*TAU-Math.PI/2,el=Math.sin(a),day=clamp(el*2.5+.25,0,1),night=1-day,dusk=clamp(1-Math.abs(el)*3,0,1);
 let sun=[Math.cos(a)*.75,Math.max(.25,Math.abs(el)),.4];const sl=Math.hypot(...sun);sun=sun.map(v=>v/sl);
 let fogC=mix3([.05,.065,.11],[.72,.76,.8],day);fogC=mix3(fogC,[.85,.5,.32],dusk*.65);fogC=mix3(fogC,[.3*day+.04,.33*day+.05,.37*day+.07],rain*.85);
 let top=mix3([.01,.02,.06],[.3,.5,.82],day);top=mix3(top,[.28,.3,.35].map(v=>v*(day+.1)),rain);
 let sunC=mix3([.09,.12,.22],mix3([1.02,.93,.8],[1,.55,.25],dusk),day).map(v=>v*(1-rain*.75)+flash);
 const amb=mix3([.27,.31,.45],[.56,.58,.63],day).map(v=>v*(1-rain*.12)+flash);
 /* camera */
 const seated=P.train||P.fly||P.ride;
 const v=P.veh,dist=P.ride?9:v?({heli:12,bus:11,boat:12}[v.type]||6.2):2.15,tgt=[P.x,P.y+(P.ride?3:v?1.8:1.45),P.z];
 const cp=Math.cos(camP),dir=[-Math.sin(camY)*cp,Math.sin(camP),-Math.cos(camY)*cp];
 let d=dist;if(!P.ride)for(let s=.8;s<=dist;s+=.4)if(hit(tgt[0]+dir[0]*s,tgt[2]+dir[2]*s,.2,tgt[1]+dir[1]*s)){d=Math.max(1.2,s-.5);break}
 let eye=[tgt[0]+dir[0]*d,Math.max(.6,tgt[1]+dir[1]*d),tgt[2]+dir[2]*d];
 const inB=!v&&!seated&&insideB(P.x,P.z,P.y);
 if(seated){const q=P.train?railAt(P.train.s):P.fly?flyState(P.fly):{x:0,y:9.3,z:train.z,h:0},M=trs(q.x,q.y+(P.fly?2.6:.55),q.z,q.h,q.p||0),l=P.fly?[1.45,1.35,-1.2]:[.25,2.05,(P.trainOff||0)-1.8];
  eye=[0,1,2].map(i=>M[i]*l[0]+M[4+i]*l[1]+M[8+i]*l[2]+M[12+i]);for(let i=0;i<3;i++)tgt[i]=eye[i]-dir[i]*4}
 if(inB){d=Math.min(d,3.4);for(let s=.6;s<=d;s+=.25)if(hit(tgt[0]+dir[0]*s,tgt[2]+dir[2]*s,.15,tgt[1],0)){d=Math.max(.5,s-.3);break}eye=[tgt[0]+dir[0]*d,Math.min(P.y+2.9,Math.max(P.y+.8,tgt[1]+dir[1]*d)),tgt[2]+dir[2]*d]}
 if(P.cock&&v){const h=v?v.h:P.h,side=v&&P.pass?.4:-.4,back=v&&P.pass?-.7:.05,up2=v?({bus:2.35,heli:1.9,boat:2,plane:2}[v.type]||1.38):1.65,off=v?side:0,bz=v?back:.1;
  eye=[P.x+Math.cos(h)*off+Math.sin(h)*bz,P.y+up2,P.z-Math.sin(h)*off+Math.cos(h)*bz];tgt[0]=eye[0]-dir[0]*4;tgt[1]=eye[1]-dir[1]*4+.5;tgt[2]=eye[2]-dir[2]*4}
 const fov=1.05,asp=w/h,VP=mul(persp(fov,asp,.12,800),look(eye,tgt));
 const step=8,sx=Math.round((P.x+Math.sin(camY)*18)/step)*step,sz=Math.round((P.z+Math.cos(camY)*18)/step)*step;
 const SM=mul(ortho(55,1,220),look([sx+sun[0]*100,sun[1]*100,sz+sun[2]*100],[sx,0,sz]));
 gl.enable(gl.DEPTH_TEST);
 pass=depth;gl.bindFramebuffer(gl.FRAMEBUFFER,sfb);gl.viewport(0,0,512,512);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depth.p);gl.uniform1i(depth.u.tex,0);gl.uniform1f(depth.u.time,time);gl.uniformMatrix4fv(depth.u.SM,false,SM);scene(sx,sz,55);
 pass=main;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
 const f=tgt.map((t,i)=>t-eye[i]),fl=Math.hypot(...f),F=f.map(x=>x/fl),rl=Math.hypot(F[0],F[2])||1,Rt=[-F[2]/rl,0,F[0]/rl],U=[Rt[1]*F[2]-Rt[2]*F[1],Rt[2]*F[0]-Rt[0]*F[2],Rt[0]*F[1]-Rt[1]*F[0]],th=Math.tan(fov/2);
 gl.useProgram(sky.p);gl.disable(gl.DEPTH_TEST);const su=sky.u;gl.uniform3fv(su.f,F);gl.uniform3fv(su.r,Rt.map(x=>x*th*asp));gl.uniform3fv(su.u,U.map(x=>x*th));gl.uniform3fv(su.top,top);gl.uniform3fv(su.fogC,fogC);gl.uniform3fv(su.sun,sun);gl.uniform1f(su.night,night);gl.uniform1f(su.time,time);gl.uniform1f(su.cloud,.15+rain*.8);gl.uniform1f(su.flash,flash*.5);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);gl.useProgram(main.p);const u=main.u;
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,stex);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.shadow,1);gl.uniform1i(u.tex,0);
 gl.uniformMatrix4fv(u.VP,false,VP);gl.uniformMatrix4fv(u.SM,false,SM);gl.uniform3fv(u.sun,sun);gl.uniform3fv(u.sunC,sunC);gl.uniform3fv(u.amb,amb);gl.uniform3fv(u.fogC,fogC);gl.uniform3fv(u.eye,eye);
 gl.uniform1f(u.night,night);gl.uniform1f(u.time,time);gl.uniform1f(u.wet,rain);gl.uniform1f(u.fogD,.0032+rain*.004);
 const bs=ROOMS.slice().sort((a,b)=>Math.hypot((a[0]+a[3])/2-P.x,(a[2]+a[5])/2-P.z)-Math.hypot((b[0]+b[3])/2-P.x,(b[2]+b[5])/2-P.z)).slice(0,8),mn=[],mx=[];for(const b of bs){mn.push(b[0],b[1],b[2]);mx.push(b[3],b[4],b[5])}
 gl.uniform3fv(u['bmin[0]'],mn);gl.uniform3fv(u['bmax[0]'],mx);
 scene(P.x,P.z,260);
 if(started&&job&&!room&&!seated){const t=PTS[job.got?job.b:job.a];draw(markM,trs(t[0],.6+Math.sin(time*3)*.3,t[1]))}
 if(rain>.05&&!seated&&!insideB(P.x,P.z,P.y)){const off=(time*22)%24;for(const o of[0,24])draw(rainM,trs(eye[0],eye[1]-12-off+o,eye[2]))}
}
/* ---------- HUD ---------- */
const mg=$('map').getContext('2d');
function hud(){
 const hh=Math.floor(clock/60),mm=Math.floor(clock%60),area=areaName(),zone=area?area:P.x>50&&Math.abs(P.z)<170?T('হাতিরঝিল','Hatirjheel'):P.z>130?T('উত্তরা','Uttara'):P.z<-130?T('পুরান ঢাকা','Old Dhaka'):T('মিরপুর রোড','Mirpur Road');
 const t=PTS[job.got?job.b:job.a],dist=Math.round(Math.hypot(P.x-t[0],P.z-t[1]));
 $('hud').innerHTML=`<b>${zone}</b>${wanted?' · '+'★'.repeat(wanted):''} · ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} · ৳${money} · ❤️ ${playerHP}/200 HP<br>📦 ${job.got?T('পৌঁছে দিন','Deliver to'):T('তুলে নিন','Pick up at')}: ${T(t[2],t[3])} (${dist} m)${P.veh?`<br>🚘 ${T(...KIND[P.veh.type].name)} · ${Math.round(Math.abs(P.veh.v)*3.6)} km/h`:''}`;
 const n=!P.veh&&!P.ride&&nearest();
 const sp=!P.veh&&!P.ride&&!P.train&&!P.fly&&spotNear(),ts=!P.veh&&!P.ride&&!P.train&&stoppedHere();$('bE').textContent=P.train||P.fly?T('নামুন','Exit'):ts?T('ট্রেনে উঠুন','Board'):P.sit?T('উঠুন','Stand'):P.veh||P.ride?T('নামুন','Exit'):sp?T(...sp.label):atPlatform()?T('ট্রেন','Train'):n?(['car','bus','cng','rick','bike'].includes(n.type)?T('চালান','Drive'):T('উঠুন','Enter')):'E / ঢুকুন';
 const drv=P.veh&&!P.pass&&!['heli','plane'].includes(P.veh.type);$('drive').style.display=drv?'flex':'none';$('joy').style.display=drv||P.pass?'none':'';
 $('bU').textContent=drv?T('গ্যাস','Gas'):'▲';$('bD').textContent=drv?T('পিছে','Rev'):'▼';
 const foot=!P.veh&&!P.ride&&!P.train&&!P.fly&&!room;$('sprint').style.display=foot?'':'none';$('bW').style.display=foot?'':'none';if(P.train||P.fly||P.ride)$('joy').style.display='none';$('bG').style.display=$('bF').style.display=foot?'':'none';$('bP').style.display=foot&&n&&!['heli','boat','plane','canoe'].includes(n.type)||P.pass?'':'none';
 $('cross').style.display=P.gun&&foot?'block':'none';
 $('bJ').textContent=P.veh&&P.veh.type!=='plane'?(P.veh.type==='heli'?T('ওপরে','Up'):T('ব্রেক','Brake')):T('লাফ','Jump');
 const air=P.veh&&['heli','plane'].includes(P.veh.type);$('bU').style.display=$('bD').style.display=air||drv?'':'none';$('bJ').style.display=air||P.pass?'none':'';
 const g=mg,s=.55,X=x=>55-(x-P.x)*s,Y=z=>55-(z-P.z)*s;g.clearRect(0,0,110,110);g.save();g.translate(55,55);g.rotate(-camY);g.translate(-55,-55);
 fill(g,'#2d6f8a',X(LAKE.x1),Y(LAKE.z1),(LAKE.x1-LAKE.x0)*s,(LAKE.z1-LAKE.z0)*s);fill(g,'#777',X(16),-60,32*s,230);fill(g,'#777',X(-113),Y(300),14*s,560*s);fill(g,'#777',X(-90),Y(6),190*s,12*s);for(const z of CROSS)fill(g,'#777',X(58),Y(z+6),148*s,12*s);fill(g,'#2e9e6a',X(1.5),-60,3*s,230);
 for(const v of parked){g.fillStyle='#6cf';g.fillRect(X(v.x)-2,Y(v.z)-2,4,4)}g.fillStyle='#f4a';g.fillRect(X(19)-3,Y(STATION-15)-3,6,6);
 let mx=X(t[0])-55,my=Y(t[1])-55;const ml=Math.hypot(mx,my);if(ml>48){mx*=48/ml;my*=48/ml}g.fillStyle='#ffd400';g.beginPath();g.arc(55+mx,55+my,5,0,TAU);g.fill();g.restore();
 g.save();g.translate(55,55);g.rotate(camY-P.h);g.fillStyle='#fff';g.beginPath();g.moveTo(0,-7);g.lineTo(5,6);g.lineTo(-5,6);g.fill();g.restore();
}
/* ---------- graphics quality controls ---------- */
setQuality(qualityScale);
$('bQ').onclick=()=>{$('qualityPop').style.display='flex';snd.start()};
$('qualityClose').onclick=()=>{$('qualityPop').style.display='none'};
document.querySelectorAll('[data-quality]').forEach(b=>b.onclick=()=>{setQuality(Number(b.dataset.quality));say(T('গ্রাফিক্স সেটিং পরিবর্তন হয়েছে','Graphics quality updated'))});
$('qualityPop').addEventListener('pointerdown',e=>{if(e.target===$('qualityPop'))$('qualityPop').style.display='none'});

/* ---------- menu ---------- */
function lang(){document.querySelectorAll('[data-bn]').forEach(e=>e.textContent=T(e.dataset.bn,e.dataset.en));$('bL').textContent=LANG?'বাং':'EN';
 $('chars').innerHTML='';CHARS.forEach((c,i)=>{const b=document.createElement('button');b.textContent=T(...c.n);if(i===CH)b.className='sel';b.onclick=()=>{CH=i;save();lang()};$('chars').appendChild(b)})}
lang();
$('go').onclick=async()=>{snd.start();try{if(document.documentElement.requestFullscreen&&!document.fullscreenElement)await document.documentElement.requestFullscreen();if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape')}catch(e){}started=true;$('start').style.display='none';$('rot').classList.remove('on');say(T('হলুদ চিহ্নে গিয়ে পার্সেল তুলুন','Go to the yellow marker'))};
$('bL').onclick=()=>{LANG^=1;save();lang()};$('bR').onclick=()=>{rainOn=!rainOn;say(rainOn?T('বৃষ্টি শুরু','Rain on'):T('বৃষ্টি থামছে','Rain off'))};$('bT').onclick=()=>{clock=(clock+180)%1440};
$('skip').onclick=()=>$('rot').classList.remove('on');
let last=performance.now(),acc=0,renderAcc=0,frameHandle=0;
const mobileDevice=matchMedia('(pointer:coarse)').matches;
function frame(now){
 if(document.hidden){last=now;frameHandle=requestAnimationFrame(frame);return}
 const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
 if(started)update(dt);else{time+=dt;camY=Math.sin(time*.1)*.5}
 renderAcc+=dt;
 const renderStep=mobileDevice?.0333:.0167;
 if(renderAcc>=renderStep){render();renderAcc=0}
 acc+=dt;if(acc>.18){acc=0;hud()}
 frameHandle=requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{last=performance.now()});
/* ===== নিনজা সংস্করণ ===== */
let CHN=0,sword=false,NS={d:0,cut:0,sp:0,last:0,c:[0,0,0,0,0]},KO=null,hornT=0,wx=0;
const NJ=[0,1].map(f=>{const s=f?0x2a2038:0x161c2a,ar=f?0x4a3566:0x2c3850,ac=f?0xd92d6a:0x1597c9,gl=f?0xff5c9d:0x3fe0ff,lt=0x2b2019,sk=f?0xd6a17d:0xb9825c,p=fn=>part(fn);return{f,
torso:p(g=>{g.tube([0,.93,0],[0,1.14,0],f?.12:.145,f?.11:.14,s,16);g.tube([0,1.14,0],[0,1.42,0],f?.11:.14,f?.17:.2,s,16);g.ball(0,1.42,0,f?.17:.2,.08,.12,s,16);g.tube([0,.98,0],[0,1.05,0],.155,.155,lt,16);g.ball(0,.95,0,f?.15:.14,.09,.11,s,14);for(const k of[-1,1]){g.tube([k*.14,1.45,.09],[-k*.08,1.07,.135],.016,.016,lt,8);g.ball(k*.07,1.36,.12,.07,.045,.03,ar,12);if(f)g.ball(k*.062,1.29,.085,.065,.062,.055,s,12)}
 g.ball(0,1.25,-.18,.13,.17,.075,lt,16);g.ball(0,1.19,-.23,.09,.085,.045,ar,12);g.tube([-.14,1.06,-.2],[.14,1.06,-.2],.045,.045,ac,12);g.tube([-.3,1.56,-.27],[.2,.86,-.27],.024,.019,0x0c0c10,10);if(f)g.tube([0,1.02,0],[0,.76,0],.14,.22,ar,24)}),
head:p(g=>{g.tube([0,-.16,0],[0,-.05,0],.055,.055,s,10);g.ball(0,0,0,.092,.118,.1,sk,20);g.ball(0,.03,-.014,.112,.12,.114,s,24);g.ball(0,-.052,.018,.1,.072,.098,s,20);for(const k of[-1,1]){g.ball(k*.033,.006,.096,.015,.008,.007,0xf0ece6,10);g.ball(k*.033,.006,.103,.0055,.0055,.003,f?0x6a2f86:0x17708f,8);g.tube([k*.012,.026,.108],[k*.058,.032,.096],.004,.003,0x120a08,6)}g.tube([-.09,.058,.07],[0,.066,.118],.012,.012,ac,8);g.tube([0,.066,.118],[.09,.058,.07],.012,.012,ac,8);g.box(0,.064,.128,.055,.022,.008,0xdfe6ee,'flat');g.tube([0,-.11,0],[0,-.14,0],.095,.11,ac,20);if(f)g.tube([0,.08,-.1],[.03,-.3,-.17],.042,.012,0x1c0f18,10)}),
ua:p(g=>{g.ball(0,0,0,.08,.065,.08,ar,14);g.tube([0,0,0],[0,-.29,0],.056,.043,s,12)}),
fa:p(g=>{g.ball(0,0,0,.045,.045,.045,s,10);g.tube([0,0,0],[0,-.27,0],.046,.029,s,12);g.tube([0,-.1,0],[0,-.23,0],.048,.035,lt,12);g.ball(0,-.3,0,.028,.045,.035,lt,10)}),
th:p(g=>{g.tube([0,0,0],[0,-.44,0],.088,.055,s,14);g.box(0,-.18,.0,.19,.1,.05,lt,'flat')}),
sh:p(g=>{g.ball(0,0,0,.056,.056,.056,s,10);g.tube([0,0,0],[0,-.42,0],.056,.038,s,14);g.ball(0,-.02,.042,.04,.055,.025,ar,10);for(let i=0;i<4;i++)g.tube([0,-.22-i*.045,0],[0,-.245-i*.045,0],.055-i*.003,.053-i*.003,i%2?lt:ac,14);g.ball(0,-.46,.045,.055,.045,.12,lt,12);g.box(0,-.497,.045,.095,.018,.22,0x0b0b0d,'flat')}),
strip:p(g=>g.box(0,-.055,0,.065,.118,.008,ac,'flat')),
hilt:p(g=>{g.tube([-.39,1.66,-.27],[-.29,1.55,-.27],.018,.018,lt,8);g.ball(-.39,1.66,-.27,.024,.024,.024,0xdfe6ee,8)}),
sw:p(g=>{g.tube([0,.1,0],[0,-.1,0],.018,.018,lt,10);g.box(0,-.11,0,.075,.014,.075,0xdfe6ee,'flat');g.box(0,-.48,0,.01,.72,.034,0xe8eef5,'flat');g.box(0,-.48,.019,.012,.7,.004,gl,'flat')})}});
const _person=person,_dp=drawPerson;person=o=>o.ninja!==undefined?NJ[o.ninja]:_person(o);
const mx=(a,b,t)=>a+(b-a)*t,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const inW=(x,z)=>WATER.some(w=>x>w[0]&&x<w[1]&&z>w[2]&&z<w[3])||inLake(x,z,0);
drawPerson=function(n,x,y,z,h,ph,amp,sit,down){if(!n.sw)return _dp.apply(null,arguments);
 const now=time,dt=clamp(now-NS.last,0,.05);NS.last=now;const swim=!room&&!sit&&!down&&y<.6&&inW(x,z),mv=clamp(amp*1.6,0,1);NS.sp+=((mv>.1&&held.sprintMode?1:0)-NS.sp)*Math.min(1,dt*6);const rn=NS.sp;
 NS.d=clamp(NS.d+(sword?dt:-dt)*1.5,0,1);NS.cut=Math.max(0,NS.cut-dt*2);const d=NS.d,c=1-NS.cut,A=mx(.45,.9,rn)*mv,lean=swim||down?0:rn*.24;
 let R=trs(x,y+(sit?-.42:Math.abs(Math.cos(ph))*mx(.025,.065,rn)*mv),z,h,0,0,n.f?1:1.05);
 if(down)R=trs(x,y+.16,z,h,-1.57);if(swim)R=mul(trs(x,y-.05+Math.sin(time*3)*.03,z,h,0),mul(trs(0,0,0,0,1.35),trs(0,-1.05,0,0,0)));
 const at=(M,m,ox,oy,oz,rx=0,rz=0)=>{const K=mul(M,trs(ox,oy,oz,0,rx,rz));draw(m,K);return K};
 const C=mul(R,mul(trs(0,.96,0,0,lean),trs(0,-.96,0)));draw(n.torso,C);if(d<.45)draw(n.hilt,C);at(C,n.head,0,1.66,0,-lean*.7);
 for(const[i,ox]of[[0,-.04],[1,.04],[2,.0]]){let K=mul(C,trs(ox,i<2?1.53:1.01,i<2?-.11:-.13,0,0));for(let j=0;j<(i<2?5:3);j++){const a=j?Math.sin(time*(3+mv*9)-j)*(.05+mv*.12+rn*.15):.15+mv*.4+rn*.8;K=mul(K,trs(0,j?-.11:0,0,0,a));draw(n.strip,K)}}
 for(const s of[-1,1]){const q=ph+(s>0?Math.PI:0),sw=sit?-1.45:swim?Math.sin(time*7+s*1.6)*.35:Math.sin(q)*A,kn=sit?1.45:swim||down?.1:Math.max(0,-Math.cos(q))*mx(.95,1.8,rn)*mv+.05;const T=at(R,n.th,s*.09,.94,0,sw);at(T,n.sh,0,-.44,0,kn)}
 for(const s of[-1,1]){const q=ph+(s<0?Math.PI:0);let ax=sit?-.9:Math.sin(q)*A*.85,el=sit?-.3:mx(-.15,-1.5,rn),az=s*.12,blade=null;
  if(swim){ax=-((time*4+(s>0?Math.PI:0))%TAU);el=-.3}
  if(s<0&&d>0){const re=sm(d/.45),out=sm((d-.45)/.55);let rx=mx(mx(-.25,.05,mv),.8,rn),e=mx(-.35,-.15,rn),rz=-.18,f=mx(mx(-.8,.55,mv),1.3,rn);
   if(NS.cut){const w=sm(c/.35),hh=sm((c-.38)/.16),bk=sm((c-.72)/.28),go=(a,u,dn)=>mx(mx(mx(a,u,w),dn,hh),a,bk);rx=go(rx,-2.35,-.75);e=go(e,-1.15,-.2);rz=go(rz,.25,.55);f=go(f,-3.9,-.85)}
   ax=mx(ax,mx(-2.75,rx,out),re);az=mx(az,mx(0,rz,out),re);el=mx(el,mx(-2.2,e,out),re);blade=mx(2.7,f,out)-ax-el-lean}
  if(s>0&&NS.cut&&d>=1){const t=sm(c/.2)*(1-sm((c-.82)/.18)),w=sm(c/.35),hh=sm((c-.38)/.16);ax=mx(ax,mx(mx(-1,-2.35,w),-.75,hh),t);el=mx(el,mx(-.9,-.6,hh),t);az=mx(az,-.55,t)}
  const U=at(C,n.ua,s*(n.f?.19:.22),1.43,0,ax,az),F=at(U,n.fa,0,-.29,0,el);if(blade!==null&&d>.45)at(F,n.sw,0,-.3,0,blade)}};
/* new world pieces */
const nsol=[],_hit=hit;hit=function(x,z,r,y=0,ht=1.7){if(x<1500)for(const q of nsol)if(y<6&&x>q[0]-r&&x<q[1]+r&&z>q[2]-r&&z<q[3]+r)return{h:6,y0:0,x0:q[0],x1:q[1],z0:q[2],z1:q[3]};return _hit(x,z,r,y,ht)};
function freeSpot(cx,cz){for(let r=0;r<200;r+=8)for(let a=0;a<TAU;a+=.4){const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;let ok=x>-285&&x<-30&&Math.abs(x+120)>22;for(let i=-13;ok&&i<=13;i+=3)for(let j=-13;j<=13;j+=3)if(_hit(x+i,z+j,1.5,0,1.7)||inW(x+i,z+j)){ok=false;break}if(ok)return[x,z]}return[cx,cz]}
const HS=freeSpot(-180,-60),[hx,hz]=HS;nsol.push([hx-12,hx-11,hz-9,hz+9],[hx-12,hx+10,hz-10,hz-9],[hx-12,hx+10,hz+9,hz+10]);
const MS=freeSpot(-190,90),[mxq,mz]=MS;nsol.push([mxq-9,mxq+3,mz-10,mz+10]);
const hosp=part(g=>{g.box(hx,.08,hz,24,.1,20,0xe8ecef,'flat');g.box(hx-11.5,3,hz,1,6,19,0xf7f7f4,'flat');for(const k of[-1,1])g.box(hx-1,3,hz+k*9.5,22,6,.6,0xf7f7f4,'flat');g.box(hx-1,6.2,hz,23,.4,20,0x2f7f86,'flat');g.box(hx-1,9,hz,22,5,19,0xf7f7f4,'flat');for(let k=-8;k<9;k+=4)for(let q=8;q<11;q+=2)g.box(hx+10.05,q+.4,hz+k,.1,1.2,2,0x3b6fa0,'flat');g.box(hx+10.1,7.2,hz,.2,3,1,0xd21f2b,'flat');g.box(hx+10.1,7.2,hz,.2,1,3,0xd21f2b,'flat');for(const k of[-6,-2,2,6]){g.box(hx-8,.55,hz+k,3,.3,1.6,0xdbe8f5,'flat');g.box(hx-9.2,.8,hz+k,.5,.2,1,0xffffff,'flat')}});
const mosq=part(g=>{g.box(mxq,.1,mz,26,.15,26,0xf1efe8,'flat');g.box(mxq-3,3,mz,12,6,20,0xf6f6f2,'flat');for(let k=-8;k<=8;k+=4){g.box(mxq+3.05,1.8,mz+k,.1,3.4,2.2,0x4a2b1c,'flat');g.ball(mxq+3.05,3.5,mz+k,.1,1.1,1.1,0x4a2b1c,14)}for(const[k,r]of[[-6,2.4],[0,3.4],[6,2.4]]){g.ball(mxq-3,6,mz+k,r,r*1.1,r,0xf8f8f4,20);g.tube([mxq-3,6+r,mz+k],[mxq-3,7.6+r,mz+k],.15,.03,0xd4a73a,8)}for(const k of[-10,10]){g.tube([mxq+3,0,mz+k],[mxq+3,10,mz+k],.7,.55,0xf6f6f2,14);g.ball(mxq+3,10.4,mz+k,.85,1,.85,0x2f8a5b,14)}});
const bird=part(g=>{g.ball(0,0,0,.09,.08,.16,0x8d96a3,8);g.ball(0,.08,.14,.05,.05,.05,0x6f7886,8)}),wing=part(g=>g.box(.14,0,0,.24,.012,.12,0xaab2bd,'flat'));
const amb=part(g=>{g.box(0,.55,0,2.1,.3,4.6,0xffffff,'flat');g.box(-1,1.25,-.6,.1,1.1,3.2,0xffffff,'flat');g.box(0,2.15,-.6,2.1,.12,3.2,0xffffff,'flat');g.box(0,1.35,1.75,2.1,1.5,1.1,0xffffff,'flat');g.box(0,1.65,2.31,1.9,.6,.06,0x1b2b3a,'flat');g.box(-1.07,1.3,-.6,.04,.25,3,0xd21f2b,'flat');g.box(0,2.3,1.6,.9,.2,.3,0xd21f2b,'flat');for(const a of[-1,1])for(const b of[-1.5,1.6])g.ball(a*1,.36,b,.18,.36,.36,0x111111,14)});
const ship=part(g=>{g.box(0,.8,0,7,1.8,26,0x7a1f1f,'flat');g.tube([0,.8,13],[0,.8,18],3.4,.2,0x7a1f1f,12);g.box(0,2.6,-2,6,1.8,18,0xf4f4f0,'flat');g.box(0,4.3,-4,5,1.6,11,0xf4f4f0,'flat');g.tube([0,5,-7],[0,8,-7],.8,.7,0xc41e2a,12);for(let k=-9;k<6;k+=2)for(const a of[-1,1])g.box(a*3.02,2.8,k,.05,.7,1,0x1b2b3a,'flat')});
const pane=part(g=>g.box(0,1.3,0,.06,2.6,1.1,0x9fd4e8,'flat'));
const nurse=_person({skin:0xa66d48,shirt:0xf5f7f8,pant:0x2f7f86,hair:0x15100d}),pat=_person({skin:0xb57a55,shirt:0x9fc3d8,pant:0x6b7480,hair:0x15100d});
const gunSpot=spots.find(q=>q.label&&q.label[1]==='Gun shop');let door=0;
const bigW=WATER.slice().sort((a,b)=>(b[1]-b[0])*(b[3]-b[2])-(a[1]-a[0])*(a[3]-a[2])).slice(0,2);
function extra(){draw(hosp,ID);draw(mosq,ID);for(const k of[-6,2,6])_dp(pat,hx-8,.75,hz+k,1.57,0,0,false,true);_dp(nurse,hx-5,.1,hz-4,1.2,0,0);
 for(let i=0;i<14;i++){const fly=Math.hypot(P.x-mxq-8,P.z-mz)<8,a=i*2.4+time*(fly?1.2:.1),r=3+i%5,bx=mxq+8+Math.cos(a)*r,bz=mz+Math.sin(a)*r,by=fly?2+Math.sin(time*2+i):.28,B=trs(bx,by,bz,-a);draw(bird,B);for(const s of[0,Math.PI]){draw(wing,mul(B,mul(trs(0,0,0,s),trs(0,0,0,0,0,fly?Math.sin(time*18+i)*.9:-1.1))))}}
 bigW.forEach((w,i)=>{const lx=w[1]-w[0]>w[3]-w[2],L=lx?w[1]-w[0]:w[3]-w[2],t=((time*5+i*L/2)%L)-L/2,cx=(w[0]+w[1])/2,cz=(w[2]+w[3])/2;draw(ship,trs(lx?cx+t:cx,0,lx?cz:cz+t,lx?1.57:0))});
 if(gunSpot){door=clamp(door+(Math.hypot(P.x-gunSpot.x,P.z-gunSpot.z)<3.5?.04:-.04),0,1);for(const s of[-1,1])draw(pane,trs(gunSpot.x-.6,0,gunSpot.z+s*(.55+door*.9),0))}
 if(KO){const a=KO.a;draw(amb,trs(a.x,0,a.z,a.h));if(KO.s>0){const fx=Math.sin(a.h),fz=Math.cos(a.h);_dp(nurse,a.x+fz*.55-fx*.6,.45,a.z-fx*.55-fz*.6,a.h-1.57,0,0,true)}}}
const _sc=scene;scene=function(cx,cz,range){_sc(cx,cz,range);if(!room)extra()};
/* sound */
let hac=null;function horn(){try{hac=hac||new AudioContext();for(const w of[0,.22]){const o=hac.createOscillator(),g=hac.createGain(),t=hac.currentTime+w;o.type='square';o.frequency.value=420;g.gain.value=.18;o.connect(g).connect(hac.destination);o.start(t);o.stop(t+.14)}}catch(e){}}
/* cars are solid; horn, knock down, ambulance, random weather */
const go=(a,x,z,dt)=>{const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz),m=Math.min(d,28*dt);if(d>.01){a.x+=dx/d*m;a.z+=dz/d*m;a.h=Math.atan2(dx,dz)}return d<1};
const _up=update;update=function(dt){if(KO){joy.x=joy.y=0}const was={x:P.x,z:P.z};_up(dt);hornT-=dt;
 const h3=Math.floor(clock/180);if(h3!==wx){wx=h3;rainOn=Math.random()<.18}
 if(KO){const a=KO.a;KO.t+=dt;P.amp=0;if(KO.s===0){P.x=KO.x;P.z=KO.z;if(go(a,KO.x+2,KO.z,dt)&&KO.t>3){KO.s=1;say('অ্যাম্বুলেন্সে তোলা হচ্ছে')}}
  else if(KO.s===1){const done=go(a,hx+14,hz,dt);P.x=a.x-Math.sin(a.h)*.6;P.z=a.z-Math.cos(a.h)*.6;P.y=.5;P.h=a.h;if(done){KO.s=2;KO.t=0;say('হাসপাতালে চিকিৎসা চলছে…')}}
  else{P.x=hx-8;P.z=hz-2;P.y=.75;P.h=1.57;if(KO.t>8){KO=null;P.x=hx+4;P.z=hz;P.y=0;say('আপনি সুস্থ হয়ে গেছেন')}}return}
 if(!started||room||P.veh||P.ride||P.train||P.fly||P.sit||P.y>1.5)return;
 for(const o of traffic.concat(parked)){const k=KIND[o.type],dx=P.x-o.x,dz=P.z-o.z;if(dx*dx+dz*dz>400||!k)continue;const fx=Math.sin(o.h),fz=Math.cos(o.h),al=dx*fx+dz*fz,sd=dx*fz-dz*fx,hl=k.len/2+.35,hw=(o.type==='bus'?1.6:['bike','rick'].includes(o.type)?.7:1.25);const sp=Math.abs(o.v||0);
  if(Math.abs(sd)<hw&&al>hl&&al<hl+7&&traffic.includes(o)&&hornT<=0){horn();hornT=1.5}
  if(Math.abs(al)<hl&&Math.abs(sd)<hw){if(sp>3){KO={s:0,t:0,x:P.x,z:P.z,a:{x:hx+14,z:hz,h:0}};o.v=0;sword=false;horn();say('ধাক্কা লেগেছে! অ্যাম্বুলেন্স আসছে');return}
   if(hw-Math.abs(sd)<hl-Math.abs(al)){const s=(sd<0?-hw:hw)-sd;P.x+=fz*s;P.z-=fx*s}else{const s=(al<0?-hl:hl)-al;P.x+=fx*s;P.z+=fz*s}}}};
const _down=()=>!!KO,_dpp=drawPerson;drawPerson=function(n,x,y,z,h,ph,amp,sit,down,act){return _dpp(n,x,y,z,h,ph,amp,sit,down||(n.sw&&_down()),act)};
/* start choice, sword and fight buttons */
const mkb=(id,t,fn,css)=>{const b=document.createElement('button');b.id=id;b.textContent=t;b.style.cssText=css||'';if(fn)b.addEventListener('pointerdown',e=>{e.preventDefault();fn()});document.body.appendChild(b);return b};
const sel=document.createElement('div');['🥷 ছেলে নিনজা','🥷 মেয়ে নিনজা'].forEach((t,i)=>{const b=document.createElement('button');b.textContent=t;b.style.margin='6px';b.onclick=()=>{CHN=i;[...sel.children].forEach((q,j)=>q.style.background=i===j?'#0a7d4b':'')};sel.appendChild(b)});$('go').before(sel);sel.children[0].onclick();
const bf=mkb('bFi','💥 ফাইট',()=>{if(NS.d>=1&&!NS.cut)NS.cut=1},'position:fixed;right:14px;bottom:200px;z-index:6;display:none;padding:14px');
mkb('bSw','⚔️ তলোয়ার',()=>{sword=!sword;bf.style.display=sword?'block':'none'},'position:fixed;right:14px;bottom:145px;z-index:6;padding:12px');
/* map: tap the round map; top map button removed */
$('bM').style.display='none';$('map').style.pointerEvents='auto';$('map').addEventListener('click',()=>{if(!editing)openMap()});
$('big').width=1800;$('big').height=1120;$('big').style.cssText+=';width:1500px;max-width:none;height:auto';$('mapPop').style.overflow='auto';
/* movable buttons */
let editing=false,dr=null;const IDS=['sprint','bE','bJ','bU','bD','bW','bG','bF','bV','bP','bSw','bFi','joy','map'];
const place=(e,x,y)=>{e.style.position='fixed';e.style.left=x*100+'vw';e.style.top=y*100+'vh';e.style.right=e.style.bottom='auto';e.style.margin=0};
let lay={};try{lay=JSON.parse(localStorage.getItem('dhakaLayout'))||{}}catch(e){}for(const i in lay)if($(i))place($(i),...lay[i]);
const save2=mkb('bSave','✅ সেভ করুন',()=>{editing=false;save2.style.display='none';try{localStorage.setItem('dhakaLayout',JSON.stringify(lay))}catch(e){}say('বাটনের জায়গা সেভ হয়েছে')},'position:fixed;left:50%;top:60px;z-index:99;display:none;padding:12px');
const cz=document.createElement('button');cz.textContent='🛠 কাস্টমাইজ';cz.onclick=()=>{editing=true;$('qualityPop').style.display='none';save2.style.display='block';say('বাটন টেনে সরান, তারপর সেভ চাপুন')};$('qualityPop').appendChild(cz);
for(const t of['pointerdown','pointermove','pointerup'])addEventListener(t,e=>{if(!editing||e.target===save2)return;e.stopImmediatePropagation();e.preventDefault();if(t==='pointerdown')dr=IDS.map($).find(q=>q&&q.contains(e.target));else if(t==='pointerup')dr=null;else if(dr){const x=clamp((e.clientX-dr.offsetWidth/2)/innerWidth,0,.92),y=clamp((e.clientY-dr.offsetHeight/2)/innerHeight,0,.9);place(dr,x,y);lay[dr.id]=[x,y]}},true);
PLACES.push(['বড় হাসপাতাল',hx+15,hz],['নতুন মসজিদ',mxq+10,mz]);
/* ===== যোগ করা গেমপ্লে (গ্রাফিক্স অপরিবর্তিত) ===== */
let crimeAt=null,fare=null,shoes=false,casting=false,lastAz=-1,shotAt=0;
inv.ammo=inv.ammo||0;inv.fish=inv.fish||0;inv.bait=inv.bait||0;
const hospPlace=()=>PLACES.find(p=>p[0]==='বড় হাসপাতাল');
function tone(f,d,type='sine',vol=.08){try{tone.a=tone.a||new AudioContext();const a=tone.a,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+d)}catch(e){}}
function shotSound(){tone(110,.15,'square',.15)}
const bar=document.createElement('div');bar.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(56px + env(safe-area-inset-top,0px));z-index:6;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:80vw';document.body.appendChild(bar);
const stat=document.createElement('div');stat.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(6px + env(safe-area-inset-top,0px));z-index:6;color:#fff;background:#0008;padding:4px 10px;border-radius:10px;font:600 13px sans-serif;pointer-events:none;white-space:nowrap';document.body.appendChild(stat);
let sig='';function buttons(list){const s=list.map(a=>a[0]).join();if(s===sig)return;sig=s;bar.innerHTML='';for(const[t,f]of list){const b=document.createElement('button');b.textContent=t;b.style.cssText='width:auto;height:auto;padding:10px 14px;border-radius:12px;font-size:14px';b.onclick=()=>{f();sig='x'};bar.appendChild(b)}}
const nearWater=()=>WATER.some(w=>P.x>w[0]-4&&P.x<w[1]+4&&P.z>w[2]-4&&P.z<w[3]+4);
const dist=(x,z)=>Math.hypot(P.x-x,P.z-z);
function takeFare(){const c=PLACES.filter(p=>dist(p[1],p[2])>60),p=c[Math.random()*c.length|0];fare={n:p[0],x:p[1],z:p[2],pay:Math.round(100+dist(p[1],p[2]))};say(`যাত্রী: “${p[0]} যাব।” ভাড়া ৳${fare.pay}`)}
setInterval(()=>{const open=$('mapPop').style.display==='flex';bar.style.display=open?'none':'flex';if(!started||open){stat.hidden=true;return}stat.hidden=false;
 const az={300:'ফজর',780:'জোহর',990:'আসর',1080:'মাগরিব',1170:'এশা'};for(const k in az)if((clock-k+1440)%1440<3&&lastAz!=k){lastAz=k;announce(az[k]+'ের আজানের সময় হয়েছে');tone(440,2)}
 if(wanted){crimeAt=crimeAt||{x:P.x,z:P.z};if(dist(crimeAt.x,crimeAt.z)>150){wanted=0;say('সীমার বাইরে চলে এসেছেন। পালাতে পেরেছেন')}
  else{tone(Date.now()%1600<800?700:950,.3,'triangle',.05);if(cops.some(c=>!(c.down>0)&&dist(c.x,c.z)<14&&Math.abs(c.y-P.y)<3)){playerHP-=6;shotSound()}}}else crimeAt=null;
 if(playerHP<=0){playerHP=200;wanted=0;fare=null;money=Math.max(0,money-500);const h=hospPlace();goTo(h[1],h[2]);say('আপনাকে হাসপাতালে আনা হয়েছে। চিকিৎসা ৳৫০০');keep()}
 const v=P.veh,list=[];
 if(v&&['car','open','cng','rick'].includes(v.type)){
  if(fare&&dist(fare.x,fare.z)<18&&Math.abs(v.v)<2){money+=fare.pay;say('ভাড়া পেলেন ৳'+fare.pay);fare=null;keep()}
  if(!fare&&Math.abs(v.v)<1)list.push(['🙋 যাত্রী নিন',takeFare]);
  if(parked.includes(v)&&dist(-127,-35)<22&&Math.abs(v.v)<1)list.push(['💰 গাড়ি বিক্রি ৳৫০০',()=>{parked.splice(parked.indexOf(v),1);P.veh=null;P.cock=false;P.y=floorAt(P.x,P.z,0);money+=500;keep();say('গাড়ি বিক্রি হলো')}])}
 if(!v&&!P.ride&&!P.fly){
  if(nearWater()){if(!inv.rod)list.push(['🎣 বড়শি কিনুন ৳৩০০',()=>{if(pay(300)){inv.rod=1;keep()}}]);else{list.push(['🪱 ৫টি খাবার ৳৫০',()=>{if(pay(50)){inv.bait+=5;keep()}}]);
    if(inv.bait&&!casting)list.push(['🎣 ছিপ ফেলুন',()=>{casting=true;inv.bait--;keep();say('অপেক্ষা করুন…');setTimeout(()=>{casting=false;if(!nearWater())return;if(Math.random()<.7){inv.fish++;say('মাছ ধরেছেন! 🐟')}else say('মাছ পালিয়ে গেল');keep()},4000)}])}}
  if(inv.fish&&(dist(-19,-20)<10||dist(19,-60)<10))list.push([`🐟 মাছ বিক্রি ৳${inv.fish*150}`,()=>{money+=inv.fish*150;inv.fish=0;keep()}]);
  const m=PLACES.filter(p=>p[0].includes('মসজিদ')).some(p=>dist(p[1],p[2])<20);if(!m)shoes=false;else if(!shoes)list.push(['👞 জুতা খুলুন',()=>{shoes=true;P.sit=true;say('জুতা খুলছেন…');setTimeout(()=>{P.sit=false;say('এবার ভিতরে যান')},1500)}])}
 extraButtons(list);buttons(list);
 stat.textContent=`❤ ${Math.max(0,playerHP)}  🔫 ${inv.ammo}  🐟 ${inv.fish}`+(fare?`  🚕 ${fare.n}: ${dist(fare.x,fare.z)|0} মি.`:'')},300);
/* বড় ম্যাপ: ফাঁকা লেখা, জুম, টেনে দেখা */
{const c=$('big'),w=document.createElement('div');let z=1.6;c.width=3600;c.height=2240;c.parentNode.insertBefore(w,c);w.appendChild(c);
 w.style.cssText='width:94vw;height:62vh;flex:none;overflow:auto;touch-action:pan-x pan-y;border-radius:10px';
 const set=()=>{c.style.cssText=`width:${94*z}vw;min-width:${900*z}px;max-width:none;max-height:none;height:auto;touch-action:pan-x pan-y`};set();
 const row=document.createElement('div');row.style.cssText='display:flex;gap:8px;flex:none;justify-content:center';$('mapPop').appendChild(row);
 for(const[t,k]of[['＋',1.4],['－',1/1.4]]){const b=document.createElement('button');b.textContent=t;b.onclick=()=>{z=clamp(z*k,.6,4);set()};row.appendChild(b)}
 row.prepend($('goHome'),$('gig'));row.appendChild($('mapX'));
 $('bM').addEventListener('click',()=>setTimeout(()=>{w.scrollLeft=MX(P.z)/900*c.clientWidth-w.clientWidth/2;w.scrollTop=MZ(P.x)/560*c.clientHeight-w.clientHeight/2},50))}
/* শুরুতে শুধু নিনজা ছেলে/মেয়ে, চাপলেই খেলা শুরু */
{const bs=[...document.querySelectorAll('button')],go=$('go');for(const b of bs){const t=b.textContent.trim();if(['আরিফ','নুসরাত','ইমরান'].includes(t))b.style.display='none';if(t.includes('নিনজা')&&!b.id)b.addEventListener('click',()=>setTimeout(()=>go.click(),0))}go.style.display='none'}
/* ===== গাড়ি, বন, রক্ত, অ্যাম্বুলেন্স ===== */
const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,gmC={};
function gm(i){if(gmC[i])return gmC[i];const d=GD.v[i],g=new Geo();for(const[n,pv,prims]of d.parts)for(const[mt,p,nr,ix]of prims){const P2=new Int16Array(bin(p)),N=new Int8Array(bin(nr)),I=new Uint16Array(bin(ix)),col=GD.mats[mt][0].map(c=>Math.pow(c,.4545)),a=g.b('flat');
  for(const k of I){const j=k*3;g.v(a,[-(P2[j+2]/1000+pv[2]),P2[j+1]/1000+pv[1],P2[j]/1000+pv[0]],[-N[j+2]/127,N[j+1]/127,N[j]/127],[0,0],col)}}return gmC[i]=g.build()}
const NM=i=>GD.v[i].info.name||GD.v[i].name||'গাড়ি';
function put(i,x,z,h,extra){const cat=GD.v[i].cat,o=mk({car:'car',bike:'bike',heli:'heli',plane:'plane',jet:'plane',tank:'bus'}[cat],x,z,h,extra);o.m=gm(i);parked.push(o);return o}
inv.own=inv.own||[];if(!inv.gift){inv.gift=1;money+=3000;keep()}
GD.v.map((v,i)=>i).filter(i=>i<26).forEach((i,n)=>put(i,-466+(n%6)*10.5,-122+Math.floor(n/6)*10,0,{gi:i,price:inv.own.includes(i)?0:(GD.v[i].cat==='bike'?200:500)+i*20}));
put(27,-400,-60,0);put(28,-420,-165,1.57);
for(const q of[-18,0,18])put(26,-355,-100+q,1.57,{army:1});put(29,-325,-118,1.57,{army:1});
traffic.filter(t=>t.type==='car').slice(0,8).forEach((t,k)=>t.m=gm([0,2,4,8,9,16,19,20][k]));
PLACES.push(['সেনা ঘাঁটি',-295,-100],['গাড়ির মাঠ',-403,-100],['বন',-430,-300],['পশু বিক্রি',-373,-300],['গুলির দোকান',-134,15]);
const nearest0=nearest;nearest=function(){const v=nearest0();return v&&v.price?null:v};
/* পশু */
const beast=(c,w,h,l,extra)=>{const g=new Geo(),y=h>.5?h*.8:h/2;g.box(0,y,0,w,h,l,c);g.box(0,y+h*.45,l/2+w*.3,w*.7,h*.6,w*.8,c);if(h>.5)for(const a of[-1,1])for(const b of[-1,1])g.box(a*w*.35,y/2-h*.2,b*l*.4,w*.22,y,w*.22,c);if(extra)extra(g,y,w,h,l);return g.build()};
const KINDS=[['বাঘ',2000,8,beast(0xe07b12,.8,.9,2,(g,y)=>{for(let i=-3;i<4;i++)g.box(0,y,i*.27,.82,.92,.07,0x111111)})],['ভাল্লুক',1500,8,beast(0x241a14,1.1,1.2,1.8)],['হাতি',5000,20,beast(0x7d7d80,1.9,2,3,(g,y)=>g.box(0,y-.5,2.4,.35,2,.35,0x7d7d80))],['হরিণ',800,4,beast(0xb5773d,.5,.7,1.4)],['কুমির',1800,8,beast(0x3f5a2a,.8,.4,2.8)],['সাপ',300,2,beast(0x2e7d32,.18,.16,2.2)]];
const animals=[];for(let i=0;i<18;i++)animals.push({k:KINDS[i%6],x:-430+(Math.random()-.5)*70,z:-300+(Math.random()-.5)*70,h:Math.random()*7,hp:KINDS[i%6][2],y:0});
/* রক্ত ও ক্ষতি */
const blood=[],splat=(()=>{const g=new Geo();for(let i=0;i<14;i++){const a=i*2.4,r=i*.07;g.box(Math.cos(a)*r,.05+(i%3)*.004,Math.sin(a)*r,.45-i*.02,.02,.45-i*.02,0x8a0303)}return g.build()})();
const drops=(()=>{const g=new Geo();for(let i=0;i<12;i++)g.box(Math.cos(i*2.1)*.3,(i%4)*.18,Math.sin(i*2.1)*.3,.08,.08,.08,0xb00000);return g.build()})();
function bleed(o){blood.push({x:o.x,y:o.y||0,z:o.z,t:time});if(blood.length>30)blood.shift()}
function attack(gun){if(!started||P.veh||P.ride||time<shotAt)return;const w=WPN[inv.gun]||WPN[0];shotAt=time+(gun?w[5]:.5);
 if(gun){if(!inv.ammo){say('গুলি নেই। গুলির দোকান থেকে কিনুন');P.gun=false;held.fire=0;return}inv.ammo--;keep();shotSound()}
 const fx=Math.sin(P.h),fz=Math.cos(P.h);let best=null,bd=gun?w[4]:2;
 for(const n of[...cops,...npcs,...animals]){const dx=n.x-P.x,dz=n.z-P.z,a=dx*fx+dz*fz;if(!n.dead&&a>0&&a<bd&&Math.abs(dx*fz-dz*fx)<(n.k?2:1.2)){bd=a;best=n}}
 if(!best)return;bleed(best);const dmg=gun?w[3]:1;best.life=(best.k?best.hp:best.life??5)-dmg;if(best.k)best.hp=best.life;
 if(best.life<=0){best.dead=time;best.down=40;if(best.k)say(best.k[0]+' শিকার হলো। পাশে গাড়ি আনুন')}else{if(!best.k)best.down=1.2;say('আঘাত লেগেছে')}
 if(!best.k){if(!wanted)crimeAt={x:P.x,z:P.z};wanted=Math.min(3,wanted+1);calm=0}}
let rescue=null;const ambM=(()=>{const g=new Geo();g.box(0,1.3,-.3,2.2,1.9,3.8,0xf5f5f5,'paint');g.box(0,1,2.2,2.2,1.3,1.2,0xf5f5f5,'paint');g.box(0,1.75,2.2,2,.5,1,0x334455);for(const q of[-1.12,1.12]){g.box(q,1.4,-.3,.04,.9,.25,0xd62828);g.box(q,1.4,-.3,.04,.25,.9,0xd62828);for(const b of[-1.5,1.8])g.box(q*.9,.45,b,.4,.9,.9,0x111111)}g.box(0,2.4,-.3,1,.2,.4,0xd62828);return g.build()})();
const extras0=extras;extras=function(cx,cz,range){extras0(cx,cz,range);
 for(const b of blood){draw(splat,trs(b.x,b.y,b.z,0));if(time-b.t<.7)draw(drops,trs(b.x,b.y+1.3-(time-b.t)*1.6,b.z,time*3))}
 if(Math.abs(cx+430)<170&&Math.abs(cz+300)<170)for(const a of animals)if(!a.gone)draw(a.k[3],trs(a.x,a.y,a.z,a.h,0,a.dead?1.57:0));
 if(rescue)draw(ambM,trs(rescue.x,rescue.y,rescue.z,rescue.h))};
let lt=0;setInterval(()=>{if(!started)return;const dt=Math.min(.1,time-lt);lt=time;
 for(const a of animals){if(a.dead){if(time-a.dead>120){a.dead=0;a.gone=false;a.hp=a.k[2]}continue}if(Math.random()<.01)a.h+=Math.random()*3-1.5;const nx=a.x+Math.sin(a.h)*dt*1.4,nz=a.z+Math.cos(a.h)*dt*1.4;if(Math.abs(nx+430)>38||Math.abs(nz+300)>38)a.h+=3;else{a.x=nx;a.z=nz}
  if((a.k[0]==='বাঘ'||a.k[0]==='ভাল্লুক')&&!P.veh&&Math.hypot(a.x-P.x,a.z-P.z)<2.5&&Math.random()<.04){playerHP-=20;bleed(P);say(a.k[0]+' আক্রমণ করেছে!')}}
 for(const n of[...npcs,...cops])if(n.dead&&time-n.dead>40){n.dead=0;n.life=5}
 if(!rescue&&!P.veh&&!P.ride&&!P.train&&traffic.some(t=>Math.abs(t.x-P.x)<1.4&&Math.abs(t.z-P.z)<2.4&&P.y<1)){playerHP-=60;bleed(P);tone(380,.5,'sawtooth');say('গাড়ির ধাক্কা! অ্যাম্বুলেন্স আসছে');rescue={x:P.x,y:P.y,z:P.z-35,h:0,t:time};P.sit=true}
 if(rescue){rescue.z=Math.min(P.z-4,rescue.z+dt*14);tone(Math.floor(time*3)%2?700:950,.25,'triangle',.05);if(time-rescue.t>5){rescue=null;P.sit=false;const h=hospPlace();goTo(h[1],h[2]);playerHP=200;money=Math.max(0,money-300);say('হাসপাতালে চিকিৎসা হয়েছে (৳৩০০)');keep()}}
 if(P.veh&&P.veh.army){P.veh.army=0;wanted=3;calm=0;crimeAt={x:P.x,z:P.z};say('সেনা বাহন চুরি! পুলিশ আসছে')}},50);
function extraButtons(list){
 const lot=!P.veh&&parked.find(v=>v.price&&Math.hypot(v.x-P.x,v.z-P.z)<5);if(lot)list.push([`${NM(lot.gi)} কিনুন ৳${lot.price}`,()=>{if(pay(lot.price)){lot.price=0;inv.own.push(lot.gi);keep();say('আপনার গাড়ি। এবার উঠুন')}}]);
 if(!P.veh&&Math.hypot(P.x+139,P.z-15)<7)list.push(['🔫 গুলি ও অস্ত্র কিনুন',gunMenu]);
 const car=parked.find(v=>v.type==='car'&&!v.price&&Math.hypot(v.x-P.x,v.z-P.z)<9),prey=!P.veh&&animals.find(a=>a.dead&&!a.gone&&Math.hypot(a.x-P.x,a.z-P.z)<4);
 if(prey){if(car)list.push([`📦 ${prey.k[0]} ডিকিতে ভরুন`,()=>{prey.gone=true;(car.cargo=car.cargo||[]).push(prey.k)}]);else list.push(['ডিকিতে ভরতে গাড়ি পাশে আনুন',()=>{}])}
 const load=parked.filter(v=>v.cargo&&v.cargo.length&&Math.hypot(v.x+380,v.z+300)<20);if(load.length&&dist(-380,-300)<20){const sum=load.reduce((s,v)=>s+v.cargo.reduce((t,k)=>t+k[1],0),0);list.push([`💰 পশু বিক্রি ৳${sum}`,()=>{money+=sum;load.forEach(v=>v.cargo=[]);keep()}])}}
hud();requestAnimationFrame(frame);
window.__g={P,skipCrash(v){if(crash)crash.t=v},spots,SHOPS,enterShop,enterHome,leaveRoom,toRoof,intSpots,trains,STOPS,startCrash,takeFlight,gunMenu,get room(){return room},get crash(){return crash},inv,npcs,cops,spots,spotNear,attack,hail,goTo,ROOMS,floorAt,rideLift,get wanted(){return wanted},set money(v){money=v},parked,traffic,train,keys,action,update,render,get money(){return money},get job(){return job},PTS,set clock(v){clock=v},set rainOn(v){rainOn=v},cam:(y,p)=>{camY=y;camP=p;camT=1e9}};
