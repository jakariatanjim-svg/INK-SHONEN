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
