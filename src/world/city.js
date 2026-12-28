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
