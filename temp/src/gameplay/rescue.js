let rescue=null;const ambM=(()=>{const g=new Geo();g.box(0,1.3,-.3,2.2,1.9,3.8,0xf5f5f5,'paint');g.box(0,1,2.2,2.2,1.3,1.2,0xf5f5f5,'paint');g.box(0,1.75,2.2,2,.5,1,0x334455);for(const q of[-1.12,1.12]){g.box(q,1.4,-.3,.04,.9,.25,0xd62828);g.box(q,1.4,-.3,.04,.25,.9,0xd62828);for(const b of[-1.5,1.8])g.box(q*.9,.45,b,.4,.9,.9,0x111111)}g.box(0,2.4,-.3,1,.2,.4,0xd62828);return g.build()})();
const extras0=extras;extras=function(cx,cz,range){extras0(cx,cz,range);
 for(const b of blood){draw(splat,trs(b.x,b.y,b.z,0));if(time-b.t<.7)draw(drops,trs(b.x,b.y+1.3-(time-b.t)*1.6,b.z,time*3))}
 if(Math.abs(cx+430)<170&&Math.abs(cz+300)<170)for(const a of animals)if(!a.gone)draw(a.k[3],trs(a.x,a.y,a.z,a.h,0,a.dead?1.57:0));
 if(rescue)draw(ambM,trs(rescue.x,rescue.y,rescue.z,rescue.h))};
let lt=0;setInterval(()=>{if(!started)return;const dt=Math.min(.1,time-lt);lt=time;
 for(const a of animals){if(a.dead){if(time-a.dead>120){a.dead=0;a.gone=false;a.hp=a.k[2]}continue}if(Math.random()<.01)a.h+=Math.random()*3-1.5;const nx=a.x+Math.sin(a.h)*dt*1.4,nz=a.z+Math.cos(a.h)*dt*1.4;if(Math.abs(nx+430)>38||Math.abs(nz+300)>38)a.h+=3;else{a.x=nx;a.z=nz}
  if((a.k[0]==='বাঘ'||a.k[0]==='ভাল্লুক')&&!P.veh&&Math.hypot(a.x-P.x,a.z-P.z)<2.5&&Math.random()<.04){playerHP-=20;bleed(P);say(a.k[0]+' আক্রমণ করেছে!')}}
 for(const n of[...npcs,...cops])if(n.dead&&time-n.dead>40){n.dead=0;n.life=5}
 if(!rescue&&!P.veh&&!P.ride&&!P.train&&traffic.some(t=>Math.abs(t.x-P.x)<1.4&&Math.abs(t.z-P.z)<2.4&&P.y<1)){playerHP-=60;bleed(P);tone(380,.5,'sawtooth');say('গাড়ির ধাক্কা! অ্যাম্বুলেন্স আসছে');rescue={x:P.x,y:P.y,z:P.z-35,h:0,t:time};P.sit=true}
 if(rescue){rescue.z=Math.min(P.z-4,rescue.z+dt*14);tone(Math.floor(time*3)%2?700:950,.25,'triangle',.05);if(time-rescue.t>5){rescue=null;P.sit=false;const h=hospPlace();goTo(h[1],h[2]);playerHP=200;money=Math.max(0,money-300);say('হাসপাতালে চিকিৎসা হয়েছে (৳৩০০)');keep()}}
 if(P.veh&&P.veh.army){P.veh.army=0;wanted=3;calm=0;crimeAt={x:P.x,z:P.z};say('সেনা বাহন চুরি! পুলিশ আসছে')}},50);
