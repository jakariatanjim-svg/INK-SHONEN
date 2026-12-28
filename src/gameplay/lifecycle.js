function life3(dt){
 /* Three authored incident zones; each can occur only once. Never bind this to a fire/action button. */
 if(started&&!crash&&!room&&!P.veh&&!P.train&&!P.fly){
   const site=crashSites.find(q=>!q.used&&Math.hypot(P.x-q.x,P.z-q.z)<18);
   if(site)startCrash(site);
 }
 cool-=dt;trainLife(dt);shopLife(dt);crashLife(dt);for(const q of boarding)q.u=(q.u+dt/55)%1;
 if(P.fly){P.fly.t+=dt;const q=flyState(P.fly);P.x=q.x;P.z=q.z;P.y=q.y+2.6;if(P.fly.t>46){const back=P.fly.back;P.fly=null;goTo(back?-134:-144,back?196:660);say(T(back?'ঢাকায় অবতরণ করেছেন':'চট্টগ্রামে অবতরণ করেছেন',back?'Landed in Dhaka':'Landed in Chattogram'))}}
 if(P.train){const q=railAt(P.train.s);P.x=q.x;P.z=q.z;P.y=q.y+.55}
 snd.tick()}
addEventListener('keydown',e=>{if(e.code==='KeyB'&&!e.repeat)bag()});
tap('bW',bag);$('bS').onclick=()=>say(snd.toggle()?T('শব্দ চালু','Sound on'):T('শব্দ বন্ধ','Sound off'));
for(const ev of['pointerup','pointercancel','pointerleave'])$('bG').addEventListener(ev,()=>held.fire=0);
