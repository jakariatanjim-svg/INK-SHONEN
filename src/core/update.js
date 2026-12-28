/* ---------- update ---------- */
function update(dt){
 life(dt);life3(dt);
 time+=dt;clock=(clock+dt)%1440;/* 1 real second = 1 game minute, a full day is 24 minutes */
 rain=clamp(rain+(rainOn?dt:-dt)*.4,0,1);flash=Math.max(0,flash-dt*3);if(rain>.8&&Math.random()<dt*.08)flash=.7;
 const ix=clamp(joy.x+(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),-1,1),iy=clamp(-joy.y+(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),-1,1);
 const up=held.up||keys.Space,down=held.down||keys.KeyQ,v=P.veh;
 if(P.fly){}
 else if(P.train){P.trainOff=clamp((P.trainOff||0)+iy*3.2*dt,-6.5,6.5);P.ph+=dt*Math.abs(iy)*4.5;P.amp=lerp(P.amp,Math.abs(iy)>.1?1:0,Math.min(1,dt*10))}
 else if(P.ride){P.x=0;P.z=train.z;P.y=9.6}
 else if(v&&P.pass)autodrive(dt,v);
 else if(v&&v.type==='plane')flyPlane(dt,v,ix,iy,up,down);
 else if(v){const k=KIND[v.type];
  if(v.type==='heli'){const lift=(up||held.jb?1:0)-(down?1:0);v.y=clamp(v.y+lift*9*dt,0,90);const air=v.y>.4;
   v.v+=((air?iy*k.max:0)-v.v)*Math.min(1,dt*1.2);if(air)v.h-=ix*k.turn*dt;
   const nx=v.x+Math.sin(v.h)*v.v*dt,nz=v.z+Math.cos(v.h)*v.v*dt;
   const s=hit(nx,nz,2,v.y)||hit((v.x+nx)/2,(v.z+nz)/2,2,v.y);if(!s){v.x=clamp(nx,-540,200);v.z=clamp(nz,-950,750)}else v.v=0;
   if(Math.abs(v.x)<6&&v.y>7.5&&v.y<15){v.y=v.y<10?7.5:15}
   v.rot+=dt*(air||lift>0?28:6)}
  else{const brake=held.jb||keys.Space;const thr=clamp(iy+(held.gas?1:0)-(held.rev?1:0),-1,1),st=clamp(ix+(held.sr?1:0)-(held.sl?1:0),-1,1);
   v.v+=thr*k.acc*(thr*v.v<0?2.2:1)*dt;v.v*=1-dt*(brake?3:thr?.12:.7);const top=v.top||k.max;v.v=clamp(v.v,-top*.3,top);
   const nh=v.h-st*k.turn*dt*clamp(v.v/7,-1,1);
   const nx=v.x+Math.sin(nh)*v.v*dt,nz=v.z+Math.cos(nh)*v.v*dt,r=Math.min(k.r,1.3),half=k.len/2-r*.6;
   const pts=[0,1,-1].map(a=>[nx+Math.sin(nh)*half*a,nz+Math.cos(nh)*half*a]);
   let bad;if(v.type==='boat')bad=pts.some(([x,z])=>!(x>LAKE.x0+1.5&&x<LAKE.x1-1.5&&z>LAKE.z0+2&&z<LAKE.z1-2)||(x<72&&Math.abs(z)<4));
   else if(v.type==='canoe')bad=pts.some(([x,z])=>!WATER.some(w=>x>w[0]+1&&x<w[1]-1&&z>w[2]+1&&z<w[3]-1));
   else bad=pts.concat([[(v.x+nx)/2,(v.z+nz)/2]]).some(([x,z])=>hit(x,z,r*.8,v.y)||inLake(x,z,v.y)||z<-950||z>750)||[...traffic,...parked].some(o=>o!==v&&o.type!=='boat'&&Math.abs(o.y-v.y)<2&&Math.hypot(o.x-nx,o.z-nz)<(k.r+KIND[o.type].r)*.75&&Math.hypot(o.x-nx,o.z-nz)<Math.hypot(o.x-v.x,o.z-v.z));
   if(bad)v.v*=-.25;else{v.x=nx;v.z=nz;v.h=nh}
   if(!['boat','canoe'].includes(v.type)){v.y=floorAt(v.x,v.z,v.y);const L=KIND[v.type].len*.4,f=floorAt(v.x+Math.sin(v.h)*L,v.z+Math.cos(v.h)*L,v.y),bk=floorAt(v.x-Math.sin(v.h)*L,v.z-Math.cos(v.h)*L,v.y);v.pitch=-Math.atan2(f-bk,L*2)}
   if(v.type==='boat')v.y=-.45+Math.sin(time*2)*.04;if(v.type==='canoe')v.y=-.1+Math.sin(time*2)*.04}
  P.x=v.x;P.z=v.z;P.y=v.y;P.h=v.h}
 else{const l=Math.min(1,Math.hypot(ix,iy));let sp=0;
  if(l>.1&&!P.sit){const a=camY-Math.atan2(ix,iy);P.h=a;sp=(held.sprintMode||keys.ShiftLeft||keys.ShiftRight)?6.2:2.4;
   const nx=P.x+Math.sin(a)*sp*dt,nz=P.z+Math.cos(a)*sp*dt;
   if(!hit(nx,P.z,.35,P.y)&&true)P.x=room?nx:clamp(nx,-540,150);if(!hit(P.x,nz,.35,P.y)&&true)P.z=clamp(nz,-950,750)}
  P.ph+=dt*sp*1.8;P.amp=lerp(P.amp,sp?Math.min(1,sp/4):0,Math.min(1,dt*10));
  const gy=floorAt(P.x,P.z,P.y),grounded=P.vy<=0&&P.y-gy<.6;if(grounded){P.y=gy;P.vy=0}else{P.vy-=18*dt;P.y+=P.vy*dt;const g2=floorAt(P.x,P.z,Math.max(P.y,gy));if(P.y<g2){P.y=g2;P.vy=0}}}
 /* metro */
 if(train.wait>0)train.wait-=dt;else{const before=(STATION-train.z)*train.dir;const target=before>0?Math.max(4,Math.min(22,before*.5)):22;train.v+=clamp(target-train.v,-9*dt,4*dt);
  const nz=train.z+train.dir*train.v*dt;if(before>0&&(STATION-nz)*train.dir<=0){train.z=STATION;train.v=0;train.wait=9}else train.z=nz;
  if(Math.abs(train.z)>360&&Math.sign(train.z)===train.dir){train.dir*=-1;train.v=0}}
 /* traffic keeps left, queues, stops at the signal and for the player */
 const jam=(clock>480&&clock<600)||(clock>1020&&clock<1170),red=(time%30)>20;
 for(const o of traffic){const k=KIND[o.type];let want=o.cruise*(jam?.3+.2*Math.sin(time*.7+o.lane):1),gap=1e9;
  const check=(x,z,half,lim=2.6)=>{if(Math.abs(x-o.x)<lim){const d=(z-o.z)*o.d;if(d>0)gap=Math.min(gap,d-half-k.len/2)}};
  for(const q of traffic)if(q!==o&&q.lane===o.lane){check(q.x,q.z,KIND[q.type].len/2)}
  for(const q of parked)if(q.y<1&&q.type!=='boat')check(q.x,q.z,KIND[q.type].len/2,2.1);
  if(!P.veh&&!P.ride)check(P.x,P.z,1);
  if(red){const d=(-o.d*10-o.z)*o.d-k.len/2;if(d>-.5)gap=Math.min(gap,d+2)}
  want=Math.min(want,Math.max(0,(gap-2)*.9));o.v+=clamp(want-o.v,-14*dt,k.acc*.5*dt);
  o.z+=o.d*Math.max(0,o.v)*dt;if(o.z>405)o.z=-405;if(o.z<-405)o.z=405}
 for(const n of npcs){if(n.down>0){n.down-=dt;continue}n.z+=n.dir*n.sp*dt;n.ph+=dt*n.sp*3.4;if(n.z>(n.hi??400))n.dir=-1;if(n.z<(n.lo??-400))n.dir=1;if(Math.random()<dt*.02)n.dir*=-1}
 /* delivery job */
 const t=PTS[job.got?job.b:job.a];if(!P.ride&&P.y<2&&Math.hypot(P.x-t[0],P.z-t[1])<4.5){if(!job.got){job.got=true;say(T('পার্সেল পেয়েছেন','Parcel picked up'))}else{const pay=Math.round(80+Math.hypot(PTS[job.a][0]-t[0],PTS[job.a][1]-t[1])*1.5);money+=pay;save();say(T(`ডেলিভারি সম্পন্ন! +৳${pay}`,`Delivered! +৳${pay}`));newJob()}}
 /* camera swings behind a moving vehicle */
 if(v&&time-camT>1.5&&Math.abs(P.pass?P.pass.v:v.v)>1){let d=v.h-camY;d=Math.atan2(Math.sin(d),Math.cos(d));camY+=d*Math.min(1,dt*2.5)}
}
