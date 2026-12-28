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
