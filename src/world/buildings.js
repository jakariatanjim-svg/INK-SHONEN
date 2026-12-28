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
