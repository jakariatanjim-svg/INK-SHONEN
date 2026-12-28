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
