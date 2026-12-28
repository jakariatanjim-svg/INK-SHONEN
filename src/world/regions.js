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
