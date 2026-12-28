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
