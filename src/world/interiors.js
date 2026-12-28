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
