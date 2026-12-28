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
