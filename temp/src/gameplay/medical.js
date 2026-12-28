/* cars are solid; horn, knock down, ambulance, random weather */
const go=(a,x,z,dt)=>{const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz),m=Math.min(d,28*dt);if(d>.01){a.x+=dx/d*m;a.z+=dz/d*m;a.h=Math.atan2(dx,dz)}return d<1};
const _up=update;update=function(dt){if(KO){joy.x=joy.y=0}const was={x:P.x,z:P.z};_up(dt);hornT-=dt;
 const h3=Math.floor(clock/180);if(h3!==wx){wx=h3;rainOn=Math.random()<.18}
 if(KO){const a=KO.a;KO.t+=dt;P.amp=0;if(KO.s===0){P.x=KO.x;P.z=KO.z;if(go(a,KO.x+2,KO.z,dt)&&KO.t>3){KO.s=1;say('অ্যাম্বুলেন্সে তোলা হচ্ছে')}}
  else if(KO.s===1){const done=go(a,hx+14,hz,dt);P.x=a.x-Math.sin(a.h)*.6;P.z=a.z-Math.cos(a.h)*.6;P.y=.5;P.h=a.h;if(done){KO.s=2;KO.t=0;say('হাসপাতালে চিকিৎসা চলছে…')}}
  else{P.x=hx-8;P.z=hz-2;P.y=.75;P.h=1.57;if(KO.t>8){KO=null;P.x=hx+4;P.z=hz;P.y=0;say('আপনি সুস্থ হয়ে গেছেন')}}return}
 if(!started||room||P.veh||P.ride||P.train||P.fly||P.sit||P.y>1.5)return;
 for(const o of traffic.concat(parked)){const k=KIND[o.type],dx=P.x-o.x,dz=P.z-o.z;if(dx*dx+dz*dz>400||!k)continue;const fx=Math.sin(o.h),fz=Math.cos(o.h),al=dx*fx+dz*fz,sd=dx*fz-dz*fx,hl=k.len/2+.35,hw=(o.type==='bus'?1.6:['bike','rick'].includes(o.type)?.7:1.25);const sp=Math.abs(o.v||0);
  if(Math.abs(sd)<hw&&al>hl&&al<hl+7&&traffic.includes(o)&&hornT<=0){horn();hornT=1.5}
  if(Math.abs(al)<hl&&Math.abs(sd)<hw){if(sp>3){KO={s:0,t:0,x:P.x,z:P.z,a:{x:hx+14,z:hz,h:0}};o.v=0;sword=false;horn();say('ধাক্কা লেগেছে! অ্যাম্বুলেন্স আসছে');return}
   if(hw-Math.abs(sd)<hl-Math.abs(al)){const s=(sd<0?-hw:hw)-sd;P.x+=fz*s;P.z-=fx*s}else{const s=(al<0?-hl:hl)-al;P.x+=fx*s;P.z+=fz*s}}}};
const _down=()=>!!KO,_dpp=drawPerson;drawPerson=function(n,x,y,z,h,ph,amp,sit,down,act){return _dpp(n,x,y,z,h,ph,amp,sit,down||(n.sw&&_down()),act)};
