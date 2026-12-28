/* রক্ত ও ক্ষতি */
const blood=[],splat=(()=>{const g=new Geo();for(let i=0;i<14;i++){const a=i*2.4,r=i*.07;g.box(Math.cos(a)*r,.05+(i%3)*.004,Math.sin(a)*r,.45-i*.02,.02,.45-i*.02,0x8a0303)}return g.build()})();
const drops=(()=>{const g=new Geo();for(let i=0;i<12;i++)g.box(Math.cos(i*2.1)*.3,(i%4)*.18,Math.sin(i*2.1)*.3,.08,.08,.08,0xb00000);return g.build()})();
function bleed(o){blood.push({x:o.x,y:o.y||0,z:o.z,t:time});if(blood.length>30)blood.shift()}
function attack(gun){if(!started||P.veh||P.ride||time<shotAt)return;const w=WPN[inv.gun]||WPN[0];shotAt=time+(gun?w[5]:.5);
 if(gun){if(!inv.ammo){say('গুলি নেই। গুলির দোকান থেকে কিনুন');P.gun=false;held.fire=0;return}inv.ammo--;keep();shotSound()}
 const fx=Math.sin(P.h),fz=Math.cos(P.h);let best=null,bd=gun?w[4]:2;
 for(const n of[...cops,...npcs,...animals]){const dx=n.x-P.x,dz=n.z-P.z,a=dx*fx+dz*fz;if(!n.dead&&a>0&&a<bd&&Math.abs(dx*fz-dz*fx)<(n.k?2:1.2)){bd=a;best=n}}
 if(!best)return;bleed(best);const dmg=gun?w[3]:1;best.life=(best.k?best.hp:best.life??5)-dmg;if(best.k)best.hp=best.life;
 if(best.life<=0){best.dead=time;best.down=40;if(best.k)say(best.k[0]+' শিকার হলো। পাশে গাড়ি আনুন')}else{if(!best.k)best.down=1.2;say('আঘাত লেগেছে')}
 if(!best.k){if(!wanted)crimeAt={x:P.x,z:P.z};wanted=Math.min(3,wanted+1);calm=0}}
