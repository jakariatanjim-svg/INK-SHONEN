/* birds, police, effects */
const birds=Array.from({length:36},(_,i)=>({c:[[0,0],[-150,40],[-400,-320],[90,0],[-350,0]][i%5],r:rnd(45,12),a:rnd(TAU),y:rnd(30,16),s:rnd(.5,.25)}));
const wingM=part(g=>{g.tri('flat',[[0,0,.18],[.75,.02,-.08],[0,0,-.16]],[[0,1,0],[0,1,0],[0,1,0]],[[0,0],[0,0],[0,0]],hex(0x33363d));g.ball(0,0,0,.07,.07,.24,0x44474e,6)});
const gunM=part(g=>{g.box(0,0,.12,.06,.09,.34,0x15161a);g.box(0,-.1,0,.05,.16,.08,0x15161a)}),tracerM=part(g=>g.ball(0,0,0,.14,.14,.14,0xffd27a,6,'lamp'));
const flapper=(x,y,z,h,f)=>{const M=trs(x,y,z,h);draw(wingM,mul(M,trs(0,0,0,0,0,f)));draw(wingM,mul(M,trs(0,0,0,0,0,Math.PI-f)))};
function extras(cx,cz,range){if(room){draw(roomMesh,ID);for(const p of intPeople)drawPerson(p.l,p.x,p.y,p.z,p.h,0,0,false,false,'talk');if(P.gun&&false);return}extras3(cx,cz,range);const nr=(x,z,q=90)=>Math.abs(x-cx)<q&&Math.abs(z-cz)<q;
 for(const p of people)if(nr(p.x,p.z,45)&&Math.abs(p.y-P.y)<9)drawPerson(p.l,p.x,p.y,p.z,p.h,0,0);
 for(const c of showCars)if(nr(c.x,c.z))draw(c.m,trs(c.x,c.y,c.z,c.h));
 for(const c of cops)if(nr(c.x,c.z))drawPerson(police.l,c.x,c.y,c.z,c.h,c.ph,c.down>0?0:1,false,c.down>0);
 if(range>80){for(const b of birds){const x=b.c[0]+Math.cos(b.a)*b.r,z=b.c[1]+Math.sin(b.a)*b.r;if(nr(x,z,220))flapper(x,b.y,z,-b.a,Math.sin(time*9+b.a*7)*.6)}
  for(const q of pigeons)if(nr(q.x,q.z,60))flapper(q.x,.14+q.y,q.z,q.a,q.y>.1?Math.sin(time*22+q.a*9)*.8:-1.1)}
 if(P.gun&&!P.veh&&!P.ride&&!P.sit){const hx=P.x-Math.cos(P.h)*.27+Math.sin(P.h)*.12,hz=P.z+Math.sin(P.h)*.27+Math.cos(P.h)*.12;draw(gunM,trs(hx,P.y+.82,hz,P.h,0,0,inv.gun?1.7:1))}
 if(P.shot&&P.shot.t>0){const s=P.shot;for(let i=1;i<6;i++)draw(tracerM,trs(lerp(P.x,s.x,i/6),lerp(P.y+1.3,s.y,i/6),lerp(P.z,s.z,i/6),0,0,0,.35));draw(tracerM,trs(s.x,s.y,s.z))}}
function life(dt){
 if(P.shot)P.shot.t-=dt;
 for(const b of birds)b.a+=b.s*dt;
 for(const q of pigeons){const near=Math.hypot(q.x-P.x,q.z-P.z)<9&&P.y<3;q.y=clamp(q.y+(near?5:-2.2)*dt,0,7*q.s);if(q.y>.1){q.x+=Math.sin(q.a)*3*dt;q.z+=Math.cos(q.a)*3*dt;if(Math.hypot(q.x+150,q.z+235)>13)q.a=Math.atan2(-150-q.x,-235-q.z)}}
 if(!wanted){cops.length=0;return}
 while(cops.length<Math.min(4,wanted+1)){let x,z,i=0;do{x=P.x+(Math.random()<.5?-1:1)*(18+Math.random()*10);z=P.z+(Math.random()*40-20)}while(hit(x,z,.5)&&++i<20);cops.push({x,z,y:floorAt(x,z,P.y),h:0,ph:0,hp:2,down:0})}
 let far=true;for(const c of cops){if(c.down>0){c.down-=dt;continue}const dx=P.x-c.x,dz=P.z-c.z,d=Math.hypot(dx,dz)||1;if(d<45)far=false;c.h=Math.atan2(dx,dz);const sp=Math.min(3.6+wanted*.3,d)*dt;c.ph+=dt*9;
  const nx=c.x+dx/d*sp,nz=c.z+dz/d*sp;if(!hit(nx,c.z,.3,c.y))c.x=nx;if(!hit(c.x,nz,.3,c.y))c.z=nz;c.y=floorAt(c.x,c.z,c.y);
  if(d<1.1&&Math.abs(c.y-P.y)<1.5&&(!P.veh||Math.abs(P.veh.v)<2)){const fine=Math.min(money,100*wanted);money-=fine;wanted=0;keep();goTo(17.5,11);say(T('গ্রেফতার! জরিমানা ৳'+fine,'Busted! Fine ৳'+fine));return}}
 calm=far?calm+dt:0;if(calm>8){wanted=0;say(T('পুলিশ থেকে পালিয়েছেন','You escaped'))}}
function areaName(){if(room)return room.kind==='home'?T('বাড়ি · '+(room.k?room.k+' তলা':'নিচতলা'),'Home'):T('দোকান','Shop');if(P.train)return T('আন্তঃনগর ট্রেন','Intercity train');if(P.fly)return T('আকাশে','In flight');if(P.z<-430)return P.z>-800&&P.z<-540?T('পদ্মা সেতু','Padma Bridge'):T('পদ্মার পাড়','Padma bank');if(P.z>480)return T('চট্টগ্রাম','Chattogram');if(P.x>-106)return null;if(P.x<-190&&Math.abs(P.z)<190&&P.x>-280)return T('পুরান মহল্লা','Old lanes');const z=P.z,x=P.x;return z<-195?T('সিলেট','Sylhet'):z>180?T('বিমানবন্দর','Airport'):x<-270?T('সাভার স্মৃতিসৌধ','Memorial'):T('পশ্চিম অ্যাভিনিউ','West Avenue')}
