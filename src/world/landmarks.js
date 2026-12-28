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
